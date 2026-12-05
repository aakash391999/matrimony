import { Router } from 'express';
import { z } from 'zod';
import {
  getProfileByIdHandler,
  searchProfilesHandler,
} from '../../controllers/member/search.controller.js';
import { authenticateJWT } from '../../middlewares/auth.js';
import { validate } from '../../middlewares/validate.js';
import { DIET_OPTIONS, LOOKING_FOR_OPTIONS } from '../../models/User.js';

const searchQuerySchema = z.object({
  lookingFor: z.enum(LOOKING_FOR_OPTIONS).optional(),
  ageMin: z.coerce.number().int().min(18).max(100).optional(),
  ageMax: z.coerce.number().int().min(18).max(100).optional(),
  religion: z.string().trim().min(1).max(80).optional(),
  community: z.string().trim().min(1).max(80).optional(),
  city: z.string().trim().min(1).max(80).optional(),
  country: z.string().trim().min(1).max(80).optional(),
  motherTongue: z.string().trim().min(1).max(80).optional(),
  education: z.string().trim().min(1).max(120).optional(),
  profession: z.string().trim().min(1).max(120).optional(),
  diet: z.enum(DIET_OPTIONS).optional(),
  verifiedOnly: z.enum(['true', 'false']).optional(),
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(50).optional(),
});

const profileParamsSchema = z.object({
  userId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid userId'),
});

export const searchRouter: Router = Router();

searchRouter.use(authenticateJWT);

searchRouter.get('/search', validate({ query: searchQuerySchema }), searchProfilesHandler);
searchRouter.get('/profiles/:userId', validate({ params: profileParamsSchema }), getProfileByIdHandler);
