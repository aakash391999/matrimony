import { FilterQuery, Types } from 'mongoose';
import { AppError } from '../../middlewares/errorHandler.js';
import { Conversation, IConversation } from '../../models/Conversation.js';
import { IInterest, Interest } from '../../models/Interest.js';
import { IUser, User } from '../../models/User.js';
import { parseObjectId, SafeUserProfile, toSafeUser } from './helpers.js';

export type InterestAction = 'accept' | 'decline' | 'withdraw';
export type InterestListFilter = 'all' | 'sent' | 'received' | 'mutual';

export interface SendInterestResult {
  interest: IInterest;
  isMutual: boolean;
  conversation?: IConversation;
}

export interface RespondInterestResult {
  interest: IInterest;
  isMutual: boolean;
  conversation?: IConversation;
}

export interface PopulatedInterestItem {
  _id: Types.ObjectId;
  senderId: Types.ObjectId;
  receiverId: Types.ObjectId;
  status: IInterest['status'];
  direction: 'sent' | 'received';
  otherUser: SafeUserProfile | null;
  createdAt: Date;
  updatedAt: Date;
}

async function ensureConversation(
  userA: Types.ObjectId,
  userB: Types.ObjectId
): Promise<IConversation> {
  const existing = await Conversation.findOne({
    participants: { $all: [userA, userB], $size: 2 },
  });

  if (existing) {
    return existing;
  }

  const unreadCounts = new Map<string, number>([
    [userA.toString(), 0],
    [userB.toString(), 0],
  ]);

  return Conversation.create({
    participants: [userA, userB],
    unreadCounts,
  });
}

export async function sendInterest(
  senderId: string,
  targetUserId: string
): Promise<SendInterestResult> {
  if (senderId === targetUserId) {
    throw new AppError(400, 'SELF_INTEREST', 'You cannot send an interest to yourself');
  }

  const senderObjId = parseObjectId(senderId, 'senderId');
  const targetObjId = parseObjectId(targetUserId, 'targetUserId');

  const targetUser = await User.findOne({
    _id: targetObjId,
    'auth.accountStatus': { $nin: ['banned', 'suspended'] },
  })
    .select('_id')
    .lean();

  if (!targetUser) {
    throw new AppError(404, 'USER_NOT_FOUND', 'Target member not found');
  }

  const existingForward = await Interest.findOne({
    senderId: senderObjId,
    receiverId: targetObjId,
  });

  if (existingForward && (existingForward.status === 'sent' || existingForward.status === 'mutual')) {
    throw new AppError(
      409,
      'INTEREST_ALREADY_EXISTS',
      existingForward.status === 'mutual'
        ? 'You already have a mutual match with this member'
        : 'Interest has already been sent to this member'
    );
  }

  const reverseInterest = await Interest.findOne({
    senderId: targetObjId,
    receiverId: senderObjId,
    status: 'sent',
  });

  if (reverseInterest) {
    reverseInterest.status = 'mutual';
    await reverseInterest.save();

    let forwardInterest: IInterest;
    if (existingForward) {
      existingForward.status = 'mutual';
      forwardInterest = await existingForward.save();
    } else {
      forwardInterest = await Interest.create({
        senderId: senderObjId,
        receiverId: targetObjId,
        status: 'mutual',
      });
    }

    const conversation = await ensureConversation(senderObjId, targetObjId);

    return {
      interest: forwardInterest,
      isMutual: true,
      conversation,
    };
  }

  let interest: IInterest;
  if (existingForward) {
    existingForward.status = 'sent';
    interest = await existingForward.save();
  } else {
    interest = await Interest.create({
      senderId: senderObjId,
      receiverId: targetObjId,
      status: 'sent',
    });
  }

  return {
    interest,
    isMutual: false,
  };
}

export async function listInterests(
  userId: string,
  filter: InterestListFilter = 'all'
): Promise<PopulatedInterestItem[]> {
  const userObjId = parseObjectId(userId, 'userId');

  let query: FilterQuery<IInterest>;
  if (filter === 'sent') {
    query = { senderId: userObjId };
  } else if (filter === 'received') {
    query = { receiverId: userObjId };
  } else if (filter === 'mutual') {
    query = {
      status: 'mutual',
      $or: [{ senderId: userObjId }, { receiverId: userObjId }],
    };
  } else {
    query = {
      $or: [{ senderId: userObjId }, { receiverId: userObjId }],
    };
  }

  const interests = await Interest.find(query).sort({ updatedAt: -1 }).lean();

  const otherUserIds = Array.from(
    new Set(
      interests.map((item) =>
        item.senderId.toString() === userId
          ? item.receiverId.toString()
          : item.senderId.toString()
      )
    )
  ).map((id) => new Types.ObjectId(id));

  const users = await User.find({
    _id: { $in: otherUserIds },
    'auth.accountStatus': { $nin: ['banned', 'suspended'] },
  }).select('-auth.passwordHash -verifications');

  const userMap = new Map<string, IUser>();
  for (const user of users) {
    userMap.set(user._id.toString(), user);
  }

  return interests.map((item) => {
    const isSender = item.senderId.toString() === userId;
    const otherId = isSender ? item.receiverId.toString() : item.senderId.toString();
    const otherDoc = userMap.get(otherId);

    return {
      _id: item._id,
      senderId: item.senderId,
      receiverId: item.receiverId,
      status: item.status,
      direction: isSender ? 'sent' : 'received',
      otherUser: otherDoc
        ? toSafeUser(otherDoc, {
            viewerId: userId,
            isMutual: item.status === 'mutual',
          })
        : null,
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
    };
  });
}

export async function respondToInterest(
  userId: string,
  targetUserId: string,
  action: InterestAction
): Promise<RespondInterestResult> {
  if (userId === targetUserId) {
    throw new AppError(400, 'INVALID_TARGET', 'Target user cannot be yourself');
  }

  const userObjId = parseObjectId(userId, 'userId');
  const targetObjId = parseObjectId(targetUserId, 'targetUserId');

  if (action === 'withdraw') {
    const interest = await Interest.findOne({
      senderId: userObjId,
      receiverId: targetObjId,
      status: 'sent',
    });

    if (!interest) {
      throw new AppError(404, 'INTEREST_NOT_FOUND', 'Pending sent interest not found');
    }

    interest.status = 'withdrawn';
    await interest.save();

    return {
      interest,
      isMutual: false,
    };
  }

  const incoming = await Interest.findOne({
    senderId: targetObjId,
    receiverId: userObjId,
    status: 'sent',
  });

  if (!incoming) {
    throw new AppError(404, 'INTEREST_NOT_FOUND', 'Pending received interest not found');
  }

  if (action === 'decline') {
    incoming.status = 'declined';
    await incoming.save();

    return {
      interest: incoming,
      isMutual: false,
    };
  }

  incoming.status = 'mutual';
  await incoming.save();

  const conversation = await ensureConversation(userObjId, targetObjId);

  return {
    interest: incoming,
    isMutual: true,
    conversation,
  };
}
