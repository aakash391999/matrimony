import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../../config/env.js';
import { AppError } from '../../middlewares/errorHandler.js';
import { LookingFor, User } from '../../models/User.js';
import { JwtTokenPayload } from '../../types/index.js';
import { SafeUserProfile, toSafeUser } from './helpers.js';

export interface RegisterMemberInput {
  email: string;
  password: string;
  fullName: string;
  gender?: string;
  lookingFor?: LookingFor;
  dateOfBirth?: Date;
  motherTongue?: string;
  religion?: string;
  community?: string;
  city?: string;
  country?: string;
}

export interface LoginMemberInput {
  email: string;
  password: string;
}

export interface AuthResponse {
  token: string;
  user: SafeUserProfile;
}

function signAccessToken(payload: JwtTokenPayload): string {
  const expiresIn = env.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'];
  return jwt.sign(payload, env.JWT_SECRET, { expiresIn });
}

export async function registerMember(input: RegisterMemberInput): Promise<AuthResponse> {
  const normalizedEmail = input.email.toLowerCase().trim();

  const existing = await User.findOne({ 'auth.email': normalizedEmail })
    .select('_id')
    .lean();

  if (existing) {
    throw new AppError(409, 'EMAIL_EXISTS', 'An account with this email already exists');
  }

  const passwordHash = await bcrypt.hash(input.password, 12);

  const user = await User.create({
    auth: {
      email: normalizedEmail,
      passwordHash,
      role: 'member',
      accountStatus: 'pending_verification',
      lastActiveAt: new Date(),
    },
    personal: {
      fullName: input.fullName.trim(),
      ...(input.gender !== undefined ? { gender: input.gender } : {}),
      ...(input.lookingFor !== undefined ? { lookingFor: input.lookingFor } : {}),
      ...(input.dateOfBirth !== undefined ? { dateOfBirth: input.dateOfBirth } : {}),
      ...(input.motherTongue !== undefined ? { motherTongue: input.motherTongue } : {}),
      ...(input.religion !== undefined ? { religion: input.religion } : {}),
      ...(input.community !== undefined ? { community: input.community } : {}),
    },
    location: {
      ...(input.city !== undefined ? { city: input.city } : {}),
      ...(input.country !== undefined ? { country: input.country } : {}),
    },
  });

  const token = signAccessToken({
    userId: user._id.toString(),
    role: user.auth.role,
    email: user.auth.email,
  });

  return {
    token,
    user: toSafeUser(user),
  };
}

export async function loginMember(input: LoginMemberInput): Promise<AuthResponse> {
  const normalizedEmail = input.email.toLowerCase().trim();

  const user = await User.findOne({ 'auth.email': normalizedEmail });
  if (!user) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
  }

  const isPasswordValid = await bcrypt.compare(input.password, user.auth.passwordHash);
  if (!isPasswordValid) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
  }

  const { accountStatus } = user.auth;
  if (accountStatus === 'banned' || accountStatus === 'suspended') {
    throw new AppError(
      403,
      accountStatus === 'banned' ? 'ACCOUNT_BANNED' : 'ACCOUNT_SUSPENDED',
      `Account is ${accountStatus}`
    );
  }

  user.auth.lastActiveAt = new Date();
  await user.save();

  const token = signAccessToken({
    userId: user._id.toString(),
    role: user.auth.role,
    email: user.auth.email,
  });

  return {
    token,
    user: toSafeUser(user),
  };
}
