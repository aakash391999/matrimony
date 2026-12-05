import { Request } from 'express';
import { AppError } from '../../middlewares/index.js';

export interface AdminContext {
  adminId: string;
  ipAddress?: string;
}

/**
 * Extracts the authenticated admin's ID and request IP address.
 */
export function getAdminContext(req: Request): AdminContext {
  if (!req.user) {
    throw new AppError(401, 'UNAUTHORIZED', 'Authentication required');
  }

  return {
    adminId: req.user.userId,
    ipAddress: req.ip,
  };
}

/**
 * Parses positive integer pagination parameters from query strings.
 */
export function parsePagination(
  query: Request['query'],
  defaultLimit = 20,
  maxLimit = 100
): { page: number; limit: number } {
  const rawPage = typeof query.page === 'string' ? Number(query.page) : 1;
  const rawLimit =
    typeof query.limit === 'string' ? Number(query.limit) : defaultLimit;

  const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;
  const limit =
    Number.isFinite(rawLimit) && rawLimit >= 1
      ? Math.min(Math.floor(rawLimit), maxLimit)
      : defaultLimit;

  return { page, limit };
}
