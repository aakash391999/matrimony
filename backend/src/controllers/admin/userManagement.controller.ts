import { NextFunction, Request, Response } from 'express';
import { MembershipTier, VerificationState } from '../../models/index.js';
import {
  getUserById,
  listUsers,
  updateUserStatus,
  updateUserTier,
  updateUserVerification,
} from '../../services/admin/index.js';
import { AccountStatus, UserRole } from '../../types/index.js';
import { getAdminContext, parsePagination } from './helpers.js';

interface UpdateStatusBody {
  status: 'active' | 'suspended' | 'banned';
  reason?: string;
}

interface UpdateTierBody {
  membershipTier: MembershipTier;
  validUntil?: Date | null;
}

interface UpdateVerificationBody {
  verificationStatus: VerificationState;
  note?: string;
  docType?: string;
}

function nonEmptyQueryString(value: unknown): string | undefined {
  if (typeof value !== 'string') {
    return undefined;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

export async function listUsersController(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { page, limit } = parsePagination(req.query);
    const rawAccountStatus =
      nonEmptyQueryString(req.query.accountStatus) ??
      nonEmptyQueryString(req.query.status);
    const rawMembershipTier =
      nonEmptyQueryString(req.query.membershipTier) ??
      nonEmptyQueryString(req.query.tier);
    const rawVerificationStatus = nonEmptyQueryString(
      req.query.verificationStatus
    );
    const rawRole = nonEmptyQueryString(req.query.role);
    const rawIsVerifiedStr = nonEmptyQueryString(req.query.isVerified);
    const rawIsVerified =
      rawIsVerifiedStr === 'true' || rawIsVerifiedStr === '1'
        ? true
        : rawIsVerifiedStr === 'false' || rawIsVerifiedStr === '0'
          ? false
          : undefined;

    const result = await listUsers({
      search: nonEmptyQueryString(req.query.search),
      name: nonEmptyQueryString(req.query.name),
      email: nonEmptyQueryString(req.query.email),
      city: nonEmptyQueryString(req.query.city),
      accountStatus: rawAccountStatus as AccountStatus | undefined,
      membershipTier: rawMembershipTier as MembershipTier | undefined,
      verificationStatus: rawVerificationStatus as VerificationState | undefined,
      isVerified: rawIsVerified,
      role: rawRole as UserRole | undefined,
      page,
      limit,
    });
    res.status(200).json({ data: result });
  } catch (error) {
    next(error);
  }
}

export async function getUserByIdController(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = await getUserById(String(req.params.userId));
    res.status(200).json({ data: user });
  } catch (error) {
    next(error);
  }
}

export async function updateUserStatusController(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { adminId, ipAddress } = getAdminContext(req);
    const body = req.body as UpdateStatusBody;
    const result = await updateUserStatus({
      userId: String(req.params.userId),
      status: body.status,
      reason: body.reason,
      adminId,
      ipAddress,
    });
    res.status(200).json({ data: result });
  } catch (error) {
    next(error);
  }
}

export async function updateUserTierController(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { adminId, ipAddress } = getAdminContext(req);
    const body = req.body as UpdateTierBody;
    const result = await updateUserTier({
      userId: String(req.params.userId),
      membershipTier: body.membershipTier,
      validUntil: body.validUntil,
      adminId,
      ipAddress,
    });
    res.status(200).json({ data: result });
  } catch (error) {
    next(error);
  }
}

export async function updateUserVerificationController(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { adminId, ipAddress } = getAdminContext(req);
    const body = req.body as UpdateVerificationBody;
    const result = await updateUserVerification({
      userId: String(req.params.userId),
      verificationStatus: body.verificationStatus,
      note: body.note,
      docType: body.docType,
      adminId,
      ipAddress,
    });
    res.status(200).json({ data: result });
  } catch (error) {
    next(error);
  }
}
