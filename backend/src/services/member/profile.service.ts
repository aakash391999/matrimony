import { AppError } from '../../middlewares/errorHandler.js';
import {
  DietType,
  FamilyValues,
  IGeoPoint,
  INumberRange,
  IUser,
  LookingFor,
  User,
} from '../../models/User.js';
import { parseObjectId, SafeUserProfile, toSafeUser } from './helpers.js';

export interface UpdateProfileInput {
  personal?: {
    fullName?: string;
    gender?: string;
    lookingFor?: LookingFor;
    dateOfBirth?: Date;
    heightCm?: number;
    motherTongue?: string;
    religion?: string;
    community?: string;
  };
  location?: {
    city?: string;
    state?: string;
    country?: string;
    coordinates?: IGeoPoint;
  };
  professional?: {
    educationDegree?: string;
    university?: string;
    profession?: string;
    employerOrIndustry?: string;
    incomeRange?: string;
  };
  family?: {
    familyStructure?: string;
    fatherOccupation?: string;
    motherOccupation?: string;
    siblingsCount?: number;
    familyValues?: FamilyValues;
    familyOrigin?: string;
  };
  lifestyle?: {
    diet?: DietType;
    drinking?: string;
    smoking?: string;
    personalInterests?: string[];
  };
  partnerPreferences?: {
    ageRange?: INumberRange;
    heightRange?: INumberRange;
    preferredCities?: string[];
    preferredCountries?: string[];
    religion?: string;
    education?: string;
    diet?: DietType;
  };
}

export interface SectionCompletion {
  score: number;
  maxScore: number;
  filledFields: number;
  totalFields: number;
}

export interface ProfileCompletionResult {
  percentage: number;
  completedSections: string[];
  missingSections: string[];
  breakdown: {
    personal: SectionCompletion;
    location: SectionCompletion;
    professional: SectionCompletion;
    family: SectionCompletion;
    lifestyle: SectionCompletion;
    partnerPreferences: SectionCompletion;
    media: SectionCompletion;
  };
}

function isFilled(value: unknown): boolean {
  if (value === undefined || value === null) {
    return false;
  }
  if (typeof value === 'string') {
    return value.trim().length > 0;
  }
  if (Array.isArray(value)) {
    return value.length > 0;
  }
  if (value instanceof Date) {
    return !Number.isNaN(value.getTime());
  }
  if (typeof value === 'number') {
    return !Number.isNaN(value);
  }
  if (typeof value === 'object') {
    return Object.values(value as Record<string, unknown>).some((v) => isFilled(v));
  }
  return Boolean(value);
}

function scoreSection(values: readonly unknown[], maxScore: number): SectionCompletion {
  const totalFields = values.length;
  const filledFields = values.filter(isFilled).length;
  const score = totalFields > 0 ? Math.round((filledFields / totalFields) * maxScore) : 0;
  return { score, maxScore, filledFields, totalFields };
}

export function calculateProfileCompletion(user: IUser): ProfileCompletionResult {
  const personal = scoreSection(
    [
      user.personal?.fullName,
      user.personal?.gender,
      user.personal?.lookingFor,
      user.personal?.dateOfBirth,
      user.personal?.heightCm,
      user.personal?.motherTongue,
      user.personal?.religion,
      user.personal?.community,
    ],
    20
  );

  const location = scoreSection(
    [user.location?.city, user.location?.state, user.location?.country],
    10
  );

  const professional = scoreSection(
    [
      user.professional?.educationDegree,
      user.professional?.university,
      user.professional?.profession,
      user.professional?.employerOrIndustry,
      user.professional?.incomeRange,
    ],
    15
  );

  const family = scoreSection(
    [
      user.family?.familyStructure,
      user.family?.fatherOccupation,
      user.family?.motherOccupation,
      user.family?.siblingsCount,
      user.family?.familyValues,
      user.family?.familyOrigin,
    ],
    15
  );

  const lifestyle = scoreSection(
    [
      user.lifestyle?.diet,
      user.lifestyle?.drinking,
      user.lifestyle?.smoking,
      user.lifestyle?.personalInterests,
    ],
    15
  );

  const partnerPreferences = scoreSection(
    [
      user.partnerPreferences?.ageRange,
      user.partnerPreferences?.heightRange,
      user.partnerPreferences?.preferredCities,
      user.partnerPreferences?.preferredCountries,
      user.partnerPreferences?.religion,
      user.partnerPreferences?.education,
      user.partnerPreferences?.diet,
    ],
    15
  );

  const hasMedia = (user.media?.length ?? 0) > 0;
  const media: SectionCompletion = {
    score: hasMedia ? 10 : 0,
    maxScore: 10,
    filledFields: hasMedia ? 1 : 0,
    totalFields: 1,
  };

  const breakdown = {
    personal,
    location,
    professional,
    family,
    lifestyle,
    partnerPreferences,
    media,
  };

  const completedSections: string[] = [];
  const missingSections: string[] = [];

  for (const [section, detail] of Object.entries(breakdown)) {
    if (detail.filledFields === detail.totalFields) {
      completedSections.push(section);
    } else {
      missingSections.push(section);
    }
  }

  const totalScore = Object.values(breakdown).reduce((sum, item) => sum + item.score, 0);
  const percentage = Math.min(100, Math.max(0, totalScore));

  return {
    percentage,
    completedSections,
    missingSections,
    breakdown,
  };
}

function appendSectionUpdates(
  setPayload: Record<string, unknown>,
  prefix: string,
  section?: Record<string, unknown>
): void {
  if (!section) {
    return;
  }
  for (const [key, value] of Object.entries(section)) {
    if (value !== undefined) {
      setPayload[`${prefix}.${key}`] = value;
    }
  }
}

export async function getOwnProfile(userId: string): Promise<SafeUserProfile> {
  const objectId = parseObjectId(userId, 'userId');
  const user = await User.findById(objectId);

  if (!user) {
    throw new AppError(404, 'USER_NOT_FOUND', 'User profile not found');
  }

  return toSafeUser(user);
}

export async function updateOwnProfile(
  userId: string,
  updates: UpdateProfileInput
): Promise<SafeUserProfile> {
  const objectId = parseObjectId(userId, 'userId');
  const setPayload: Record<string, unknown> = {
    'auth.lastActiveAt': new Date(),
  };

  appendSectionUpdates(setPayload, 'personal', updates.personal);
  appendSectionUpdates(setPayload, 'location', updates.location);
  appendSectionUpdates(setPayload, 'professional', updates.professional);
  appendSectionUpdates(setPayload, 'family', updates.family);
  appendSectionUpdates(setPayload, 'lifestyle', updates.lifestyle);
  appendSectionUpdates(setPayload, 'partnerPreferences', updates.partnerPreferences);

  const updated = await User.findByIdAndUpdate(
    objectId,
    { $set: setPayload },
    { new: true, runValidators: true }
  );

  if (!updated) {
    throw new AppError(404, 'USER_NOT_FOUND', 'User profile not found');
  }

  return toSafeUser(updated);
}

export async function getProfileCompletion(userId: string): Promise<ProfileCompletionResult> {
  const objectId = parseObjectId(userId, 'userId');
  const user = await User.findById(objectId);

  if (!user) {
    throw new AppError(404, 'USER_NOT_FOUND', 'User profile not found');
  }

  return calculateProfileCompletion(user);
}
