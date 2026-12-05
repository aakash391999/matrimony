import { NextFunction, Request, Response } from 'express';
import { AppError } from '../../middlewares/errorHandler.js';
import {
  getOwnProfile,
  getProfileCompletion,
  updateOwnProfile,
  UpdateProfileInput,
} from '../../services/member/profile.service.js';

export async function getMyProfileHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      next(new AppError(401, 'UNAUTHORIZED', 'Authentication required'));
      return;
    }

    const profile = await getOwnProfile(req.user.userId);
    res.status(200).json({ profile });
  } catch (error) {
    next(error);
  }
}

export async function updateMyProfileHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      next(new AppError(401, 'UNAUTHORIZED', 'Authentication required'));
      return;
    }

    const body = req.body as UpdateProfileInput;
    const profile = await updateOwnProfile(req.user.userId, body);
    res.status(200).json({ profile });
  } catch (error) {
    next(error);
  }
}

export async function getMyProfileCompletionHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      next(new AppError(401, 'UNAUTHORIZED', 'Authentication required'));
      return;
    }

    const completion = await getProfileCompletion(req.user.userId);
    res.status(200).json(completion);
  } catch (error) {
    next(error);
  }
}
