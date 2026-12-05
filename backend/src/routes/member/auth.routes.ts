import { Router } from 'express';
import { z } from 'zod';
import { loginHandler, registerHandler } from '../../controllers/member/auth.controller.js';
import { validate } from '../../middlewares/validate.js';
import { LOOKING_FOR_OPTIONS } from '../../models/User.js';

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8).max(128),
  fullName: z.string().trim().min(1).max(120),
  gender: z.string().trim().min(1).max(50).optional(),
  lookingFor: z.enum(LOOKING_FOR_OPTIONS).optional(),
  dateOfBirth: z.coerce.date().optional(),
  motherTongue: z.string().trim().min(1).max(80).optional(),
  religion: z.string().trim().min(1).max(80).optional(),
  community: z.string().trim().min(1).max(80).optional(),
  city: z.string().trim().min(1).max(80).optional(),
  country: z.string().trim().min(1).max(80).optional(),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const authRouter: Router = Router();

authRouter.post('/register', validate({ body: registerSchema }), registerHandler);
authRouter.post('/login', validate({ body: loginSchema }), loginHandler);
