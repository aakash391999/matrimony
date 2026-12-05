export type AuthTab = 'discover' | 'search' | 'matches' | 'chats' | 'profile';

export type UserRole = 'member' | 'moderator' | 'concierge' | 'admin' | 'superadmin';
export type AccountStatus = 'active' | 'pending_verification' | 'suspended' | 'banned';
export type VerificationStatus = 'unverified' | 'pending' | 'verified' | 'rejected';
export type PhotoModerationStatus = 'pending' | 'approved' | 'rejected';

export type AdminTab =
  | 'members'
  | 'analytics'
  | 'photos'
  | 'master_data'
  | 'concierge'
  | 'audit_logs';

export type MasterDataType =
  | 'religion'
  | 'community'
  | 'city'
  | 'country'
  | 'mother_tongue'
  | 'education'
  | 'profession'
  | 'lifestyle_tag'
  | 'diet'
  | 'marital_status';

export interface MasterDataItem {
  id: string;
  type: MasterDataType;
  value: string;
  isActive: boolean;
  sortOrder: number;
  isDeleted: boolean;
  createdAtMs: number;
  updatedAtMs: number;
  updatedBy?: string;
}

export type MasterDataMap = Record<MasterDataType, string[]>;

export type AdminAuditAction =
  | 'verify_member'
  | 'update_status'
  | 'update_tier'
  | 'assign_role'
  | 'approve_photo'
  | 'reject_photo'
  | 'add_master_data'
  | 'update_master_data'
  | 'delete_master_data'
  | 'concierge_introduce';

export interface AdminAuditLogRecord {
  id: string;
  adminId: string;
  adminEmail: string;
  action: AdminAuditAction | string;
  targetUid: string;
  metadata: Record<string, unknown>;
  createdAtMs: number;
}

export interface AdminAnalyticsSnapshot {
  totalMembers: number;
  activeMembers: number;
  pendingVerification: number;
  verifiedMembers: number;
  suspendedOrBanned: number;
  pendingPhotoModeration: number;
  rejectedPhotos: number;
  tierDistribution: Record<MembershipTierId, number>;
  totalInterests: number;
  mutualInterests: number;
  mutualMatchRatePct: number;
  conciergeIntroductions: number;
  totalConversations: number;
  activeConversations24h: number;
}

export interface ConciergeIntroductionRecord {
  id: string;
  userAId: string;
  userBId: string;
  conversationId: string;
  note: string;
  adminId: string;
  adminEmail: string;
  createdAtMs: number;
}

export type SubView =
  | { kind: 'none' }
  | { kind: 'profile-detail'; profileId: string }
  | { kind: 'membership' }
  | { kind: 'ai-assistant' }
  | { kind: 'family-connect' }
  | { kind: 'admin' };

export type AppScreen = 'landing' | 'onboarding' | 'app';

export type DiscoverCategory = 'daily' | 'new' | 'featured' | 'active';
export type MatchTab = 'recommended' | 'received' | 'sent' | 'mutual' | 'shortlisted';
export type ProfileViewMode = 'card' | 'list';

export type InterestStatus = 'none' | 'sent' | 'received' | 'mutual' | 'declined';

export type CurrencyCode = 'USD' | 'EUR' | 'GBP' | 'INR';
export type BillingCycle = 'monthly' | 'quarterly' | 'annual';
export type MembershipTierId = 'essential' | 'premium' | 'elite';

export interface GalleryItem {
  id: string;
  src?: string;
  caption: string;
  location: string;
  isPrivatePlaceholder?: boolean;
}

export interface CompatibilityDimension {
  label: string;
  score: number;
  note: string;
}

export interface SearchCompatibilityFactor {
  score: number;
  weight: number;
  detail: string;
}

export interface SearchCompatibilityResult {
  percentage: number;
  tier: 'Exceptional' | 'Strong' | 'Balanced' | 'Emerging';
  factors: {
    age: SearchCompatibilityFactor;
    location: SearchCompatibilityFactor;
    interests: SearchCompatibilityFactor & { shared: string[] };
  };
}

export interface Profile {
  id: string;
  name: string;
  age: number;
  heightCm: number;
  city: string;
  country: string;
  profession: string;
  company: string;
  education: string;
  institution: string;
  maritalStatus: 'Never Married' | 'Divorced' | 'Widowed';
  motherTongue: string;
  languages: string[];
  religionOrHeritage: string;
  diet: 'Vegetarian' | 'Pescatarian' | 'Omnivore' | 'Plant-Forward';
  smoking: 'Non-smoker' | 'Occasional';
  drinking: 'Non-drinker' | 'Social' | 'Wine Enthusiast';
  verified: boolean;
  verificationLevel: 'Identity & Career Verified' | 'Identity Verified' | 'Concierge Vetted';
  recentlyActive: boolean;
  lastActiveLabel: string;
  isNew: boolean;
  isFeatured: boolean;
  compatibilityScore: number;
  shortBio: string;
  aboutFull: string;
  managedBy: 'Myself' | 'Parent' | 'Sibling' | 'Guardian';
  familyDetails: {
    structure: string;
    fatherOccupation: string;
    motherOccupation: string;
    siblings: string;
    familyValues: string;
    familyOrigin: string;
  };
  lifestyleInterests: string[];
  futureGoals: string;
  partnerPreferences: {
    ageRange: string;
    locationPreference: string;
    educationPreference: string;
    values: string;
  };
  whyMatches: string[];
  sharedInterests: string[];
  compatibilityBreakdown: CompatibilityDimension[];
  conversationSuggestions: string[];
  gallery: GalleryItem[];
  monogram: string;
  privateGallery?: boolean;
  photoModerationStatus?: PhotoModerationStatus;
}

export interface SearchFiltersState {
  ageMin: number;
  ageMax: number;
  heightMinCm: number;
  heightMaxCm: number;
  country: string;
  city: string;
  education: string;
  profession: string;
  maritalStatus: string;
  motherTongue: string;
  lifestyle: string;
  religion?: string;
  verifiedOnly: boolean;
  recentlyActiveOnly: boolean;
}

export interface QuickHeroSearchCriteria {
  lookingFor: 'Bride' | 'Groom';
  ageMin: number;
  ageMax: number;
  religion: string;
  community: string;
  city: string;
  motherTongue: string;
}

export interface ChatMessage {
  id: string;
  senderId: 'me' | string;
  text: string;
  timestamp: string;
  type: 'text' | 'voice' | 'attachment' | 'intro';
  attachmentName?: string;
  voiceDuration?: string;
  createdAtMs?: number;
}

export interface ChatConversation {
  id: string;
  profileId: string;
  unreadCount: number;
  isOnline: boolean;
  messages: ChatMessage[];
  updatedAtMs?: number;
  introducedBy?: string;
  conciergeNote?: string;
}

export interface InterestRecord {
  id: string;
  senderId: string;
  receiverId: string;
  partnerId: string;
  status: InterestStatus;
  rawStatus: 'sent' | 'mutual' | 'declined' | 'withdrawn';
  updatedAtMs: number;
  introducedBy?: string;
  conciergeNote?: string;
}

export interface UserProfile {
  name: string;
  lookingFor?: 'Bride' | 'Groom';
  age: number;
  heightCm: number;
  city: string;
  country: string;
  religion?: string;
  community?: string;
  headline: string;
  about: string;
  education: string;
  institution: string;
  profession: string;
  company: string;
  familySummary: string;
  lifestyle: string[];
  diet: string;
  motherTongue: string;
  maritalStatus: string;
  partnerPreferencesSummary: string;
  managedBy: 'Myself' | 'Parent' | 'Sibling' | 'Guardian';
  email: string;
  phone: string;
  membershipTier: MembershipTierId;
  photoUrl?: string;
  coverUrl?: string;
  verifications: string[];
  privacy: {
    profileVisibility: 'Verified Members Only' | 'Mutual Matches Only' | 'All Members';
    photoProtection: boolean;
    hideLastActive: boolean;
    allowFamilySuggestions: boolean;
  };
  blockedProfileIds: string[];
  role?: UserRole;
  accountStatus?: AccountStatus;
  isVerified?: boolean;
  verificationStatus?: VerificationStatus;
  verificationNote?: string;
  validUntil?: string | null;
  photoModerationStatus?: PhotoModerationStatus;
  photoModerationNote?: string;
}

export interface AdminMemberRecord {
  uid: string;
  name: string;
  email: string;
  phone: string;
  lookingFor: 'Bride' | 'Groom';
  age: number;
  heightCm: number;
  city: string;
  country: string;
  religion: string;
  community: string;
  motherTongue: string;
  maritalStatus: string;
  headline: string;
  about: string;
  education: string;
  institution: string;
  profession: string;
  company: string;
  familySummary: string;
  lifestyle: string[];
  diet: string;
  partnerPreferencesSummary: string;
  managedBy: 'Myself' | 'Parent' | 'Sibling' | 'Guardian';
  membershipTier: MembershipTierId;
  photoUrl: string;
  verifications: string[];
  privacy: UserProfile['privacy'];
  blockedProfileIds: string[];
  shortlistIds: string[];
  role: UserRole;
  accountStatus: AccountStatus;
  isVerified: boolean;
  verificationStatus: VerificationStatus;
  verificationNote: string;
  validUntil: string | null;
  photoModerationStatus?: PhotoModerationStatus;
  photoModerationNote?: string;
  photoModeratedAtMs?: number;
  photoModeratedBy?: string;
  adminUpdatedBy?: string;
  createdAtMs: number;
  updatedAtMs: number;
  adminUpdatedAtMs?: number;
}

export interface OnboardingDraft {
  authMethod: 'email' | 'phone';
  contactValue: string;
  password: string;
  managedBy: 'Myself' | 'Parent' | 'Sibling' | 'Guardian' | '';
  fullName: string;
  lookingFor?: 'Bride' | 'Groom';
  age: string;
  heightCm: string;
  country: string;
  city: string;
  religion?: string;
  community?: string;
  maritalStatus: string;
  motherTongue: string;
  education: string;
  institution: string;
  profession: string;
  company: string;
  familyValues: string;
  familyOrigin: string;
  familyOverview: string;
  diet: string;
  drinking: string;
  interests: string[];
  partnerAgeRange: string;
  partnerLocation: string;
  partnerValues: string;
  photoPreviewUrl: string;
  bio: string;
}

export interface FamilyMember {
  id: string;
  name: string;
  relationship: 'Mother' | 'Father' | 'Sister' | 'Brother' | 'Guardian';
  contact: string;
  status: 'Active' | 'Invitation Sent';
  permissions: {
    viewShortlist: boolean;
    viewFullProfiles: boolean;
    suggestMatches: boolean;
    joinIntroductions: boolean;
  };
}

export interface FamilyIntroRequest {
  id: string;
  profileId: string;
  requestedBy: string;
  proposedDate: string;
  proposedTime: string;
  format: 'Private Video Tea' | 'Concierge Facilitated Call' | 'In-Person Family Dinner';
  status: 'Pending' | 'Confirmed' | 'Declined';
  sharedFields: string[];
  note: string;
}

export interface AppNotification {
  id: string;
  title: string;
  body: string;
  timestamp: string;
  read: boolean;
  targetTab: AuthTab;
  targetProfileId?: string;
  createdAtMs?: number;
  category?: 'interest' | 'message' | 'family' | 'concierge';
}

export interface ToastItem {
  id: string;
  message: string;
  tone?: 'default' | 'gold' | 'burgundy';
}
