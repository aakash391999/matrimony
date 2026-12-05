import type { NextFunction, Request, Response } from 'express';
import { describe, expect, it, vi } from 'vitest';
import { AppError } from '../../src/middlewares/errorHandler.js';
import { adminOnly, requireRole } from '../../src/middlewares/rbac.js';

function createReqWithRole(role?: 'member' | 'moderator' | 'admin' | 'superadmin'): Request {
  if (!role) {
    return {} as Request;
  }

  return {
    user: {
      userId: '507f1f77bcf86cd799439011',
      role,
      email: `${role}@vowelle.test`,
      accountStatus: 'active',
    },
  } as Request;
}

describe('RBAC middleware (requireRole & adminOnly)', () => {
  it('returns 401 UNAUTHORIZED when req.user is missing', () => {
    const req = createReqWithRole(undefined);
    const next = vi.fn();

    adminOnly(req, {} as Response, next as unknown as NextFunction);

    const err = next.mock.calls[0]?.[0] as AppError;
    expect(err).toBeInstanceOf(AppError);
    expect(err.statusCode).toBe(401);
    expect(err.code).toBe('UNAUTHORIZED');
  });

  it('returns 403 FORBIDDEN when member accesses adminOnly route', () => {
    const req = createReqWithRole('member');
    const next = vi.fn();

    adminOnly(req, {} as Response, next as unknown as NextFunction);

    const err = next.mock.calls[0]?.[0] as AppError;
    expect(err).toBeInstanceOf(AppError);
    expect(err.statusCode).toBe(403);
    expect(err.code).toBe('FORBIDDEN');
  });

  it('blocks moderator on adminOnly but allows moderator on requireRole with moderator', () => {
    const modReq = createReqWithRole('moderator');
    const adminOnlyNext = vi.fn();
    adminOnly(modReq, {} as Response, adminOnlyNext as unknown as NextFunction);

    const err = adminOnlyNext.mock.calls[0]?.[0] as AppError;
    expect(err).toBeInstanceOf(AppError);
    expect(err.statusCode).toBe(403);

    const staffMiddleware = requireRole(['admin', 'superadmin', 'moderator']);
    const staffNext = vi.fn();
    staffMiddleware(modReq, {} as Response, staffNext as unknown as NextFunction);
    expect(staffNext).toHaveBeenCalledWith();
  });

  it('allows admin and superadmin on adminOnly', () => {
    for (const role of ['admin', 'superadmin'] as const) {
      const req = createReqWithRole(role);
      const next = vi.fn();

      adminOnly(req, {} as Response, next as unknown as NextFunction);

      expect(next).toHaveBeenCalledTimes(1);
      expect(next).toHaveBeenCalledWith();
    }
  });
});
