import mongoose, { Document, Model, Schema, Types } from 'mongoose';
import {
  ACCOUNT_STATUSES,
  AccountStatus,
  USER_ROLES,
  UserRole,
  VERIFICATION_STATES,
  VerificationState,
} from '../types/index.js';

export const LOOKING_FOR_OPTIONS = ['Bride', 'Groom'] as const;
export type LookingFor = (typeof LOOKING_FOR_OPTIONS)[number];

export const FAMILY_VALUES_OPTIONS = ['Traditional', 'Moderate', 'Liberal'] as const;
export type FamilyValues = (typeof FAMILY_VALUES_OPTIONS)[number];

export const DIET_OPTIONS = ['Vegetarian', 'Vegan', 'Plant-Forward', 'Non-Veg'] as const;
export type DietType = (typeof DIET_OPTIONS)[number];

export const MEMBERSHIP_TIERS = ['essential', 'premium', 'elite'] as const;
export type MembershipTier = (typeof MEMBERSHIP_TIERS)[number];

export const VERIFICATION_STATUSES = ['pending', 'verified', 'rejected'] as const;
export type VerificationStatus = (typeof VERIFICATION_STATUSES)[number];

export { VERIFICATION_STATES };
export type { VerificationState };

export interface IUserAuth {
  email: string;
  phone?: string;
  passwordHash: string;
  role: UserRole;
  accountStatus: AccountStatus;
  lastActiveAt: Date;
}

export interface IUserPersonal {
  fullName: string;
  gender?: string;
  lookingFor?: LookingFor;
  dateOfBirth?: Date;
  heightCm?: number;
  motherTongue?: string;
  religion?: string;
  community?: string;
}

export interface IGeoPoint {
  type: 'Point';
  coordinates: [number, number];
}

export interface IUserLocation {
  city?: string;
  state?: string;
  country?: string;
  coordinates?: IGeoPoint;
}

export interface IUserProfessional {
  educationDegree?: string;
  university?: string;
  profession?: string;
  employerOrIndustry?: string;
  incomeRange?: string;
}

export interface IUserFamily {
  familyStructure?: string;
  fatherOccupation?: string;
  motherOccupation?: string;
  siblingsCount?: number;
  familyValues?: FamilyValues;
  familyOrigin?: string;
}

export interface IUserLifestyle {
  diet?: DietType;
  drinking?: string;
  smoking?: string;
  personalInterests: string[];
}

export interface INumberRange {
  min?: number;
  max?: number;
}

export interface IPartnerPreferences {
  ageRange?: INumberRange;
  heightRange?: INumberRange;
  preferredCities: string[];
  preferredCountries: string[];
  religion?: string;
  education?: string;
  diet?: DietType;
}

export interface IVerificationRecord {
  docType: string;
  status: VerificationStatus;
  verifiedBy?: Types.ObjectId;
  verifiedAt?: Date;
  rejectionReason?: string;
}

export interface IMediaItem {
  url: string;
  publicId: string;
  blurredUrl?: string;
  isPrimary: boolean;
  isPrivate: boolean;
  isApproved: boolean;
  watermarkApplied: boolean;
}

export interface IUser extends Document {
  _id: Types.ObjectId;
  auth: IUserAuth;
  personal: IUserPersonal;
  location: IUserLocation;
  professional: IUserProfessional;
  family: IUserFamily;
  lifestyle: IUserLifestyle;
  partnerPreferences: IPartnerPreferences;
  verifications: IVerificationRecord[];
  isVerified: boolean;
  verificationStatus: VerificationState;
  verificationNote?: string;
  membershipTier: MembershipTier;
  validUntil?: Date;
  media: IMediaItem[];
  createdAt: Date;
  updatedAt: Date;
}

const verificationSchema = new Schema<IVerificationRecord>(
  {
    docType: { type: String, required: true, trim: true },
    status: {
      type: String,
      enum: VERIFICATION_STATUSES,
      default: 'pending',
    },
    verifiedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    verifiedAt: { type: Date },
    rejectionReason: { type: String, trim: true },
  },
  { _id: true }
);

const mediaSchema = new Schema<IMediaItem>(
  {
    url: { type: String, required: true, trim: true },
    publicId: { type: String, required: true, trim: true },
    blurredUrl: { type: String, trim: true },
    isPrimary: { type: Boolean, default: false },
    isPrivate: { type: Boolean, default: false },
    isApproved: { type: Boolean, default: false },
    watermarkApplied: { type: Boolean, default: false },
  },
  { _id: true }
);

const userSchema = new Schema<IUser>(
  {
    auth: {
      email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true,
      },
      phone: {
        type: String,
        trim: true,
      },
      passwordHash: {
        type: String,
        required: true,
      },
      role: {
        type: String,
        enum: USER_ROLES,
        default: 'member',
      },
      accountStatus: {
        type: String,
        enum: ACCOUNT_STATUSES,
        default: 'pending_verification',
      },
      lastActiveAt: {
        type: Date,
        default: Date.now,
      },
    },
    personal: {
      fullName: { type: String, required: true, trim: true },
      gender: { type: String, trim: true },
      lookingFor: { type: String, enum: LOOKING_FOR_OPTIONS },
      dateOfBirth: { type: Date },
      heightCm: { type: Number },
      motherTongue: { type: String, trim: true },
      religion: { type: String, trim: true },
      community: { type: String, trim: true },
    },
    location: {
      city: { type: String, trim: true },
      state: { type: String, trim: true },
      country: { type: String, trim: true },
      coordinates: {
        type: {
          type: String,
          enum: ['Point'],
          default: 'Point',
        },
        coordinates: {
          type: [Number],
          default: [0, 0],
        },
      },
    },
    professional: {
      educationDegree: { type: String, trim: true },
      university: { type: String, trim: true },
      profession: { type: String, trim: true },
      employerOrIndustry: { type: String, trim: true },
      incomeRange: { type: String, trim: true },
    },
    family: {
      familyStructure: { type: String, trim: true },
      fatherOccupation: { type: String, trim: true },
      motherOccupation: { type: String, trim: true },
      siblingsCount: { type: Number, min: 0 },
      familyValues: { type: String, enum: FAMILY_VALUES_OPTIONS },
      familyOrigin: { type: String, trim: true },
    },
    lifestyle: {
      diet: { type: String, enum: DIET_OPTIONS },
      drinking: { type: String, trim: true },
      smoking: { type: String, trim: true },
      personalInterests: { type: [String], default: [] },
    },
    partnerPreferences: {
      ageRange: {
        min: { type: Number },
        max: { type: Number },
      },
      heightRange: {
        min: { type: Number },
        max: { type: Number },
      },
      preferredCities: { type: [String], default: [] },
      preferredCountries: { type: [String], default: [] },
      religion: { type: String, trim: true },
      education: { type: String, trim: true },
      diet: { type: String, enum: DIET_OPTIONS },
    },
    verifications: {
      type: [verificationSchema],
      default: [],
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
    verificationStatus: {
      type: String,
      enum: VERIFICATION_STATES,
      default: 'unverified',
    },
    verificationNote: {
      type: String,
      trim: true,
      maxlength: 500,
    },
    membershipTier: {
      type: String,
      enum: MEMBERSHIP_TIERS,
      default: 'essential',
    },
    validUntil: {
      type: Date,
    },
    media: {
      type: [mediaSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

userSchema.pre('save', function (next) {
  const hasPendingDoc =
    Array.isArray(this.verifications) &&
    this.verifications.some((v) => v.status === 'pending');

  if (this.isModified('verificationStatus') && !this.isModified('isVerified')) {
    this.isVerified = this.verificationStatus === 'verified';
  } else if (
    this.isModified('isVerified') &&
    !this.isModified('verificationStatus')
  ) {
    if (this.isVerified === true) {
      this.verificationStatus = 'verified';
    } else {
      this.verificationStatus = hasPendingDoc
        ? 'pending'
        : this.verificationStatus === 'rejected'
          ? 'rejected'
          : 'unverified';
    }
  } else {
    if (this.isVerified === true) {
      this.verificationStatus = 'verified';
    } else if (this.verificationStatus === 'verified') {
      this.isVerified = true;
    } else if (
      (this.isNew || this.isModified('verifications')) &&
      this.verificationStatus !== 'rejected' &&
      hasPendingDoc
    ) {
      this.verificationStatus = 'pending';
    }
  }
  next();
});

userSchema.index({ 'location.coordinates': '2dsphere' });
userSchema.index({
  'personal.lookingFor': 1,
  'personal.religion': 1,
  'location.city': 1,
  'personal.dateOfBirth': 1,
});

export const User: Model<IUser> =
  mongoose.models.User ?? mongoose.model<IUser>('User', userSchema);
