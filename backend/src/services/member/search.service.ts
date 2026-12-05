import { FilterQuery, Types } from 'mongoose';
import { AppError } from '../../middlewares/errorHandler.js';
import { Interest } from '../../models/Interest.js';
import { DietType, IUser, LookingFor, User } from '../../models/User.js';
import { parseObjectId, SafeUserProfile, toSafeUser } from './helpers.js';

export interface SearchProfilesFilters {
  lookingFor?: LookingFor;
  ageMin?: number;
  ageMax?: number;
  religion?: string;
  community?: string;
  city?: string;
  country?: string;
  motherTongue?: string;
  education?: string;
  profession?: string;
  diet?: DietType;
  verifiedOnly?: boolean;
  page?: number;
  limit?: number;
}

export interface SearchProfilesResult {
  profiles: SafeUserProfile[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function exactCaseInsensitiveRegex(value: string): RegExp {
  return new RegExp(`^${escapeRegex(value.trim())}$`, 'i');
}

async function getMutualPartnerIds(
  requesterObjectId: Types.ObjectId,
  candidateIds: readonly Types.ObjectId[]
): Promise<Set<string>> {
  if (candidateIds.length === 0) {
    return new Set<string>();
  }

  const mutualInterests = await Interest.find({
    status: 'mutual',
    $or: [
      { senderId: requesterObjectId, receiverId: { $in: candidateIds } },
      { receiverId: requesterObjectId, senderId: { $in: candidateIds } },
    ],
  })
    .select('senderId receiverId')
    .lean();

  const requesterStr = requesterObjectId.toString();
  const mutualIds = new Set<string>();

  for (const item of mutualInterests) {
    const senderStr = item.senderId.toString();
    const receiverStr = item.receiverId.toString();
    mutualIds.add(senderStr === requesterStr ? receiverStr : senderStr);
  }

  return mutualIds;
}

export async function searchProfiles(
  requesterId: string,
  filters: SearchProfilesFilters
): Promise<SearchProfilesResult> {
  const requesterObjectId = parseObjectId(requesterId, 'requesterId');

  const query: FilterQuery<IUser> = {
    _id: { $ne: requesterObjectId },
    'auth.accountStatus': { $nin: ['banned', 'suspended'] },
  };

  if (filters.lookingFor !== undefined) {
    query['personal.lookingFor'] = filters.lookingFor;
  }

  if (filters.ageMin !== undefined || filters.ageMax !== undefined) {
    const now = new Date();
    const dobFilter: { $gte?: Date; $lte?: Date } = {};

    if (filters.ageMin !== undefined) {
      const maxDob = new Date(now);
      maxDob.setFullYear(maxDob.getFullYear() - filters.ageMin);
      dobFilter.$lte = maxDob;
    }

    if (filters.ageMax !== undefined) {
      const minDob = new Date(now);
      minDob.setFullYear(minDob.getFullYear() - (filters.ageMax + 1));
      minDob.setDate(minDob.getDate() + 1);
      dobFilter.$gte = minDob;
    }

    query['personal.dateOfBirth'] = dobFilter;
  }

  if (filters.religion) {
    query['personal.religion'] = exactCaseInsensitiveRegex(filters.religion);
  }
  if (filters.community) {
    query['personal.community'] = exactCaseInsensitiveRegex(filters.community);
  }
  if (filters.motherTongue) {
    query['personal.motherTongue'] = exactCaseInsensitiveRegex(filters.motherTongue);
  }
  if (filters.city) {
    query['location.city'] = exactCaseInsensitiveRegex(filters.city);
  }
  if (filters.country) {
    query['location.country'] = exactCaseInsensitiveRegex(filters.country);
  }
  if (filters.education) {
    query['professional.educationDegree'] = exactCaseInsensitiveRegex(filters.education);
  }
  if (filters.profession) {
    query['professional.profession'] = exactCaseInsensitiveRegex(filters.profession);
  }
  if (filters.diet !== undefined) {
    query['lifestyle.diet'] = filters.diet;
  }
  if (filters.verifiedOnly === true) {
    query.isVerified = true;
  }

  const page = Math.max(1, filters.page ?? 1);
  const limit = Math.min(50, Math.max(1, filters.limit ?? 20));
  const skip = (page - 1) * limit;

  const [users, total] = await Promise.all([
    User.find(query)
      .select('-auth.passwordHash -verifications')
      .sort({ 'auth.lastActiveAt': -1, createdAt: -1 })
      .skip(skip)
      .limit(limit),
    User.countDocuments(query),
  ]);

  const candidateIds = users.map((u) => u._id);
  const mutualIds = await getMutualPartnerIds(requesterObjectId, candidateIds);

  const profiles = users.map((user) =>
    toSafeUser(user, {
      viewerId: requesterId,
      isMutual: mutualIds.has(user._id.toString()),
    })
  );

  return {
    profiles,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

export async function getProfileById(
  requesterId: string,
  targetUserId: string
): Promise<SafeUserProfile> {
  const requesterObjectId = parseObjectId(requesterId, 'requesterId');
  const targetObjectId = parseObjectId(targetUserId, 'userId');

  const user = await User.findOne({
    _id: targetObjectId,
    'auth.accountStatus': { $nin: ['banned', 'suspended'] },
  }).select('-auth.passwordHash -verifications');

  if (!user) {
    throw new AppError(404, 'PROFILE_NOT_FOUND', 'Profile not found');
  }

  const isOwner = requesterId === targetUserId;
  let isMutual = false;

  if (!isOwner) {
    const mutualIds = await getMutualPartnerIds(requesterObjectId, [targetObjectId]);
    isMutual = mutualIds.has(targetUserId);
  }

  return toSafeUser(user, {
    viewerId: requesterId,
    isMutual,
  });
}
