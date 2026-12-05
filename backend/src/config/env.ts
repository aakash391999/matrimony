import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  MONGODB_URI: z.string().min(1).default('mongodb://127.0.0.1:27017/vowelle'),
  JWT_SECRET: z.string().min(1).default('vowelle-dev-jwt-secret-change-in-production'),
  JWT_EXPIRES_IN: z.string().min(1).default('7d'),
  JWT_REFRESH_SECRET: z.string().min(1).default('vowelle-dev-refresh-secret-change-in-production'),
  JWT_REFRESH_EXPIRES_IN: z.string().min(1).default('30d'),
  CORS_ORIGIN: z.string().default('http://localhost:5173'),
  CLOUDINARY_CLOUD_NAME: z.string().optional(),
  CLOUDINARY_API_KEY: z.string().optional(),
  CLOUDINARY_API_SECRET: z.string().optional(),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors);
  throw new Error('Invalid environment configuration');
}

export const env = parsed.data;
export type Env = typeof env;
