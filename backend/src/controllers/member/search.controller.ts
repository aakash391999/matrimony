import { NextFunction, Request, Response } from 'express';
import { AppError } from '../../middlewares/errorHandler.js';
import { DietType, LookingFor } from '../../models/User.js';
import {
  getProfileById,
  searchProfiles,
  SearchProfilesFilters,
} from '../../services/member/search.service.js';

function parseOptionalString(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : undefined;
}

function parseOptionalInt(value: unknown): number | undefined {
  if (typeof value !== 'string' || value.trim().length === 0) {
    return undefined;
  }
  const parsed = Number.parseInt(value, 10);
  return Number.isNaN(parsed) ? undefined : parsed;
}

export async function searchProfilesHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      next(new AppError(401, 'UNAUTHORIZED', 'Authentication required'));
      return;
    }

    const q = req.query;
    const filters: SearchProfilesFilters = {
      lookingFor: parseOptionalString(q.lookingFor) as LookingFor | undefined,
      ageMin: parseOptionalInt(q.ageMin),
      ageMax: parseOptionalInt(q.ageMax),
      religion: parseOptionalString(q.religion),
      community: parseOptionalString(q.community),
      city: parseOptionalString(q.city),
      country: parseOptionalString(q.country),
      motherTongue: parseOptionalString(q.motherTongue),
      education: parseOptionalString(q.education),
      profession: parseOptionalString(q.profession),
      diet: parseOptionalString(q.diet) as DietType | undefined,
      verifiedOnly: q.verifiedOnly === 'true',
      page: parseOptionalInt(q.page),
      limit: parseOptionalInt(q.limit),
    };

    const result = await searchProfiles(req.user.userId, filters);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}

export async function getProfileByIdHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      next(new AppError(401, 'UNAUTHORIZED', 'Authentication required'));
      return;
    }

    const userId = String(req.params.userId);
    const profile = await getProfileById(req.user.userId, userId);
    res.status(200).json({ profile });
  } catch (error) {
    next(error);
  }
}
