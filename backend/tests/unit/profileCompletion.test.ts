import { Types } from 'mongoose';
import { describe, expect, it } from 'vitest';
import type { IUser } from '../../src/models/User.js';
import { calculateProfileCompletion } from '../../src/services/member/profile.service.js';

function makeBaseUser(overrides: Partial<IUser> = {}): IUser {
  const base = {
    _id: new Types.ObjectId(),
    auth: {
      email: 'asha@example.com',
      passwordHash: 'hashed',
      role: 'member' as const,
      accountStatus: 'active' as const,
      lastActiveAt: new Date(),
    },
    personal: {
      fullName: 'Asha Sharma',
    },
    location: {},
    professional: {},
    family: {},
    lifestyle: {
      personalInterests: [],
    },
    partnerPreferences: {
      preferredCities: [],
      preferredCountries: [],
    },
    verifications: [],
    isVerified: false,
    membershipTier: 'essential' as const,
    media: [],
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  return { ...base, ...overrides } as IUser;
}

describe('calculateProfileCompletion', () => {
  it('scores a minimal profile with only fullName', () => {
    const user = makeBaseUser();
    const result = calculateProfileCompletion(user);

    expect(result.breakdown.personal).toEqual({
      score: 3, // Math.round((1 / 8) * 20)
      maxScore: 20,
      filledFields: 1,
      totalFields: 8,
    });
    expect(result.breakdown.location.score).toBe(0);
    expect(result.breakdown.media.score).toBe(0);
    expect(result.percentage).toBe(3);
    expect(result.completedSections).toEqual([]);
    expect(result.missingSections).toHaveLength(7);
  });

  it('scores partial sections and marks completed sections accurately', () => {
    const user = makeBaseUser({
      location: {
        city: 'Jaipur',
        state: 'Rajasthan',
        country: 'India',
      },
      media: [
        {
          url: 'https://example.com/photo.jpg',
          publicId: 'photo_1',
          isPrimary: true,
          isPrivate: false,
          isApproved: true,
          watermarkApplied: true,
        },
      ],
    });

    const result = calculateProfileCompletion(user);

    expect(result.breakdown.location.score).toBe(10);
    expect(result.breakdown.media.score).toBe(10);
    expect(result.percentage).toBe(23); // 3 + 10 + 10
    expect(result.completedSections).toEqual(['location', 'media']);
    expect(result.missingSections).not.toContain('location');
    expect(result.missingSections).not.toContain('media');
  });

  it('returns 100% when all sections and fields are filled', () => {
    const user = makeBaseUser({
      personal: {
        fullName: 'Asha Sharma',
        gender: 'Female',
        lookingFor: 'Groom',
        dateOfBirth: new Date('1996-05-12'),
        heightCm: 165,
        motherTongue: 'Hindi',
        religion: 'Hindu',
        community: 'Brahmin',
      },
      location: {
        city: 'Udaipur',
        state: 'Rajasthan',
        country: 'India',
      },
      professional: {
        educationDegree: 'MBA',
        university: 'IIM Udaipur',
        profession: 'Product Manager',
        employerOrIndustry: 'Tech',
        incomeRange: '25-35 LPA',
      },
      family: {
        familyStructure: 'Nuclear',
        fatherOccupation: 'Doctor',
        motherOccupation: 'Professor',
        siblingsCount: 1,
        familyValues: 'Moderate',
        familyOrigin: 'Jaipur',
      },
      lifestyle: {
        diet: 'Vegetarian',
        drinking: 'Never',
        smoking: 'Never',
        personalInterests: ['Classical Music', 'Travel'],
      },
      partnerPreferences: {
        ageRange: { min: 26, max: 32 },
        heightRange: { min: 170, max: 188 },
        preferredCities: ['Jaipur', 'Mumbai'],
        preferredCountries: ['India'],
        religion: 'Hindu',
        education: 'Masters',
        diet: 'Vegetarian',
      },
      media: [
        {
          url: 'https://example.com/photo.jpg',
          publicId: 'photo_1',
          isPrimary: true,
          isPrivate: false,
          isApproved: true,
          watermarkApplied: true,
        },
      ],
    });

    const result = calculateProfileCompletion(user);

    expect(result.percentage).toBe(100);
    expect(result.missingSections).toEqual([]);
    expect(result.completedSections).toHaveLength(7);
  });
});
