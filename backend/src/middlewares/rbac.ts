import { NextFunction, Request, RequestHandler, Response } from 'express';
import { UserRole } from '../types/index.js';
import { AppError } from './errorHandler.js';

export function requireRole(roles: UserRole | readonly UserRole[]): RequestHandler {
  const allowedRoles: readonly UserRole[] = Array.isArray(roles) ? roles : [roles];

  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new AppError(401, 'UNAUTHORIZED', 'Authentication required'));
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      next(
        new AppError(
          403,
          'FORBIDDEN',
          'You do not have permission to access this resource'
        )
      );
      return;
    }

    next();
  };
}

export const adminOnly: RequestHandler = requireRole(['admin', 'superadmin']);
