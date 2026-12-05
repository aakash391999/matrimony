import { z } from 'zod';
import { ValidationSchemas } from '../../middlewares/index.js';
import { MASTER_DATA_TYPES, MEMBERSHIP_TIERS } from '../../models/index.js';
import { ACCOUNT_STATUSES, USER_ROLES, VERIFICATION_STATES } from '../../types/index.js';

const objectIdSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, 'Invalid ObjectId format');

const emptyStringToUndefined = (val: unknown): unknown => {
  if (typeof val === 'string' && val.trim() === '') {
    return undefined;
  }
  return val;
};

const optionalTrimmedString = z.preprocess(
  emptyStringToUndefined,
  z.string().trim().optional()
);

const isVerifiedQuerySchema = z.preprocess((val) => {
  const normalized = emptyStringToUndefined(val);
  if (normalized === '1' || normalized === true) {
    return 'true';
  }
  if (normalized === '0' || normalized === false) {
    return 'false';
  }
  return normalized;
}, z.enum(['true', 'false']).optional());

const validUntilSchema = z.preprocess(
  emptyStringToUndefined,
  z
    .union([
      z.null(),
      z.date(),
      z
        .string()
        .trim()
        .min(1)
        .refine(
          (val) =>
            !/^-?\d+(\.\d+)?$/.test(val) && !Number.isNaN(Date.parse(val)),
          {
            message: 'Invalid date format',
          }
        )
        .transform((val) => new Date(val)),
    ])
    .optional()
);

const paginationQuerySchema = z.object({
  page: z.preprocess(
    emptyStringToUndefined,
    z.coerce.number().int().min(1).optional()
  ),
  limit: z.preprocess(
    emptyStringToUndefined,
    z.coerce.number().int().min(1).max(100).optional()
  ),
});

export const paginationOnlySchema: ValidationSchemas = {
  query: paginationQuerySchema,
};

export const reviewVerificationSchema: ValidationSchemas = {
  params: z.object({
    userId: objectIdSchema,
  }),
  body: z.object({
    docType: z.string().trim().min(1, 'docType is required'),
    decision: z.enum(['verified', 'rejected']),
    rejectionReason: z.string().trim().max(500).optional(),
  }),
};

export const approvePhotoSchema: ValidationSchemas = {
  params: z.object({
    userId: objectIdSchema,
    photoId: objectIdSchema,
  }),
  body: z
    .object({
      decision: z.enum(['approve', 'reject']).optional(),
      isApproved: z.boolean().optional(),
      reason: z.string().trim().max(500).optional(),
    })
    .refine(
      (data) => data.decision !== undefined || data.isApproved !== undefined,
      {
        message: 'Either decision or isApproved must be provided',
      }
    ),
};

export const listUsersSchema: ValidationSchemas = {
  query: paginationQuerySchema.extend({
    search: optionalTrimmedString,
    name: optionalTrimmedString,
    email: optionalTrimmedString,
    city: optionalTrimmedString,
    accountStatus: z.preprocess(
      emptyStringToUndefined,
      z.enum(ACCOUNT_STATUSES).optional()
    ),
    status: z.preprocess(
      emptyStringToUndefined,
      z.enum(ACCOUNT_STATUSES).optional()
    ),
    membershipTier: z.preprocess(
      emptyStringToUndefined,
      z.enum(MEMBERSHIP_TIERS).optional()
    ),
    tier: z.preprocess(
      emptyStringToUndefined,
      z.enum(MEMBERSHIP_TIERS).optional()
    ),
    verificationStatus: z.preprocess(
      emptyStringToUndefined,
      z.enum(VERIFICATION_STATES).optional()
    ),
    isVerified: isVerifiedQuerySchema,
    role: z.preprocess(
      emptyStringToUndefined,
      z.enum(USER_ROLES).optional()
    ),
  }),
};

export const userIdParamSchema: ValidationSchemas = {
  params: z.object({
    userId: objectIdSchema,
  }),
};

export const updateUserStatusSchema: ValidationSchemas = {
  params: z.object({
    userId: objectIdSchema,
  }),
  body: z.object({
    status: z.enum(['active', 'suspended', 'banned']),
    reason: z.string().trim().max(500).optional(),
  }),
};

export const updateUserTierSchema: ValidationSchemas = {
  params: z.object({
    userId: objectIdSchema,
  }),
  body: z.object({
    membershipTier: z.enum(MEMBERSHIP_TIERS),
    validUntil: validUntilSchema,
  }),
};

export const updateUserVerificationSchema: ValidationSchemas = {
  params: z.object({
    userId: objectIdSchema,
  }),
  body: z.object({
    verificationStatus: z.enum(VERIFICATION_STATES),
    note: z.string().trim().max(500).optional(),
    docType: z.string().trim().min(1).max(100).optional(),
  }),
};

export const listMasterDataSchema: ValidationSchemas = {
  query: z.object({
    type: z.enum(MASTER_DATA_TYPES).optional(),
  }),
};

export const createMasterDataSchema: ValidationSchemas = {
  body: z.object({
    type: z.enum(MASTER_DATA_TYPES),
    value: z.string().trim().min(1).max(120),
    sortOrder: z.number().int().min(0).optional(),
    isActive: z.boolean().optional(),
  }),
};

export const updateMasterDataSchema: ValidationSchemas = {
  params: z.object({
    id: objectIdSchema,
  }),
  body: z
    .object({
      value: z.string().trim().min(1).max(120).optional(),
      sortOrder: z.number().int().min(0).optional(),
      isActive: z.boolean().optional(),
    })
    .refine(
      (data) =>
        data.value !== undefined ||
        data.sortOrder !== undefined ||
        data.isActive !== undefined,
      {
        message: 'At least one field (value, sortOrder, isActive) must be provided',
      }
    ),
};

export const masterDataIdParamSchema: ValidationSchemas = {
  params: z.object({
    id: objectIdSchema,
  }),
};

export const introduceMatchSchema: ValidationSchemas = {
  body: z.object({
    userAId: objectIdSchema,
    userBId: objectIdSchema,
    note: z.string().trim().max(500).optional(),
  }),
};

export const listAuditLogsSchema: ValidationSchemas = {
  query: paginationQuerySchema.extend({
    action: z.string().trim().optional(),
    adminId: objectIdSchema.optional(),
  }),
};
