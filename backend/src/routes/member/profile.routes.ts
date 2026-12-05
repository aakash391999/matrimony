import { Router } from 'express';
import { z } from 'zod';
import {
  getMyProfileCompletionHandler,
  getMyProfileHandler,
  updateMyProfileHandler,
} from '../../controllers/member/profile.controller.js';
import { authenticateJWT } from '../../middlewares/auth.js';
import { validate } from '../../middlewares/validate.js';
import {
  DIET_OPTIONS,
  FAMILY_VALUES_OPTIONS,
  LOOKING_FOR_OPTIONS,
} from '../../models/User.js';

const numberRangeSchema = z
  .object({
    min: z.number().finite().optional(),
    max: z.number().finite().optional(),
  })
  .refine(
    (range) => range.min === undefined || range.max === undefined || range.min <= range.max,
    { message: 'min must be less than or equal to max' }
  );

const updateProfileSchema = z.object({
  personal: z
    .object({
      fullName: z.string().trim().min(1).max(120).optional(),
      gender: z.string().trim().min(1).max(50).optional(),
      lookingFor: z.enum(LOOKING_FOR_OPTIONS).optional(),
      dateOfBirth: z.coerce.date().optional(),
      heightCm: z.number().min(100).max(250).optional(),
      motherTongue: z.string().trim().min(1).max(80).optional(),
      religion: z.string().trim().min(1).max(80).optional(),
      community: z.string().trim().min(1).max(80).optional(),
    })
    .optional(),
  location: z
    .object({
      city: z.string().trim().min(1).max(80).optional(),
      state: z.string().trim().min(1).max(80).optional(),
      country: z.string().trim().min(1).max(80).optional(),
      coordinates: z
        .object({
          type: z.literal('Point'),
          coordinates: z.tuple([z.number().min(-180).max(180), z.number().min(-90).max(90)]),
        })
        .optional(),
    })
    .optional(),
  professional: z
    .object({
      educationDegree: z.string().trim().min(1).max(120).optional(),
      university: z.string().trim().min(1).max(120).optional(),
      profession: z.string().trim().min(1).max(120).optional(),
      employerOrIndustry: z.string().trim().min(1).max(120).optional(),
      incomeRange: z.string().trim().min(1).max(80).optional(),
    })
    .optional(),
  family: z
    .object({
      familyStructure: z.string().trim().min(1).max(80).optional(),
      fatherOccupation: z.string().trim().min(1).max(120).optional(),
      motherOccupation: z.string().trim().min(1).max(120).optional(),
      siblingsCount: z.number().int().min(0).max(20).optional(),
      familyValues: z.enum(FAMILY_VALUES_OPTIONS).optional(),
      familyOrigin: z.string().trim().min(1).max(120).optional(),
    })
    .optional(),
  lifestyle: z
    .object({
      diet: z.enum(DIET_OPTIONS).optional(),
      drinking: z.string().trim().min(1).max(50).optional(),
      smoking: z.string().trim().min(1).max(50).optional(),
      personalInterests: z.array(z.string().trim().min(1).max(60)).max(30).optional(),
    })
    .optional(),
  partnerPreferences: z
    .object({
      ageRange: numberRangeSchema.optional(),
      heightRange: numberRangeSchema.optional(),
      preferredCities: z.array(z.string().trim().min(1).max(80)).max(20).optional(),
      preferredCountries: z.array(z.string().trim().min(1).max(80)).max(20).optional(),
      religion: z.string().trim().min(1).max(80).optional(),
      education: z.string().trim().min(1).max(120).optional(),
      diet: z.enum(DIET_OPTIONS).optional(),
    })
    .optional(),
});

export const profileRouter: Router = Router();

profileRouter.use(authenticateJWT);

profileRouter.get('/', getMyProfileHandler);
profileRouter.patch('/', validate({ body: updateProfileSchema }), updateMyProfileHandler);
profileRouter.get('/completion', getMyProfileCompletionHandler);
