import { Types } from 'mongoose';
import { IMediaItem, IUser, IUserAuth } from '../../models/User.js';
import { AppError } from '../../middlewares/errorHandler.js';

export type SafeUserAuth = Omit<IUserAuth, 'passwordHash'>;

export interface SanitizedMediaItem {
  _id?: Types.ObjectId;
  url?: string;
  blurredUrl?: string;
  isPrimary: boolean;
  isPrivate: boolean;
  isApproved: boolean;
  watermarkApplied: boolean;
  locked: boolean;
}

export interface SafeUserProfile {
  _id: Types.ObjectId;
  auth: SafeUserAuth;
  personal: IUser['personal'];
  location: IUser['location'];
  professional: IUser['professional'];
  family: IUser['family'];
  lifestyle: IUser['lifestyle'];
  partnerPreferences: IUser['partnerPreferences'];
  isVerified: boolean;
  membershipTier: IUser['membershipTier'];
  validUntil?: Date;
  media: SanitizedMediaItem[];
  createdAt: Date;
  updatedAt: Date;
}

export function parseObjectId(id: string, label = 'ID'): Types.ObjectId {
  if (!Types.ObjectId.isValid(id)) {
    throw new AppError(400, 'INVALID_ID', `Invalid ${label}`);
  }
  return new Types.ObjectId(id);
}

export function sanitizeMediaForViewer(
  media: readonly IMediaItem[],
  viewerId: string,
  ownerId: string,
  isMutual: boolean
): SanitizedMediaItem[] {
  const isOwner = viewerId === ownerId;

  const visibleItems = isOwner
    ? media
    : media.filter((item) => item.isApproved === true);

  return visibleItems.map((item) => {
    const itemWithId = item as IMediaItem & { _id?: Types.ObjectId };
    const isLocked = !isOwner && item.isPrivate && !isMutual;

    const base: SanitizedMediaItem = {
      ...(itemWithId._id ? { _id: itemWithId._id } : {}),
      ...(item.blurredUrl !== undefined ? { blurredUrl: item.blurredUrl } : {}),
      isPrimary: item.isPrimary,
      isPrivate: item.isPrivate,
      isApproved: item.isApproved,
      watermarkApplied: item.watermarkApplied,
      locked: isLocked,
    };

    if (!isLocked) {
      base.url = item.url;
    }

    return base;
  });
}

export function toSafeUser(
  user: IUser | (Omit<IUser, 'auth'> & { auth: IUserAuth; _id: Types.ObjectId }),
  options?: {
    viewerId?: string;
    isMutual?: boolean;
  }
): SafeUserProfile {
  const plain =
    typeof (user as IUser).toObject === 'function'
      ? ((user as IUser).toObject() as IUser)
      : (user as IUser);

  const ownerId = plain._id.toString();
  const viewerId = options?.viewerId ?? ownerId;
  const isMutual = options?.isMutual ?? false;

  const { passwordHash: _removed, ...safeAuth } = plain.auth;

  return {
    _id: plain._id,
    auth: safeAuth,
    personal: plain.personal,
    location: plain.location,
    professional: plain.professional,
    family: plain.family,
    lifestyle: plain.lifestyle,
    partnerPreferences: plain.partnerPreferences,
    isVerified: plain.isVerified,
    membershipTier: plain.membershipTier,
    ...(plain.validUntil !== undefined ? { validUntil: plain.validUntil } : {}),
    media: sanitizeMediaForViewer(plain.media ?? [], viewerId, ownerId, isMutual),
    createdAt: plain.createdAt,
    updatedAt: plain.updatedAt,
  };
}
