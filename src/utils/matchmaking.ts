import type {
  AppScreen,
  AuthTab,
  BillingCycle,
  CurrencyCode,
  MembershipTierId,
  OnboardingDraft,
  Profile,
  SearchCompatibilityResult,
  SearchFiltersState,
  SubView,
  UserProfile,
} from '../types/vowelle';

export const DEFAULT_SEARCH_FILTERS: SearchFiltersState = {
  ageMin: 21,
  ageMax: 42,
  heightMinCm: 152,
  heightMaxCm: 198,
  country: 'All',
  city: 'All',
  education: 'All',
  profession: 'All',
  maritalStatus: 'All',
  motherTongue: 'All',
  lifestyle: 'All',
  religion: 'All',
  verifiedOnly: false,
  recentlyActiveOnly: false,
};

export function formatHeightDisplay(cm: number): string {
  const totalInches = Math.round(cm / 2.54);
  const feet = Math.floor(totalInches / 12);
  const inches = totalInches % 12;
  return `${feet}'${inches}" (${cm} cm)`;
}

export function filterProfiles(
  profiles: Profile[],
  filters: SearchFiltersState,
  query: string,
  blockedIds: string[] = []
): Profile[] {
  const normalizedQuery = query.trim().toLowerCase();

  return profiles.filter((profile) => {
    if (blockedIds.includes(profile.id)) return false;

    if (profile.age < filters.ageMin || profile.age > filters.ageMax) return false;
    if (profile.heightCm < filters.heightMinCm || profile.heightCm > filters.heightMaxCm) {
      return false;
    }

    if (filters.country !== 'All' && profile.country !== filters.country) return false;
    if (filters.city !== 'All' && profile.city !== filters.city) return false;
    if (filters.education !== 'All' && !profile.education.toLowerCase().includes(filters.education.toLowerCase())) {
      return false;
    }
    if (filters.profession !== 'All' && !profile.profession.toLowerCase().includes(filters.profession.toLowerCase())) {
      return false;
    }
    if (filters.maritalStatus !== 'All' && profile.maritalStatus !== filters.maritalStatus) {
      return false;
    }
    if (filters.motherTongue !== 'All' && profile.motherTongue !== filters.motherTongue) {
      return false;
    }
    if (
      filters.religion &&
      filters.religion !== 'All' &&
      !profile.religionOrHeritage.toLowerCase().includes(filters.religion.toLowerCase())
    ) {
      return false;
    }
    if (filters.lifestyle !== 'All') {
      const lifestyleMatch =
        profile.diet === filters.lifestyle ||
        profile.drinking === filters.lifestyle ||
        profile.smoking === filters.lifestyle ||
        profile.lifestyleInterests.some((i) => i.toLowerCase() === filters.lifestyle.toLowerCase());
      if (!lifestyleMatch) return false;
    }
    if (filters.verifiedOnly && !profile.verified) return false;
    if (filters.recentlyActiveOnly && !profile.recentlyActive) return false;

    if (normalizedQuery.length > 0) {
      const haystack = [
        profile.name,
        profile.city,
        profile.country,
        profile.profession,
        profile.company,
        profile.education,
        profile.institution,
        profile.motherTongue,
        profile.religionOrHeritage,
        profile.diet,
        profile.shortBio,
        profile.aboutFull,
        ...profile.lifestyleInterests,
      ]
        .join(' ')
        .toLowerCase();

      if (!haystack.includes(normalizedQuery)) return false;
    }

    return true;
  });
}

export function countActiveFilters(filters: SearchFiltersState): number {
  let count = 0;
  if (filters.ageMin !== DEFAULT_SEARCH_FILTERS.ageMin || filters.ageMax !== DEFAULT_SEARCH_FILTERS.ageMax) {
    count += 1;
  }
  if (
    filters.heightMinCm !== DEFAULT_SEARCH_FILTERS.heightMinCm ||
    filters.heightMaxCm !== DEFAULT_SEARCH_FILTERS.heightMaxCm
  ) {
    count += 1;
  }
  if (filters.country !== 'All') count += 1;
  if (filters.city !== 'All') count += 1;
  if (filters.education !== 'All') count += 1;
  if (filters.profession !== 'All') count += 1;
  if (filters.maritalStatus !== 'All') count += 1;
  if (filters.motherTongue !== 'All') count += 1;
  if (filters.religion && filters.religion !== 'All') count += 1;
  if (filters.lifestyle !== 'All') count += 1;
  if (filters.verifiedOnly) count += 1;
  if (filters.recentlyActiveOnly) count += 1;
  return count;
}

const COUNTRY_REGION_MAP: Record<string, string> = {
  'united kingdom': 'Europe',
  switzerland: 'Europe',
  france: 'Europe',
  italy: 'Europe',
  germany: 'Europe',
  spain: 'Europe',
  netherlands: 'Europe',
  'united states': 'North America',
  canada: 'North America',
  india: 'Asia',
  singapore: 'Asia',
  'united arab emirates': 'Middle East',
};

const INTEREST_STOP_WORDS = new Set(['and', 'the', 'of', 'in', 'for', 'to', 'with', 'arts']);

function tokenizeInterest(label: string): string[] {
  return label
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((token) => token.length >= 3 && !INTEREST_STOP_WORDS.has(token));
}

function parseAgeBounds(ageRange: string): [number, number] | null {
  const nums = ageRange.match(/\d{2}/g);
  if (!nums || nums.length < 2) return null;
  const min = Number(nums[0]);
  const max = Number(nums[1]);
  if (Number.isNaN(min) || Number.isNaN(max)) return null;
  return [Math.min(min, max), Math.max(min, max)];
}

/**
 * Deterministic mock compatibility algorithm combining age proximity (30%),
 * geographic location alignment (35%), and shared lifestyle interests (35%).
 */
export function calculateSearchCompatibility(
  profile: Profile,
  user: Pick<UserProfile, 'age' | 'city' | 'country' | 'lifestyle' | 'diet'>,
  filters?: Partial<SearchFiltersState>
): SearchCompatibilityResult {
  // 1. Age Compatibility (30% weight)
  const ageDiff = Math.abs(profile.age - user.age);
  let ageScore: number;
  if (ageDiff <= 2) {
    ageScore = 98;
  } else if (ageDiff <= 4) {
    ageScore = 92;
  } else if (ageDiff <= 6) {
    ageScore = 84;
  } else if (ageDiff <= 9) {
    ageScore = 74;
  } else if (ageDiff <= 12) {
    ageScore = 62;
  } else {
    ageScore = Math.max(45, 62 - (ageDiff - 12) * 2);
  }

  const profileRange = parseAgeBounds(profile.partnerPreferences?.ageRange ?? '');
  const mutualAgeFit =
    profileRange !== null && user.age >= profileRange[0] && user.age <= profileRange[1];
  const filterAgeFit =
    filters?.ageMin !== undefined &&
    filters?.ageMax !== undefined &&
    profile.age >= filters.ageMin &&
    profile.age <= filters.ageMax;

  if (mutualAgeFit) {
    ageScore = Math.min(100, ageScore + 3);
  }
  if (filterAgeFit && (filters?.ageMin !== DEFAULT_SEARCH_FILTERS.ageMin || filters?.ageMax !== DEFAULT_SEARCH_FILTERS.ageMax)) {
    ageScore = Math.min(100, ageScore + 2);
  }

  const ageDetail =
    ageDiff === 0
      ? 'Same age'
      : ageDiff === 1
      ? '1 yr apart'
      : `${ageDiff} yrs apart`;

  // 2. Location Compatibility (35% weight)
  const userCity = user.city.trim().toLowerCase();
  const userCountry = user.country.trim().toLowerCase();
  const profileCity = profile.city.trim().toLowerCase();
  const profileCountry = profile.country.trim().toLowerCase();
  const filterCity = filters?.city && filters.city !== 'All' ? filters.city.trim().toLowerCase() : '';
  const filterCountry =
    filters?.country && filters.country !== 'All' ? filters.country.trim().toLowerCase() : '';

  const userRegion = COUNTRY_REGION_MAP[userCountry] ?? '';
  const profileRegion = COUNTRY_REGION_MAP[profileCountry] ?? '';
  const locationPrefLower = (profile.partnerPreferences?.locationPreference ?? '').toLowerCase();
  const openToUserLocation =
    (userCity.length > 0 && locationPrefLower.includes(userCity)) ||
    (userCountry.length > 0 && locationPrefLower.includes(userCountry)) ||
    (userRegion.length > 0 && locationPrefLower.includes(userRegion.toLowerCase()));

  let locationScore: number;
  let locationDetail: string;

  if ((userCity && profileCity === userCity) || (filterCity && profileCity === filterCity)) {
    locationScore = 98;
    locationDetail = `Same city · ${profile.city}`;
  } else if (
    (userCountry && profileCountry === userCountry) ||
    (filterCountry && profileCountry === filterCountry)
  ) {
    locationScore = 88;
    locationDetail = `Same country · ${profile.country}`;
  } else if (userRegion && profileRegion && userRegion === profileRegion) {
    locationScore = openToUserLocation ? 83 : 78;
    locationDetail = `Same region · ${profileRegion}`;
  } else if (openToUserLocation) {
    locationScore = 76;
    locationDetail = `Open to ${user.city || user.country}`;
  } else {
    locationScore = 62;
    locationDetail = `Global · ${profile.city}`;
  }

  // 3. Interest Commonalities (35% weight)
  const userInterestList = [...(user.lifestyle ?? [])];
  if (filters?.lifestyle && filters.lifestyle !== 'All' && !userInterestList.includes(filters.lifestyle)) {
    userInterestList.push(filters.lifestyle);
  }

  const userNormalized = userInterestList.map((item) => ({
    raw: item,
    lower: item.trim().toLowerCase(),
    tokens: tokenizeInterest(item),
  }));

  const exactMatches: string[] = [];
  const relatedMatches: string[] = [];

  for (const candidate of profile.lifestyleInterests) {
    const candidateLower = candidate.trim().toLowerCase();
    const candidateTokens = tokenizeInterest(candidate);

    const hasExact = userNormalized.some((u) => u.lower === candidateLower);
    if (hasExact) {
      exactMatches.push(candidate);
      continue;
    }

    const hasRelated = userNormalized.some((u) =>
      u.tokens.some((tok) => candidateTokens.includes(tok))
    );
    if (hasRelated) {
      relatedMatches.push(candidate);
    }
  }

  const shared = [...exactMatches, ...relatedMatches];
  const effectiveMatchCount = exactMatches.length + relatedMatches.length * 0.7;

  let interestScore: number;
  if (effectiveMatchCount >= 3.5) {
    interestScore = 99;
  } else if (effectiveMatchCount >= 2.5) {
    interestScore = 94;
  } else if (effectiveMatchCount >= 1.5) {
    interestScore = 86;
  } else if (effectiveMatchCount >= 0.7) {
    interestScore = 76;
  } else {
    interestScore = 58;
  }

  // Minor lifestyle alignment bonus when diet matches
  if (user.diet && profile.diet && user.diet.toLowerCase() === profile.diet.toLowerCase()) {
    interestScore = Math.min(100, interestScore + 3);
  }

  const interestDetail =
    shared.length === 0
      ? 'Complementary pursuits'
      : shared.length === 1
      ? `1 shared · ${shared[0]}`
      : `${shared.length} shared interests`;

  // Weighted composite percentage
  const weighted = Math.round(ageScore * 0.3 + locationScore * 0.35 + interestScore * 0.35);
  const percentage = Math.max(45, Math.min(99, weighted));

  const tier: SearchCompatibilityResult['tier'] =
    percentage >= 90
      ? 'Exceptional'
      : percentage >= 80
      ? 'Strong'
      : percentage >= 68
      ? 'Balanced'
      : 'Emerging';

  return {
    percentage,
    tier,
    factors: {
      age: { score: ageScore, weight: 30, detail: ageDetail },
      location: { score: locationScore, weight: 35, detail: locationDetail },
      interests: { score: interestScore, weight: 35, shared, detail: interestDetail },
    },
  };
}

export function calculateProfileCompletion(user: UserProfile): {
  percentage: number;
  missingItems: string[];
} {
  const checks: Array<{ ok: boolean; label: string }> = [
    { ok: user.name.trim().length > 1 && user.age >= 18, label: 'Basic personal information' },
    { ok: user.about.trim().length >= 40, label: 'Detailed biography (40+ characters)' },
    { ok: user.education.trim().length > 0 && user.institution.trim().length > 0, label: 'Education credentials' },
    { ok: user.profession.trim().length > 0 && user.company.trim().length > 0, label: 'Career profile' },
    { ok: user.familySummary.trim().length >= 20, label: 'Family background' },
    { ok: user.lifestyle.length >= 3, label: 'At least 3 lifestyle interests' },
    { ok: user.partnerPreferencesSummary.trim().length >= 20, label: 'Partner preferences' },
    { ok: Boolean(user.photoUrl), label: 'Primary portrait photograph' },
    { ok: user.verifications.length >= 2, label: 'Identity & profession verification' },
  ];

  const completed = checks.filter((c) => c.ok).length;
  const percentage = Math.round((completed / checks.length) * 100);
  const missingItems = checks.filter((c) => !c.ok).map((c) => c.label);

  return { percentage, missingItems };
}

export interface StepValidationResult {
  valid: boolean;
  errors: Record<string, string>;
}

export function validateOnboardingStep(step: number, draft: OnboardingDraft): StepValidationResult {
  const errors: Record<string, string> = {};

  switch (step) {
    case 1:
      return { valid: true, errors };

    case 2: {
      const value = draft.contactValue.trim();
      if (draft.authMethod === 'email') {
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
          errors.contactValue = 'Please enter a valid email address.';
        }
      } else {
        if (!/^[+\d][\d\s-]{7,16}$/.test(value)) {
          errors.contactValue = 'Please enter a valid international phone number.';
        }
      }
      if (draft.password.length < 8) {
        errors.password = 'Passphrase must be at least 8 characters.';
      }
      break;
    }

    case 3: {
      if (!draft.managedBy) {
        errors.managedBy = 'Please select who will manage this profile.';
      }
      break;
    }

    case 4: {
      if (draft.fullName.trim().length < 2) {
        errors.fullName = 'Please enter your full name.';
      }
      const ageNum = Number(draft.age);
      if (!draft.age || Number.isNaN(ageNum) || ageNum < 21 || ageNum > 80) {
        errors.age = 'Age must be between 21 and 80.';
      }
      const heightNum = Number(draft.heightCm);
      if (!draft.heightCm || Number.isNaN(heightNum) || heightNum < 130 || heightNum > 220) {
        errors.heightCm = 'Height must be between 130 and 220 cm.';
      }
      if (!draft.country.trim()) {
        errors.country = 'Please select or enter your country of residence.';
      }
      if (!draft.city.trim()) {
        errors.city = 'Please enter your city.';
      }
      break;
    }

    case 5: {
      if (!draft.education.trim()) {
        errors.education = 'Please specify your highest qualification.';
      }
      if (!draft.profession.trim()) {
        errors.profession = 'Please specify your profession or title.';
      }
      break;
    }

    case 6: {
      if (!draft.familyValues.trim()) {
        errors.familyValues = 'Please select your family outlook.';
      }
      if (draft.familyOrigin.trim().length < 2) {
        errors.familyOrigin = 'Please enter your family city or heritage.';
      }
      break;
    }

    case 7: {
      if (!draft.diet.trim()) {
        errors.diet = 'Please choose a dietary preference.';
      }
      if (draft.interests.length < 2) {
        errors.interests = 'Please select at least two personal interests.';
      }
      break;
    }

    case 8: {
      if (!draft.partnerAgeRange.trim()) {
        errors.partnerAgeRange = 'Please indicate your preferred partner age range.';
      }
      if (draft.partnerValues.trim().length < 10) {
        errors.partnerValues = 'Share at least a brief sentence on what matters most to you.';
      }
      break;
    }

    case 9: {
      if (draft.bio.trim().length < 20) {
        errors.bio = 'Please write a short introduction (at least 20 characters).';
      }
      break;
    }

    case 10:
      return { valid: true, errors };

    default:
      break;
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

const CURRENCY_RATES: Record<CurrencyCode, { symbol: string; multiplier: number }> = {
  USD: { symbol: '$', multiplier: 1 },
  EUR: { symbol: '€', multiplier: 0.92 },
  GBP: { symbol: '£', multiplier: 0.79 },
  INR: { symbol: '₹', multiplier: 84 },
};

const BILLING_DISCOUNTS: Record<BillingCycle, { factor: number; suffix: string; label: string }> = {
  monthly: { factor: 1, suffix: '/ month', label: 'Billed monthly' },
  quarterly: { factor: 0.88, suffix: '/ month', label: 'Billed quarterly (12% savings)' },
  annual: { factor: 0.75, suffix: '/ month', label: 'Billed annually (25% savings)' },
};

const EUROZONE_COUNTRIES = new Set([
  'austria',
  'belgium',
  'cyprus',
  'estonia',
  'finland',
  'france',
  'germany',
  'greece',
  'ireland',
  'italy',
  'latvia',
  'lithuania',
  'luxembourg',
  'malta',
  'netherlands',
  'portugal',
  'slovakia',
  'slovenia',
  'spain',
]);

const UK_COUNTRIES = new Set([
  'uk',
  'u.k.',
  'united kingdom',
  'great britain',
  'england',
  'scotland',
  'wales',
  'northern ireland',
]);

export function getCurrencyForCountry(country?: string | null): CurrencyCode {
  const normalized = (country ?? '').trim().toLowerCase();
  if (!normalized) return 'USD';
  if (normalized === 'india' || normalized === 'in' || normalized === 'bharat') {
    return 'INR';
  }
  if (UK_COUNTRIES.has(normalized)) {
    return 'GBP';
  }
  if (EUROZONE_COUNTRIES.has(normalized)) {
    return 'EUR';
  }
  return 'USD';
}

export function detectDefaultCountry(): string {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    if (tz === 'Asia/Kolkata' || tz === 'Asia/Calcutta') return 'India';
    if (tz === 'Europe/London') return 'United Kingdom';
    if (
      tz.startsWith('Europe/Paris') ||
      tz.startsWith('Europe/Berlin') ||
      tz.startsWith('Europe/Rome') ||
      tz.startsWith('Europe/Madrid') ||
      tz.startsWith('Europe/Amsterdam')
    ) {
      return 'Germany';
    }
    if (typeof navigator !== 'undefined' && navigator.language === 'en-IN') {
      return 'India';
    }
  } catch {
    // Fallback below
  }
  return 'United States';
}

export interface TierEntitlements {
  tier: MembershipTierId;
  dailyRecommendationsLimit: number | null;
  weeklyInterestsLimit: number | null;
  hasAdvancedSearchFilters: boolean;
  hasFullAiInsights: boolean;
  maxFamilyMembers: number | null;
  hasPhotoProtection: boolean;
  hasInvisibleMode: boolean;
  hasConciergeDirect: boolean;
}

export function getTierEntitlements(tier: MembershipTierId): TierEntitlements {
  if (tier === 'elite') {
    return {
      tier: 'elite',
      dailyRecommendationsLimit: null,
      weeklyInterestsLimit: null,
      hasAdvancedSearchFilters: true,
      hasFullAiInsights: true,
      maxFamilyMembers: null,
      hasPhotoProtection: true,
      hasInvisibleMode: true,
      hasConciergeDirect: true,
    };
  }
  if (tier === 'premium') {
    return {
      tier: 'premium',
      dailyRecommendationsLimit: null,
      weeklyInterestsLimit: null,
      hasAdvancedSearchFilters: true,
      hasFullAiInsights: true,
      maxFamilyMembers: 5,
      hasPhotoProtection: true,
      hasInvisibleMode: false,
      hasConciergeDirect: false,
    };
  }
  return {
    tier: 'essential',
    dailyRecommendationsLimit: 5,
    weeklyInterestsLimit: 3,
    hasAdvancedSearchFilters: false,
    hasFullAiInsights: false,
    maxFamilyMembers: 1,
    hasPhotoProtection: false,
    hasInvisibleMode: false,
    hasConciergeDirect: false,
  };
}

export function formatMembershipPrice(
  usdMonthly: number,
  currency: CurrencyCode,
  billing: BillingCycle
): {
  formatted: string;
  suffix: string;
  billingNote: string;
} {
  if (usdMonthly === 0) {
    return {
      formatted: 'Complimentary',
      suffix: '',
      billingNote: 'Essential membership with verified access',
    };
  }

  const rate = CURRENCY_RATES[currency];
  const discount = BILLING_DISCOUNTS[billing];
  const raw = usdMonthly * rate.multiplier * discount.factor;
  const rounded = currency === 'INR' ? Math.round(raw / 100) * 100 : Math.round(raw);

  return {
    formatted: `${rate.symbol}${rounded.toLocaleString('en-US')}`,
    suffix: discount.suffix,
    billingNote: discount.label,
  };
}

export interface ParsedRoute {
  screen: AppScreen;
  tab: AuthTab;
  subView: SubView;
}

export function buildHashPath(screen: AppScreen, tab: AuthTab, subView: SubView): string {
  if (screen === 'landing') return '/';
  if (screen === 'onboarding') return '/onboarding';
  if (subView.kind === 'profile-detail') return `/app/profile/${subView.profileId}`;
  if (subView.kind === 'membership') return '/app/membership';
  if (subView.kind === 'ai-assistant') return '/app/ai-assistant';
  if (subView.kind === 'family-connect') return '/app/family-connect';
  if (subView.kind === 'admin') return '/app/admin';
  return `/app/${tab}`;
}

export function parseLocationToRoute(pathname: string, search: string): ParsedRoute {
  const params = new URLSearchParams(search);
  if (params.get('autostart') === '1') {
    return { screen: 'app', tab: 'discover', subView: { kind: 'none' } };
  }

  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/onboarding') {
    return { screen: 'onboarding', tab: 'discover', subView: { kind: 'none' } };
  }

  if (clean.startsWith('/app')) {
    const segments = clean.split('/').filter(Boolean);
    const second = segments[1];
    const third = segments[2];

    if (second === 'profile' && third) {
      return { screen: 'app', tab: 'discover', subView: { kind: 'profile-detail', profileId: third } };
    }
    if (second === 'membership') {
      return { screen: 'app', tab: 'profile', subView: { kind: 'membership' } };
    }
    if (second === 'ai-assistant') {
      return { screen: 'app', tab: 'discover', subView: { kind: 'ai-assistant' } };
    }
    if (second === 'family-connect') {
      return { screen: 'app', tab: 'profile', subView: { kind: 'family-connect' } };
    }
    if (second === 'admin') {
      return { screen: 'app', tab: 'profile', subView: { kind: 'admin' } };
    }
    if (second === 'discover' || second === 'search' || second === 'matches' || second === 'chats' || second === 'profile') {
      return { screen: 'app', tab: second, subView: { kind: 'none' } };
    }
    return { screen: 'app', tab: 'discover', subView: { kind: 'none' } };
  }

  return { screen: 'landing', tab: 'discover', subView: { kind: 'none' } };
}
