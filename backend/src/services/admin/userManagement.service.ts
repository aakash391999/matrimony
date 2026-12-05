import { FilterQuery, Types } from 'mongoose';
import { AppError } from '../../middlewares/index.js';
import {
  IUser,
  IVerificationRecord,
  LookingFor,
  MembershipTier,
  User,
  VerificationState,
  VerificationStatus,
} from '../../models/index.js';
import { disconnectBannedUser } from '../../sockets/index.js';
import { AccountStatus, UserRole } from '../../types/index.js';
import { recordAuditLog } from './audit.service.js';
import { PaginationMeta } from './moderation.service.js';

export interface ListUsersQuery {
  search?: string;
  name?: string;
  email?: string;
  city?: string;
  accountStatus?: AccountStatus;
  status?: AccountStatus;
  membershipTier?: MembershipTier;
  tier?: MembershipTier;
  verificationStatus?: VerificationState;
  isVerified?: boolean;
  role?: UserRole;
  page: number;
  limit: number;
}

export interface AdminUserSummary {
  _id: Types.ObjectId;
  id: string;
  email: string;
  phone?: string;
  role: UserRole;
  accountStatus: AccountStatus;
  lastActiveAt: Date;
  fullName: string;
  lookingFor?: LookingFor;
  city?: string;
  country?: string;
  isVerified: boolean;
  verificationStatus: VerificationState;
  verificationNote?: string;
  verifications: IVerificationRecord[];
  membershipTier: MembershipTier;
  validUntil?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface UpdateUserStatusInput {
  userId: string;
  status: 'active' | 'suspended' | 'banned';
  reason?: string;
  adminId: string;
  ipAddress?: string;
}

export interface UpdateUserTierInput {
  userId: string;
  membershipTier: MembershipTier;
  validUntil?: Date | null;
  adminId: string;
  ipAddress?: string;
}

export interface UpdateUserVerificationInput {
  userId: string;
  verificationStatus: VerificationState;
  note?: string;
  docType?: string;
  adminId: string;
  ipAddress?: string;
}

const ADMIN_USER_SELECT =
  'auth.email auth.phone auth.role auth.accountStatus auth.lastActiveAt personal.fullName personal.lookingFor location.city location.country isVerified verificationStatus verificationNote verifications membershipTier validUntil createdAt updatedAt';

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function resolveVerificationStatus(doc: {
  isVerified?: boolean;
  verificationStatus?: VerificationState;
  verifications?: IVerificationRecord[];
}): VerificationState {
  if (doc.isVerified === true || doc.verificationStatus === 'verified') {
    return 'verified';
  }
  if (doc.verificationStatus) {
    return doc.verificationStatus;
  }
  if (doc.verifications?.some((v) => v.status === 'pending')) {
    return 'pending';
  }
  return 'unverified';
}

type AdminUserSource = Pick<
  IUser,
  | '_id'
  | 'auth'
  | 'personal'
  | 'location'
  | 'isVerified'
  | 'verificationStatus'
  | 'verificationNote'
  | 'verifications'
  | 'membershipTier'
  | 'validUntil'
  | 'createdAt'
  | 'updatedAt'
> & { toObject?: () => unknown };

export function toAdminUserSummary(doc: AdminUserSource): AdminUserSummary {
  const plain =
    typeof doc.toObject === 'function' ? (doc.toObject() as AdminUserSource) : doc;
  const verificationStatus = resolveVerificationStatus(plain);
  const isVerified = Boolean(plain.isVerified || verificationStatus === 'verified');

  return {
    _id: plain._id,
    id: plain._id.toString(),
    email: plain.auth.email,
    phone: plain.auth.phone,
    role: plain.auth.role,
    accountStatus: plain.auth.accountStatus,
    lastActiveAt: plain.auth.lastActiveAt,
    fullName: plain.personal.fullName,
    lookingFor: plain.personal.lookingFor,
    city: plain.location?.city,
    country: plain.location?.country,
    isVerified,
    verificationStatus,
    verificationNote: plain.verificationNote,
    verifications: plain.verifications ?? [],
    membershipTier: plain.membershipTier,
    validUntil: plain.validUntil,
    createdAt: plain.createdAt,
    updatedAt: plain.updatedAt,
  };
}

/**
 * Searches and filters users with pagination.
 */
export async function listUsers(
  query: ListUsersQuery
): Promise<{ users: AdminUserSummary[]; pagination: PaginationMeta }> {
  const filter: FilterQuery<IUser> = {};

  if (query.search) {
    const regex = new RegExp(escapeRegex(query.search), 'i');
    filter.$or = [
      { 'personal.fullName': regex },
      { 'auth.email': regex },
      { 'auth.phone': regex },
    ];
  }

  if (query.name) {
    filter['personal.fullName'] = new RegExp(escapeRegex(query.name), 'i');
  }

  if (query.email) {
    filter['auth.email'] = new RegExp(escapeRegex(query.email), 'i');
  }

  if (query.city) {
    filter['location.city'] = new RegExp(escapeRegex(query.city), 'i');
  }

  const effectiveStatus = query.accountStatus ?? query.status;
  if (effectiveStatus) {
    filter['auth.accountStatus'] = effectiveStatus;
  }

  const effectiveTier = query.membershipTier ?? query.tier;
  if (effectiveTier) {
    filter.membershipTier = effectiveTier;
  }

  if (query.verificationStatus) {
    filter.verificationStatus = query.verificationStatus;
  }

  if (query.isVerified !== undefined) {
    filter.isVerified = query.isVerified;
  }

  if (query.role) {
    filter['auth.role'] = query.role;
  }

  const skip = (query.page - 1) * query.limit;

  const [docs, total] = await Promise.all([
    User.find(filter)
      .select(ADMIN_USER_SELECT)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(query.limit)
      .lean(),
    User.countDocuments(filter),
  ]);

  const users: AdminUserSummary[] = docs.map((doc) => toAdminUserSummary(doc));

  return {
    users,
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit) || 1,
    },
  };
}

/**
 * Retrieves a full admin summary for a single user by ID.
 */
export async function getUserById(userId: string): Promise<AdminUserSummary> {
  if (!Types.ObjectId.isValid(userId)) {
    throw new AppError(400, 'INVALID_ID', 'Invalid userId');
  }

  const doc = await User.findById(userId).select(ADMIN_USER_SELECT).lean();
  if (!doc) {
    throw new AppError(404, 'USER_NOT_FOUND', 'User not found');
  }

  return toAdminUserSummary(doc);
}

const STATUS_AUDIT_ACTION: Record<'active' | 'suspended' | 'banned', string> = {
  banned: 'ban_user',
  suspended: 'suspend_user',
  active: 'reactivate_user',
};

/**
 * Updates a user's accountStatus (active, suspended, banned) and logs the action.
 */
export async function updateUserStatus(input: UpdateUserStatusInput): Promise<{
  userId: string;
  accountStatus: AccountStatus;
  user: AdminUserSummary;
}> {
  if (input.userId === input.adminId) {
    throw new AppError(
      400,
      'SELF_MODIFICATION_FORBIDDEN',
      'Administrators cannot change their own account status'
    );
  }

  const user = await User.findById(input.userId);
  if (!user) {
    throw new AppError(404, 'USER_NOT_FOUND', 'User not found');
  }

  const previousStatus = user.auth.accountStatus;
  user.auth.accountStatus = input.status;
  await user.save();

  if (input.status === 'banned' || input.status === 'suspended') {
    disconnectBannedUser(user._id.toString());
  }

  await recordAuditLog({
    adminId: input.adminId,
    action: STATUS_AUDIT_ACTION[input.status],
    targetId: user._id,
    metadata: {
      previousStatus,
      newStatus: input.status,
      reason: input.reason,
    },
    ipAddress: input.ipAddress,
  });

  return {
    userId: user._id.toString(),
    accountStatus: user.auth.accountStatus,
    user: toAdminUserSummary(user),
  };
}

/**
 * Updates a user's membership tier and expiration date, recording an audit log.
 */
export async function updateUserTier(input: UpdateUserTierInput): Promise<{
  userId: string;
  membershipTier: MembershipTier;
  validUntil?: Date;
  user: AdminUserSummary;
}> {
  const existing = await User.findById(input.userId);
  if (!existing) {
    throw new AppError(404, 'USER_NOT_FOUND', 'User not found');
  }

  const previousTier = existing.membershipTier;
  const previousValidUntil = existing.validUntil;

  const updateQuery: {
    $set: { membershipTier: MembershipTier; validUntil?: Date };
    $unset?: { validUntil: 1 };
  } = {
    $set: {
      membershipTier: input.membershipTier,
    },
  };

  if (input.validUntil instanceof Date) {
    updateQuery.$set.validUntil = input.validUntil;
  } else if (input.validUntil === null) {
    updateQuery.$unset = { validUntil: 1 };
  }

  const updatedUser = await User.findByIdAndUpdate(existing._id, updateQuery, {
    new: true,
    runValidators: true,
  });

  if (!updatedUser) {
    throw new AppError(404, 'USER_NOT_FOUND', 'User not found');
  }

  await recordAuditLog({
    adminId: input.adminId,
    action: 'change_tier',
    targetId: updatedUser._id,
    metadata: {
      previousTier,
      newTier: input.membershipTier,
      previousValidUntil,
      validUntil: input.validUntil === null ? null : updatedUser.validUntil,
    },
    ipAddress: input.ipAddress,
  });

  return {
    userId: updatedUser._id.toString(),
    membershipTier: updatedUser.membershipTier,
    validUntil: updatedUser.validUntil,
    user: toAdminUserSummary(updatedUser),
  };
}

/**
 * Updates a user's verification status/note, syncs isVerified & accountStatus,
 * optionally updates a matching verification document, and records an audit log.
 */
export async function updateUserVerification(
  input: UpdateUserVerificationInput
): Promise<{
  userId: string;
  isVerified: boolean;
  verificationStatus: VerificationState;
  verificationNote?: string;
  accountStatus: AccountStatus;
  user: AdminUserSummary;
}> {
  const user = await User.findById(input.userId);
  if (!user) {
    throw new AppError(404, 'USER_NOT_FOUND', 'User not found');
  }

  const previousVerificationStatus = user.verificationStatus;
  const previousIsVerified = user.isVerified;
  const previousAccountStatus = user.auth.accountStatus;

  user.verificationStatus = input.verificationStatus;
  user.isVerified = input.verificationStatus === 'verified';

  if (input.note !== undefined) {
    user.verificationNote = input.note.length > 0 ? input.note : undefined;
  } else if (input.verificationStatus === 'verified') {
    user.verificationNote = undefined;
  }

  if (
    input.verificationStatus === 'verified' &&
    user.auth.accountStatus === 'pending_verification'
  ) {
    user.auth.accountStatus = 'active';
  }

  if (input.docType) {
    const docStatus: VerificationStatus =
      input.verificationStatus === 'verified'
        ? 'verified'
        : input.verificationStatus === 'rejected'
          ? 'rejected'
          : 'pending';

    const existingDoc =
      user.verifications.find(
        (v) => v.docType === input.docType && v.status === 'pending'
      ) ?? user.verifications.find((v) => v.docType === input.docType);

    if (existingDoc) {
      existingDoc.status = docStatus;
      if (docStatus === 'verified' || docStatus === 'rejected') {
        existingDoc.verifiedBy = new Types.ObjectId(input.adminId);
        existingDoc.verifiedAt = new Date();
        existingDoc.rejectionReason =
          docStatus === 'rejected' ? input.note : undefined;
      } else {
        existingDoc.verifiedBy = undefined;
        existingDoc.verifiedAt = undefined;
        existingDoc.rejectionReason = undefined;
      }
    } else if (input.verificationStatus !== 'unverified') {
      user.verifications.push({
        docType: input.docType,
        status: docStatus,
        ...(docStatus !== 'pending'
          ? {
              verifiedBy: new Types.ObjectId(input.adminId),
              verifiedAt: new Date(),
            }
          : {}),
        ...(docStatus === 'rejected' && input.note
          ? { rejectionReason: input.note }
          : {}),
      });
    }
  }

  await user.save();

  await recordAuditLog({
    adminId: input.adminId,
    action: 'update_verification',
    targetId: user._id,
    metadata: {
      previousVerificationStatus,
      newVerificationStatus: user.verificationStatus,
      previousIsVerified,
      isVerified: user.isVerified,
      previousAccountStatus,
      newAccountStatus: user.auth.accountStatus,
      note: input.note,
      docType: input.docType,
    },
    ipAddress: input.ipAddress,
  });

  return {
    userId: user._id.toString(),
    isVerified: user.isVerified,
    verificationStatus: user.verificationStatus,
    verificationNote: user.verificationNote,
    accountStatus: user.auth.accountStatus,
    user: toAdminUserSummary(user),
  };
}
