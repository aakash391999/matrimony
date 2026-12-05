import { AppError } from '../../middlewares/index.js';
import {
  Conversation,
  IConversation,
  IInterest,
  Interest,
  User,
} from '../../models/index.js';
import { recordAuditLog } from './audit.service.js';

export interface IntroduceMatchInput {
  userAId: string;
  userBId: string;
  note?: string;
  adminId: string;
  ipAddress?: string;
}

export interface IntroduceMatchResult {
  interests: [IInterest, IInterest];
  conversation: IConversation;
}

/**
 * Facilitates a curated match between two members by creating/updating
 * mutual Interest records and ensuring a Conversation exists between them.
 */
export async function introduceMatch(
  input: IntroduceMatchInput
): Promise<IntroduceMatchResult> {
  if (input.userAId === input.userBId) {
    throw new AppError(
      400,
      'INVALID_MATCH_PAIR',
      'Cannot introduce a member to themselves'
    );
  }

  const [userA, userB] = await Promise.all([
    User.findById(input.userAId).select('auth.accountStatus').lean(),
    User.findById(input.userBId).select('auth.accountStatus').lean(),
  ]);

  if (!userA || !userB) {
    throw new AppError(
      404,
      'USER_NOT_FOUND',
      'One or both members were not found'
    );
  }

  if (
    userA.auth.accountStatus === 'banned' ||
    userA.auth.accountStatus === 'suspended' ||
    userB.auth.accountStatus === 'banned' ||
    userB.auth.accountStatus === 'suspended'
  ) {
    throw new AppError(
      400,
      'INACTIVE_MEMBER',
      'Cannot introduce suspended or banned members'
    );
  }

  const [interestAtoB, interestBtoA] = await Promise.all([
    Interest.findOneAndUpdate(
      { senderId: userA._id, receiverId: userB._id },
      { $set: { status: 'mutual' } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    ),
    Interest.findOneAndUpdate(
      { senderId: userB._id, receiverId: userA._id },
      { $set: { status: 'mutual' } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    ),
  ]);

  let conversation = await Conversation.findOne({
    participants: { $all: [userA._id, userB._id], $size: 2 },
  });

  if (!conversation) {
    conversation = await Conversation.create({
      participants: [userA._id, userB._id],
      lastMessageAt: new Date(),
      ...(input.note ? { lastMessageText: input.note } : {}),
    });
  }

  await recordAuditLog({
    adminId: input.adminId,
    action: 'concierge_introduce',
    targetId: userA._id,
    metadata: {
      userAId: userA._id.toString(),
      userBId: userB._id.toString(),
      conversationId: conversation._id.toString(),
      note: input.note,
    },
    ipAddress: input.ipAddress,
  });

  return {
    interests: [interestAtoB, interestBtoA],
    conversation,
  };
}
