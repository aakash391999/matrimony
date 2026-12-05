import { Types } from 'mongoose';
import { cloudinary } from '../../config/cloudinary.js';
import { AppError } from '../../middlewares/index.js';
import { IMediaItem, IVerificationRecord, User, VerificationState } from '../../models/index.js';
import { AccountStatus } from '../../types/index.js';
import { recordAuditLog } from './audit.service.js';

export interface PaginationParams {
  page: number;
  limit: number;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PendingVerificationUser {
  _id: Types.ObjectId;
  email: string;
  fullName: string;
  city?: string;
  accountStatus: AccountStatus;
  isVerified: boolean;
  verifications: IVerificationRecord[];
  createdAt: Date;
}

export interface ReviewVerificationInput {
  userId: string;
  docType: string;
  decision: 'verified' | 'rejected';
  rejectionReason?: string;
  adminId: string;
  ipAddress?: string;
}

export interface UnapprovedPhotoUser {
  _id: Types.ObjectId;
  email: string;
  fullName: string;
  unapprovedPhotos: IMediaItem[];
}

export interface ReviewPhotoInput {
  userId: string;
  photoId: string;
  decision: 'approve' | 'reject';
  reason?: string;
  adminId: string;
  ipAddress?: string;
}

/**
 * Lists members that have at least one pending verification record.
 */
export async function listPendingVerifications(
  pagination: PaginationParams
): Promise<{ items: PendingVerificationUser[]; pagination: PaginationMeta }> {
  const filter = { 'verifications.status': 'pending' };
  const skip = (pagination.page - 1) * pagination.limit;

  const [users, total] = await Promise.all([
    User.find(filter)
      .select(
        'auth.email auth.accountStatus personal.fullName location.city verifications isVerified createdAt'
      )
      .sort({ createdAt: 1 })
      .skip(skip)
      .limit(pagination.limit)
      .lean(),
    User.countDocuments(filter),
  ]);

  const items: PendingVerificationUser[] = users.map((user) => ({
    _id: user._id,
    email: user.auth.email,
    fullName: user.personal.fullName,
    city: user.location?.city,
    accountStatus: user.auth.accountStatus,
    isVerified: user.isVerified,
    verifications: user.verifications.filter((v) => v.status === 'pending'),
    createdAt: user.createdAt,
  }));

  return {
    items,
    pagination: {
      page: pagination.page,
      limit: pagination.limit,
      total,
      totalPages: Math.ceil(total / pagination.limit) || 1,
    },
  };
}

/**
 * Approves or rejects a user's verification document and records an audit log.
 */
export async function reviewVerification(
  input: ReviewVerificationInput
): Promise<{
  userId: string;
  isVerified: boolean;
  verificationStatus: VerificationState;
  verificationNote?: string;
  accountStatus: AccountStatus;
  verifications: IVerificationRecord[];
}> {
  const user = await User.findById(input.userId);
  if (!user) {
    throw new AppError(404, 'USER_NOT_FOUND', 'User not found');
  }

  const targetVerification =
    user.verifications.find(
      (v) => v.docType === input.docType && v.status === 'pending'
    ) ?? user.verifications.find((v) => v.docType === input.docType);

  if (!targetVerification) {
    throw new AppError(
      404,
      'VERIFICATION_NOT_FOUND',
      `Verification document of type '${input.docType}' not found for user`
    );
  }

  targetVerification.status = input.decision;
  targetVerification.verifiedBy = new Types.ObjectId(input.adminId);
  targetVerification.verifiedAt = new Date();
  targetVerification.rejectionReason =
    input.decision === 'rejected' ? input.rejectionReason : undefined;

  if (input.decision === 'verified') {
    user.isVerified = true;
    user.verificationStatus = 'verified';
    user.verificationNote = undefined;
    if (user.auth.accountStatus === 'pending_verification') {
      user.auth.accountStatus = 'active';
    }
  } else {
    if (!user.isVerified) {
      user.verificationStatus = user.verifications.some((v) => v.status === 'pending')
        ? 'pending'
        : 'rejected';
    }
    user.verificationNote = input.rejectionReason;
  }

  await user.save();

  await recordAuditLog({
    adminId: input.adminId,
    action: 'verify_document',
    targetId: user._id,
    metadata: {
      docType: input.docType,
      decision: input.decision,
      rejectionReason: input.rejectionReason,
    },
    ipAddress: input.ipAddress,
  });

  return {
    userId: user._id.toString(),
    isVerified: user.isVerified,
    verificationStatus: user.verificationStatus,
    verificationNote: user.verificationNote,
    accountStatus: user.auth.accountStatus,
    verifications: user.verifications,
  };
}

/**
 * Lists users that have unapproved photos awaiting moderation.
 */
export async function listUnapprovedPhotos(
  pagination: PaginationParams
): Promise<{ items: UnapprovedPhotoUser[]; pagination: PaginationMeta }> {
  const filter = { 'media.isApproved': false };
  const skip = (pagination.page - 1) * pagination.limit;

  const [users, total] = await Promise.all([
    User.find(filter)
      .select('auth.email personal.fullName media')
      .sort({ updatedAt: 1 })
      .skip(skip)
      .limit(pagination.limit)
      .lean(),
    User.countDocuments(filter),
  ]);

  const items: UnapprovedPhotoUser[] = users.map((user) => ({
    _id: user._id,
    email: user.auth.email,
    fullName: user.personal.fullName,
    unapprovedPhotos: user.media.filter((item) => !item.isApproved),
  }));

  return {
    items,
    pagination: {
      page: pagination.page,
      limit: pagination.limit,
      total,
      totalPages: Math.ceil(total / pagination.limit) || 1,
    },
  };
}

/**
 * Approves or rejects (removes) a user's photo and records an audit log.
 */
export async function reviewPhoto(input: ReviewPhotoInput): Promise<{
  userId: string;
  photoId: string;
  decision: 'approve' | 'reject';
  remainingMediaCount: number;
}> {
  const user = await User.findById(input.userId);
  if (!user) {
    throw new AppError(404, 'USER_NOT_FOUND', 'User not found');
  }

  const photoIndex = user.media.findIndex((item) => {
    const subdoc = item as IMediaItem & { _id?: Types.ObjectId };
    return subdoc._id?.toString() === input.photoId;
  });

  if (photoIndex === -1) {
    throw new AppError(404, 'PHOTO_NOT_FOUND', 'Photo not found for user');
  }

  const targetPhoto = user.media[photoIndex];
  const publicId = targetPhoto.publicId;

  if (input.decision === 'approve') {
    targetPhoto.isApproved = true;
  } else {
    user.media.splice(photoIndex, 1);
    if (publicId) {
      try {
        await cloudinary.uploader.destroy(publicId);
      } catch {
        // Best-effort cleanup; do not block moderation if Cloudinary is unconfigured.
      }
    }
  }

  await user.save();

  await recordAuditLog({
    adminId: input.adminId,
    action: 'approve_photo',
    targetId: user._id,
    metadata: {
      photoId: input.photoId,
      publicId,
      decision: input.decision,
      reason: input.reason,
    },
    ipAddress: input.ipAddress,
  });

  return {
    userId: user._id.toString(),
    photoId: input.photoId,
    decision: input.decision,
    remainingMediaCount: user.media.length,
  };
}
