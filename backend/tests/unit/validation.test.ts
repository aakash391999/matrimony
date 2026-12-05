import type { NextFunction, Request, Response } from 'express';
import { Types } from 'mongoose';
import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { AppError } from '../../src/middlewares/errorHandler.js';
import { validate } from '../../src/middlewares/validate.js';
import {
  approvePhotoSchema,
  createMasterDataSchema,
  reviewVerificationSchema,
} from '../../src/routes/admin/admin.validation.js';

function createMockReq(overrides: Partial<Request> = {}): Request {
  return {
    body: {},
    query: {},
    params: {},
    ...overrides,
  } as Request;
}

describe('validate middleware & Zod schemas', () => {
  it('passes valid body, query, and params and applies Zod coercion', () => {
    const middleware = validate({
      body: z.object({ name: z.string().trim().min(1) }),
      query: z.object({ page: z.coerce.number().int().min(1) }),
      params: z.object({ id: z.string().regex(/^[0-9a-fA-F]{24}$/) }),
    });

    const validId = new Types.ObjectId().toString();
    const req = createMockReq({
      body: { name: '  Rohan  ' },
      query: { page: '2' },
      params: { id: validId },
    });
    const res = {} as Response;
    const next = vi.fn() as unknown as NextFunction;

    middleware(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(next).toHaveBeenCalledWith();
    expect(req.body).toEqual({ name: 'Rohan' });
    expect(req.params).toEqual({ id: validId });
  });

  it('forwards 400 VALIDATION_ERROR AppError when body fails schema', () => {
    const middleware = validate({
      body: z.object({ email: z.string().email() }),
    });

    const req = createMockReq({ body: { email: 'not-an-email' } });
    const res = {} as Response;
    const next = vi.fn();

    middleware(req, res, next as unknown as NextFunction);

    expect(next).toHaveBeenCalledTimes(1);
    const err = next.mock.calls[0]?.[0] as AppError;
    expect(err).toBeInstanceOf(AppError);
    expect(err.statusCode).toBe(400);
    expect(err.code).toBe('VALIDATION_ERROR');
  });

  it('validates admin approvePhotoSchema requires decision or isApproved', () => {
    const validId = new Types.ObjectId().toString();

    const missingDecision = approvePhotoSchema.body?.safeParse({ reason: 'ok' });
    expect(missingDecision?.success).toBe(false);

    const withDecision = approvePhotoSchema.body?.safeParse({ decision: 'approve' });
    expect(withDecision?.success).toBe(true);

    const withParams = approvePhotoSchema.params?.safeParse({
      userId: validId,
      photoId: 'invalid-id',
    });
    expect(withParams?.success).toBe(false);
  });

  it('validates createMasterDataSchema and reviewVerificationSchema', () => {
    expect(
      createMasterDataSchema.body?.safeParse({ type: 'city', value: 'Udaipur' }).success
    ).toBe(true);
    expect(
      createMasterDataSchema.body?.safeParse({ type: 'unknown_type', value: 'Udaipur' }).success
    ).toBe(false);

    expect(
      reviewVerificationSchema.body?.safeParse({
        docType: 'govt_id',
        decision: 'verified',
      }).success
    ).toBe(true);
    expect(
      reviewVerificationSchema.body?.safeParse({
        docType: 'govt_id',
        decision: 'invalid_decision',
      }).success
    ).toBe(false);
  });
});
