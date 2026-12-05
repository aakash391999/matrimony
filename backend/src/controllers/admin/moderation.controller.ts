import { NextFunction, Request, Response } from 'express';
import {
  listPendingVerifications,
  listUnapprovedPhotos,
  reviewPhoto,
  reviewVerification,
} from '../../services/admin/index.js';
import { getAdminContext, parsePagination } from './helpers.js';

interface ReviewVerificationBody {
  docType: string;
  decision: 'verified' | 'rejected';
  rejectionReason?: string;
}

interface ReviewPhotoBody {
  decision?: 'approve' | 'reject';
  isApproved?: boolean;
  reason?: string;
}

export async function getPendingVerificationsController(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const pagination = parsePagination(req.query);
    const result = await listPendingVerifications(pagination);
    res.status(200).json({ data: result });
  } catch (error) {
    next(error);
  }
}

export async function reviewVerificationController(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { adminId, ipAddress } = getAdminContext(req);
    const body = req.body as ReviewVerificationBody;
    const result = await reviewVerification({
      userId: String(req.params.userId),
      docType: body.docType,
      decision: body.decision,
      rejectionReason: body.rejectionReason,
      adminId,
      ipAddress,
    });
    res.status(200).json({ data: result });
  } catch (error) {
    next(error);
  }
}

export async function getUnapprovedPhotosController(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const pagination = parsePagination(req.query);
    const result = await listUnapprovedPhotos(pagination);
    res.status(200).json({ data: result });
  } catch (error) {
    next(error);
  }
}

export async function approvePhotoController(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { adminId, ipAddress } = getAdminContext(req);
    const body = req.body as ReviewPhotoBody;
    const decision: 'approve' | 'reject' =
      body.decision ?? (body.isApproved === false ? 'reject' : 'approve');

    const result = await reviewPhoto({
      userId: String(req.params.userId),
      photoId: String(req.params.photoId),
      decision,
      reason: body.reason,
      adminId,
      ipAddress,
    });
    res.status(200).json({ data: result });
  } catch (error) {
    next(error);
  }
}
