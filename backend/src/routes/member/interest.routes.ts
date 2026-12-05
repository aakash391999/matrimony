import { Router } from 'express';
import { z } from 'zod';
import {
  listInterestsHandler,
  respondInterestHandler,
  sendInterestHandler,
} from '../../controllers/member/interest.controller.js';
import { authenticateJWT } from '../../middlewares/auth.js';
import { validate } from '../../middlewares/validate.js';

const sendInterestSchema = z.object({
  targetUserId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid targetUserId'),
});

const listInterestsQuerySchema = z.object({
  type: z.enum(['all', 'sent', 'received', 'mutual']).optional(),
});

const targetUserParamsSchema = z.object({
  targetUserId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid targetUserId'),
});

const respondInterestSchema = z.object({
  action: z.enum(['accept', 'decline', 'withdraw']),
});

export const interestRouter: Router = Router();

interestRouter.use(authenticateJWT);

interestRouter.post('/', validate({ body: sendInterestSchema }), sendInterestHandler);
interestRouter.get('/', validate({ query: listInterestsQuerySchema }), listInterestsHandler);
interestRouter.patch(
  '/:targetUserId',
  validate({ params: targetUserParamsSchema, body: respondInterestSchema }),
  respondInterestHandler
);
