import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { JwtTokenPayload } from '../types/index.js';
import { AppError } from './errorHandler.js';

function isJwtTokenPayload(decoded: unknown): decoded is JwtTokenPayload {
  return (
    typeof decoded === 'object' &&
    decoded !== null &&
    'userId' in decoded &&
    typeof (decoded as { userId: unknown }).userId === 'string'
  );
}

export async function authenticateJWT(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      next(new AppError(401, 'UNAUTHORIZED', 'Missing or invalid Authorization header'));
      return;
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      next(new AppError(401, 'UNAUTHORIZED', 'Authentication token is empty'));
      return;
    }

    let decoded: unknown;
    try {
      decoded = jwt.verify(token, env.JWT_SECRET);
    } catch {
      next(new AppError(401, 'INVALID_TOKEN', 'Invalid or expired authentication token'));
      return;
    }

    if (!isJwtTokenPayload(decoded)) {
      next(new AppError(401, 'INVALID_TOKEN', 'Malformed authentication token payload'));
      return;
    }

    const user = await User.findById(decoded.userId)
      .select('auth.email auth.role auth.accountStatus')
      .lean();

    if (!user) {
      next(new AppError(401, 'USER_NOT_FOUND', 'Authenticated user no longer exists'));
      return;
    }

    const { accountStatus, role, email } = user.auth;

    if (accountStatus === 'banned' || accountStatus === 'suspended') {
      next(
        new AppError(
          403,
          accountStatus === 'banned' ? 'ACCOUNT_BANNED' : 'ACCOUNT_SUSPENDED',
          `Account is ${accountStatus}`
        )
      );
      return;
    }

    req.user = {
      userId: user._id.toString(),
      role,
      email,
      accountStatus,
    };

    next();
  } catch (error) {
    next(error);
  }
}
