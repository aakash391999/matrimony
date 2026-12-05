import { NextFunction, Request, Response } from 'express';
import { AppError } from '../../middlewares/errorHandler.js';
import {
  InterestAction,
  InterestListFilter,
  listInterests,
  respondToInterest,
  sendInterest,
} from '../../services/member/interest.service.js';

export async function sendInterestHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      next(new AppError(401, 'UNAUTHORIZED', 'Authentication required'));
      return;
    }

    const { targetUserId } = req.body as { targetUserId: string };
    const result = await sendInterest(req.user.userId, targetUserId);
    res.status(result.isMutual ? 200 : 201).json(result);
  } catch (error) {
    next(error);
  }
}

export async function listInterestsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      next(new AppError(401, 'UNAUTHORIZED', 'Authentication required'));
      return;
    }

    const typeParam = typeof req.query.type === 'string' ? req.query.type : 'all';
    const filter = typeParam as InterestListFilter;
    const interests = await listInterests(req.user.userId, filter);
    res.status(200).json({ interests });
  } catch (error) {
    next(error);
  }
}

export async function respondInterestHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      next(new AppError(401, 'UNAUTHORIZED', 'Authentication required'));
      return;
    }

    const targetUserId = String(req.params.targetUserId);
    const { action } = req.body as { action: InterestAction };
    const result = await respondToInterest(req.user.userId, targetUserId, action);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}
