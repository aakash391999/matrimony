export const USER_ROLES = [
  'member',
  'moderator',
  'concierge',
  'admin',
  'superadmin',
] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const ACCOUNT_STATUSES = [
  'active',
  'pending_verification',
  'suspended',
  'banned',
] as const;
export type AccountStatus = (typeof ACCOUNT_STATUSES)[number];

export const VERIFICATION_STATES = [
  'unverified',
  'pending',
  'verified',
  'rejected',
] as const;
export type VerificationState = (typeof VERIFICATION_STATES)[number];

export interface AuthenticatedUser {
  userId: string;
  role: UserRole;
  email: string;
  accountStatus: AccountStatus;
}

export interface JwtTokenPayload {
  userId: string;
  role: UserRole;
  email: string;
  iat?: number;
  exp?: number;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}
