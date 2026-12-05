import test from 'node:test';
import assert from 'node:assert/strict';
import { BUILTIN_TRANSLATIONS, EN_TRANSLATIONS } from '../i18n/translations';
import {
  buildHashPath,
  calculateProfileCompletion,
  calculateSearchCompatibility,
  countActiveFilters,
  DEFAULT_SEARCH_FILTERS,
  filterProfiles,
  formatHeightDisplay,
  formatMembershipPrice,
  getCurrencyForCountry,
  getTierEntitlements,
  parseLocationToRoute,
  validateOnboardingStep,
} from './matchmaking';
import type {
  AdminMemberRecord,
  ChatConversation,
  FamilyIntroRequest,
  InterestRecord,
  MasterDataItem,
  OnboardingDraft,
  Profile,
  UserProfile,
} from '../types/vowelle';
import {
  buildMasterDataMap,
  mergeMasterDataWithProfiles,
  sortMasterDataItems,
} from '../services/masterDataService';
import {
  deriveLiveNotifications,
  sanitizeNotificationId,
} from '../services/notificationsService';
import { computeAnalyticsFromSnapshots } from '../services/adminService';

const sampleProfiles: Profile[] = [
  {
    id: 'p1',
    name: 'Ananya Rao',
    age: 28,
    heightCm: 168,
    city: 'London',
    country: 'United Kingdom',
    profession: 'Art Curator',
    company: 'Tate Modern',
    education: 'MA Art History',
    institution: 'Courtauld Institute',
    maritalStatus: 'Never Married',
    motherTongue: 'Hindi',
    languages: ['English', 'Hindi', 'French'],
    religionOrHeritage: 'Hindu',
    diet: 'Vegetarian',
    smoking: 'Non-smoker',
    drinking: 'Social',
    verified: true,
    verificationLevel: 'Identity & Career Verified',
    recentlyActive: true,
    lastActiveLabel: 'Active 12m ago',
    isNew: true,
    isFeatured: true,
    compatibilityScore: 94,
    shortBio: 'Curator of contemporary South Asian art in London.',
    aboutFull: 'Full bio text.',
    managedBy: 'Myself',
    familyDetails: {
      structure: 'Close-knit nuclear family',
      fatherOccupation: 'Cardiologist',
      motherOccupation: 'Architect',
      siblings: '1 younger brother',
      familyValues: 'Progressive & traditional',
      familyOrigin: 'Mumbai & London',
    },
    lifestyleInterests: ['Architecture', 'Classical Music', 'Travel'],
    futureGoals: 'Building a warm international home.',
    partnerPreferences: {
      ageRange: '28–35',
      locationPreference: 'London, Europe, or New York',
      educationPreference: 'Postgraduate',
      values: 'Kindness and intellectual curiosity',
    },
    whyMatches: ['Shared appreciation for architecture'],
    sharedInterests: ['Architecture', 'Travel'],
    compatibilityBreakdown: [],
    conversationSuggestions: [],
    gallery: [],
    monogram: 'AR',
  },
  {
    id: 'p2',
    name: 'Julian Vance',
    age: 34,
    heightCm: 184,
    city: 'Zurich',
    country: 'Switzerland',
    profession: 'Private Equity Director',
    company: 'Helvetia Partners',
    education: 'MBA Finance',
    institution: 'INSEAD',
    maritalStatus: 'Never Married',
    motherTongue: 'German',
    languages: ['German', 'English', 'French'],
    religionOrHeritage: 'Christian',
    diet: 'Omnivore',
    smoking: 'Non-smoker',
    drinking: 'Wine Enthusiast',
    verified: false,
    verificationLevel: 'Identity Verified',
    recentlyActive: false,
    lastActiveLabel: 'Active 3d ago',
    isNew: false,
    isFeatured: false,
    compatibilityScore: 88,
    shortBio: 'Alpine hiker and sustainable infrastructure investor.',
    aboutFull: 'Full bio text.',
    managedBy: 'Myself',
    familyDetails: {
      structure: 'Close-knit family',
      fatherOccupation: 'Professor',
      motherOccupation: 'Concert Pianist',
      siblings: '1 older sister',
      familyValues: 'Warm and grounded',
      familyOrigin: 'Zurich',
    },
    lifestyleInterests: ['Skiing', 'Fine Dining', 'Sailing'],
    futureGoals: 'Balancing family life with meaningful work.',
    partnerPreferences: {
      ageRange: '27–35',
      locationPreference: 'Europe',
      educationPreference: 'University degree',
      values: 'Integrity and warmth',
    },
    whyMatches: ['Aligned long-term vision'],
    sharedInterests: ['Travel'],
    compatibilityBreakdown: [],
    conversationSuggestions: [],
    gallery: [],
    monogram: 'JV',
  },
];

const emptyDraft: OnboardingDraft = {
  authMethod: 'email',
  contactValue: '',
  password: '',
  managedBy: '',
  fullName: '',
  age: '',
  heightCm: '',
  country: '',
  city: '',
  maritalStatus: 'Never Married',
  motherTongue: '',
  education: '',
  institution: '',
  profession: '',
  company: '',
  familyValues: '',
  familyOrigin: '',
  familyOverview: '',
  diet: '',
  drinking: 'Social',
  interests: [],
  partnerAgeRange: '',
  partnerLocation: '',
  partnerValues: '',
  photoPreviewUrl: '',
  bio: '',
};

test('filterProfiles filters by verifiedOnly, country, age range, query, and blocked IDs', () => {
  const all = filterProfiles(sampleProfiles, DEFAULT_SEARCH_FILTERS, '');
  assert.equal(all.length, 2);

  const verified = filterProfiles(sampleProfiles, { ...DEFAULT_SEARCH_FILTERS, verifiedOnly: true }, '');
  assert.equal(verified.length, 1);
  assert.equal(verified[0].id, 'p1');

  const zurichSearch = filterProfiles(sampleProfiles, DEFAULT_SEARCH_FILTERS, 'INSEAD');
  assert.equal(zurichSearch.length, 1);
  assert.equal(zurichSearch[0].id, 'p2');

  const blocked = filterProfiles(sampleProfiles, DEFAULT_SEARCH_FILTERS, '', ['p1']);
  assert.equal(blocked.length, 1);
  assert.equal(blocked[0].id, 'p2');
});

test('countActiveFilters tracks non-default filter criteria accurately', () => {
  assert.equal(countActiveFilters(DEFAULT_SEARCH_FILTERS), 0);
  assert.equal(
    countActiveFilters({
      ...DEFAULT_SEARCH_FILTERS,
      country: 'Switzerland',
      verifiedOnly: true,
      ageMin: 27,
    }),
    3
  );
});

test('validateOnboardingStep strictly rejects invalid empty inputs and accepts valid data', () => {
  const step2Invalid = validateOnboardingStep(2, emptyDraft);
  assert.equal(step2Invalid.valid, false);
  assert.ok(step2Invalid.errors.contactValue);
  assert.ok(step2Invalid.errors.password);

  const step2Valid = validateOnboardingStep(2, {
    ...emptyDraft,
    contactValue: 'claire@vowelle.example',
    password: 'SecretPassword99',
  });
  assert.equal(step2Valid.valid, true);

  const step4Invalid = validateOnboardingStep(4, {
    ...emptyDraft,
    fullName: 'A',
    age: '17',
    heightCm: '170',
    country: '',
    city: '',
  });
  assert.equal(step4Invalid.valid, false);
  assert.ok(step4Invalid.errors.fullName);
  assert.ok(step4Invalid.errors.age);
  assert.ok(step4Invalid.errors.country);
});

test('formatMembershipPrice computes discounts and currency conversions cleanly', () => {
  const free = formatMembershipPrice(0, 'USD', 'monthly');
  assert.equal(free.formatted, 'Complimentary');

  const annualUsd = formatMembershipPrice(120, 'USD', 'annual');
  assert.equal(annualUsd.formatted, '$90');

  const monthlyInr = formatMembershipPrice(100, 'INR', 'monthly');
  assert.equal(monthlyInr.formatted, '₹8,400');
});

test('getCurrencyForCountry maps India to INR and international countries to GBP/EUR/USD', () => {
  assert.equal(getCurrencyForCountry('India'), 'INR');
  assert.equal(getCurrencyForCountry('india'), 'INR');
  assert.equal(getCurrencyForCountry('United Kingdom'), 'GBP');
  assert.equal(getCurrencyForCountry('UK'), 'GBP');
  assert.equal(getCurrencyForCountry('Germany'), 'EUR');
  assert.equal(getCurrencyForCountry('France'), 'EUR');
  assert.equal(getCurrencyForCountry('United States'), 'USD');
  assert.equal(getCurrencyForCountry('United Arab Emirates'), 'USD');
  assert.equal(getCurrencyForCountry(''), 'USD');
});

test('getTierEntitlements enforces limits for essential, premium, and elite plans', () => {
  const essential = getTierEntitlements('essential');
  assert.equal(essential.dailyRecommendationsLimit, 5);
  assert.equal(essential.weeklyInterestsLimit, 3);
  assert.equal(essential.hasAdvancedSearchFilters, false);
  assert.equal(essential.hasFullAiInsights, false);
  assert.equal(essential.maxFamilyMembers, 1);
  assert.equal(essential.hasInvisibleMode, false);

  const premium = getTierEntitlements('premium');
  assert.equal(premium.dailyRecommendationsLimit, null);
  assert.equal(premium.weeklyInterestsLimit, null);
  assert.equal(premium.hasAdvancedSearchFilters, true);
  assert.equal(premium.hasFullAiInsights, true);
  assert.equal(premium.maxFamilyMembers, 5);
  assert.equal(premium.hasInvisibleMode, false);

  const elite = getTierEntitlements('elite');
  assert.equal(elite.dailyRecommendationsLimit, null);
  assert.equal(elite.weeklyInterestsLimit, null);
  assert.equal(elite.hasAdvancedSearchFilters, true);
  assert.equal(elite.hasFullAiInsights, true);
  assert.equal(elite.maxFamilyMembers, null);
  assert.equal(elite.hasInvisibleMode, true);
  assert.equal(elite.hasConciergeDirect, true);
});

test('all built-in i18n language packs have 100% key parity with EN_TRANSLATIONS', () => {
  const enKeys = Object.keys(EN_TRANSLATIONS);
  assert.ok(enKeys.length >= 500);
  for (const [lang, dict] of Object.entries(BUILTIN_TRANSLATIONS)) {
    const missing = enKeys.filter((k) => !(dict as Record<string, string>)[k]);
    assert.equal(missing.length, 0, `${lang} is missing keys: ${missing.slice(0, 5).join(', ')}`);
  }
});

test('parseLocationToRoute supports autostart, nested profile routes, and tabs', () => {
  const autostart = parseLocationToRoute('/', '?autostart=1');
  assert.equal(autostart.screen, 'app');
  assert.equal(autostart.tab, 'discover');

  const detail = parseLocationToRoute('/app/profile/ananya-rao', '');
  assert.equal(detail.screen, 'app');
  assert.deepEqual(detail.subView, { kind: 'profile-detail', profileId: 'ananya-rao' });

  const path = buildHashPath('app', 'matches', { kind: 'none' });
  assert.equal(path, '/app/matches');

  const adminPath = buildHashPath('app', 'profile', { kind: 'admin' });
  assert.equal(adminPath, '/app/admin');

  const adminRoute = parseLocationToRoute('/app/admin', '');
  assert.equal(adminRoute.screen, 'app');
  assert.equal(adminRoute.tab, 'profile');
  assert.deepEqual(adminRoute.subView, { kind: 'admin' });

  const adminTrailingSlash = parseLocationToRoute('/app/admin/', '');
  assert.deepEqual(adminTrailingSlash, {
    screen: 'app',
    tab: 'profile',
    subView: { kind: 'admin' },
  });
});

test('calculateProfileCompletion returns accurate percentage and missing items', () => {
  const user: UserProfile = {
    name: 'Elena Vance',
    age: 29,
    heightCm: 170,
    city: 'London',
    country: 'United Kingdom',
    headline: 'Architectural Designer',
    about: 'I design serene residential spaces and love hosting warm Sunday dinners with family.',
    education: 'MArch',
    institution: 'AA School of Architecture',
    profession: 'Senior Architect',
    company: 'Foster Studio',
    familySummary: 'Warm, close-knit family based between London and Edinburgh.',
    lifestyle: ['Architecture', 'Ceramics', 'Tennis'],
    diet: 'Plant-Forward',
    motherTongue: 'English',
    maritalStatus: 'Never Married',
    partnerPreferencesSummary: 'Seeking a grounded, intellectually curious partner ready for lifelong commitment.',
    managedBy: 'Myself',
    email: 'elena@vowelle.example',
    phone: '+44 7700 900123',
    membershipTier: 'premium',
    photoUrl: '/src/assets/images/test.jpg',
    verifications: ['Government ID', 'LinkedIn & Career'],
    privacy: {
      profileVisibility: 'Verified Members Only',
      photoProtection: true,
      hideLastActive: false,
      allowFamilySuggestions: true,
    },
    blockedProfileIds: [],
  };

  const full = calculateProfileCompletion(user);
  assert.equal(full.percentage, 100);
  assert.equal(full.missingItems.length, 0);

  const partial = calculateProfileCompletion({ ...user, photoUrl: undefined, about: 'Short' });
  assert.ok(partial.percentage < 85);
  assert.equal(partial.missingItems.length, 2);
});

test('formatHeightDisplay converts cm to feet/inches accurately', () => {
  assert.equal(formatHeightDisplay(168), `5'6" (168 cm)`);
  assert.equal(formatHeightDisplay(183), `6'0" (183 cm)`);
});

test('calculateSearchCompatibility scores age, location, and interest commonalities accurately', () => {
  const londonUser = {
    age: 29,
    city: 'London',
    country: 'United Kingdom',
    lifestyle: ['Architecture', 'Chamber Music', 'Slow Travel'],
    diet: 'Vegetarian',
  };

  // p1 is 28, London UK, interests: ['Architecture', 'Classical Music', 'Travel'] -> high overlap
  const highMatch = calculateSearchCompatibility(sampleProfiles[0], londonUser);
  // p2 is 34, Zurich Switzerland, interests: ['Skiing', 'Fine Dining', 'Sailing'] -> lower overlap
  const lowerMatch = calculateSearchCompatibility(sampleProfiles[1], londonUser);

  assert.ok(highMatch.percentage > lowerMatch.percentage);
  assert.ok(highMatch.percentage >= 90);
  assert.equal(highMatch.tier, 'Exceptional');
  assert.equal(highMatch.factors.location.score, 98);
  assert.ok(highMatch.factors.interests.shared.includes('Architecture'));
  assert.ok(highMatch.factors.interests.shared.includes('Classical Music'));
  assert.ok(highMatch.factors.interests.shared.includes('Travel'));

  assert.equal(lowerMatch.factors.interests.shared.length, 0);
  assert.ok(lowerMatch.percentage >= 45 && lowerMatch.percentage <= 99);
});

test('filterProfiles supports seeded religions, mother tongues, diets, professions, MS education, countries, cities, and height/age bounds', () => {
  const makeSeededProfile = (
    overrides: Partial<Profile> & Pick<Profile, 'id' | 'name'>
  ): Profile => ({
    ...sampleProfiles[0],
    verified: false,
    ...overrides,
  });

  const seededSet: Profile[] = [
    makeSeededProfile({
      id: 'bride02',
      name: 'Meera Krishnan',
      age: 26,
      heightCm: 163,
      city: 'Bengaluru',
      country: 'India',
      religionOrHeritage: 'Hindu · Iyer',
      motherTongue: 'Tamil',
      education: 'MSc Data Science',
      profession: 'AI Product Lead',
      diet: 'Plant-Forward',
      verified: true,
    }),
    makeSeededProfile({
      id: 'bride05',
      name: 'Kavya Nair',
      age: 25,
      heightCm: 162,
      city: 'Kochi',
      country: 'India',
      religionOrHeritage: 'Hindu · Nair',
      motherTongue: 'Malayalam',
      education: 'MD',
      profession: 'Pediatric Resident',
      diet: 'Pescatarian',
    }),
    makeSeededProfile({
      id: 'bride07',
      name: 'Zoya Merchant',
      age: 27,
      heightCm: 167,
      city: 'Dubai',
      country: 'United Arab Emirates',
      religionOrHeritage: 'Muslim · Sunni',
      motherTongue: 'Urdu',
      education: 'MBA',
      profession: 'Private Wealth Director',
      diet: 'Halal' as Profile['diet'],
      verified: true,
    }),
    makeSeededProfile({
      id: 'bride09',
      name: 'Ishita Banerjee',
      age: 29,
      heightCm: 166,
      city: 'Kolkata',
      country: 'India',
      religionOrHeritage: 'Hindu · Bengali',
      motherTongue: 'Bengali',
      education: 'PhD Economics',
      profession: 'Policy Economist',
      diet: 'Omnivore',
    }),
    makeSeededProfile({
      id: 'bride10',
      name: 'Simran Gill',
      age: 27,
      heightCm: 169,
      city: 'Toronto',
      country: 'Canada',
      religionOrHeritage: 'Sikh · Jat Sikh',
      motherTongue: 'Punjabi',
      education: 'DDS',
      profession: 'Cosmetic Dentist',
      diet: 'Vegetarian',
    }),
    makeSeededProfile({
      id: 'groom06',
      name: 'Kabir Mehta',
      age: 28,
      heightCm: 179,
      city: 'Ahmedabad',
      country: 'India',
      religionOrHeritage: 'Jain · Shwetambar',
      motherTongue: 'Gujarati',
      education: 'MSc',
      profession: 'CleanTech Investor',
      diet: 'Jain Vegetarian' as Profile['diet'],
    }),
    makeSeededProfile({
      id: 'groom07',
      name: 'Devansh Sharma',
      age: 31,
      heightCm: 181,
      city: 'New York',
      country: 'United States',
      religionOrHeritage: 'Hindu · Brahmin',
      motherTongue: 'Hindi',
      education: 'JD',
      profession: 'Corporate Attorney',
      diet: 'Vegetarian',
    }),
    makeSeededProfile({
      id: 'groom08',
      name: 'Arjun Gowda',
      age: 29,
      heightCm: 180,
      city: 'Bengaluru',
      country: 'India',
      religionOrHeritage: 'Hindu · Vokkaliga',
      motherTongue: 'Kannada',
      education: 'MS CS (Carnegie Mellon)',
      profession: 'Staff Engineer',
      diet: 'Omnivore',
    }),
    makeSeededProfile({
      id: 'bride04',
      name: 'Amara Okafor',
      age: 28,
      heightCm: 171,
      city: 'London',
      country: 'United Kingdom',
      religionOrHeritage: 'Christian · Intercultural',
      motherTongue: 'English',
      education: 'LLM',
      profession: 'Barrister',
      diet: 'Omnivore',
    }),
  ];

  // Religion filter (including Jain, Sikh, Muslim, Christian, Intercultural)
  assert.deepEqual(
    filterProfiles(seededSet, { ...DEFAULT_SEARCH_FILTERS, religion: 'Muslim' }, '').map((p) => p.id),
    ['bride07']
  );
  assert.deepEqual(
    filterProfiles(seededSet, { ...DEFAULT_SEARCH_FILTERS, religion: 'Sikh' }, '').map((p) => p.id),
    ['bride10']
  );
  assert.deepEqual(
    filterProfiles(seededSet, { ...DEFAULT_SEARCH_FILTERS, religion: 'Jain' }, '').map((p) => p.id),
    ['groom06']
  );
  assert.deepEqual(
    filterProfiles(seededSet, { ...DEFAULT_SEARCH_FILTERS, religion: 'Intercultural' }, '').map((p) => p.id),
    ['bride04']
  );

  // Mother tongue filter
  assert.deepEqual(
    filterProfiles(seededSet, { ...DEFAULT_SEARCH_FILTERS, motherTongue: 'Tamil' }, '').map((p) => p.id),
    ['bride02']
  );
  assert.deepEqual(
    filterProfiles(seededSet, { ...DEFAULT_SEARCH_FILTERS, motherTongue: 'Urdu' }, '').map((p) => p.id),
    ['bride07']
  );
  assert.deepEqual(
    filterProfiles(seededSet, { ...DEFAULT_SEARCH_FILTERS, motherTongue: 'Kannada' }, '').map((p) => p.id),
    ['groom08']
  );

  // Non-default & seeded diets
  assert.deepEqual(
    filterProfiles(seededSet, { ...DEFAULT_SEARCH_FILTERS, lifestyle: 'Plant-Forward' }, '').map((p) => p.id),
    ['bride02']
  );
  assert.deepEqual(
    filterProfiles(seededSet, { ...DEFAULT_SEARCH_FILTERS, lifestyle: 'Pescatarian' }, '').map((p) => p.id),
    ['bride05']
  );
  assert.deepEqual(
    filterProfiles(seededSet, { ...DEFAULT_SEARCH_FILTERS, lifestyle: 'Jain Vegetarian' }, '').map((p) => p.id),
    ['groom06']
  );
  assert.deepEqual(
    filterProfiles(seededSet, { ...DEFAULT_SEARCH_FILTERS, lifestyle: 'Halal' }, '').map((p) => p.id),
    ['bride07']
  );

  // Newly added professions
  assert.deepEqual(
    filterProfiles(seededSet, { ...DEFAULT_SEARCH_FILTERS, profession: 'Product Lead' }, '').map((p) => p.id),
    ['bride02']
  );
  assert.deepEqual(
    filterProfiles(seededSet, { ...DEFAULT_SEARCH_FILTERS, profession: 'Dentist' }, '').map((p) => p.id),
    ['bride10']
  );
  assert.deepEqual(
    filterProfiles(seededSet, { ...DEFAULT_SEARCH_FILTERS, profession: 'Economist' }, '').map((p) => p.id),
    ['bride09']
  );
  assert.deepEqual(
    filterProfiles(seededSet, { ...DEFAULT_SEARCH_FILTERS, profession: 'Attorney' }, '').map((p) => p.id),
    ['groom07']
  );
  assert.deepEqual(
    filterProfiles(seededSet, { ...DEFAULT_SEARCH_FILTERS, profession: 'Pediatric Resident' }, '').map((p) => p.id),
    ['bride05']
  );

  // Education filter including 'MS'
  assert.deepEqual(
    filterProfiles(seededSet, { ...DEFAULT_SEARCH_FILTERS, education: 'MS' }, '').map((p) => p.id),
    ['bride02', 'groom06', 'groom08']
  );
  assert.deepEqual(
    filterProfiles(seededSet, { ...DEFAULT_SEARCH_FILTERS, education: 'DDS' }, '').map((p) => p.id),
    ['bride10']
  );
  assert.deepEqual(
    filterProfiles(seededSet, { ...DEFAULT_SEARCH_FILTERS, education: 'JD' }, '').map((p) => p.id),
    ['groom07']
  );

  // Country & City filters
  assert.deepEqual(
    filterProfiles(seededSet, { ...DEFAULT_SEARCH_FILTERS, country: 'United Arab Emirates' }, '').map((p) => p.id),
    ['bride07']
  );
  assert.deepEqual(
    filterProfiles(seededSet, { ...DEFAULT_SEARCH_FILTERS, country: 'Canada', city: 'Toronto' }, '').map((p) => p.id),
    ['bride10']
  );
  assert.deepEqual(
    filterProfiles(seededSet, { ...DEFAULT_SEARCH_FILTERS, country: 'India', city: 'Bengaluru' }, '').map((p) => p.id),
    ['bride02', 'groom08']
  );

  // Height & Age bounds + verifiedOnly
  assert.deepEqual(
    filterProfiles(
      seededSet,
      { ...DEFAULT_SEARCH_FILTERS, ageMin: 27, ageMax: 31, heightMinCm: 179, heightMaxCm: 185 },
      ''
    ).map((p) => p.id),
    ['groom06', 'groom07', 'groom08']
  );
  assert.deepEqual(
    filterProfiles(seededSet, { ...DEFAULT_SEARCH_FILTERS, verifiedOnly: true }, '').map((p) => p.id),
    ['bride02', 'bride07']
  );

  // Text query includes diet & bio keywords
  assert.deepEqual(
    filterProfiles(seededSet, DEFAULT_SEARCH_FILTERS, 'Plant-Forward').map((p) => p.id),
    ['bride02']
  );
  assert.deepEqual(
    filterProfiles(seededSet, DEFAULT_SEARCH_FILTERS, 'Carnegie Mellon').map((p) => p.id),
    ['groom08']
  );
});

test('buildMasterDataMap & mergeMasterDataWithProfiles filter, sort, deduplicate, and merge taxonomy cleanly', () => {
  const items: MasterDataItem[] = [
    {
      id: 'c1',
      type: 'city',
      value: 'Zurich',
      isActive: true,
      sortOrder: 30,
      isDeleted: false,
      createdAtMs: 1000,
      updatedAtMs: 1000,
    },
    {
      id: 'c2',
      type: 'city',
      value: 'Bengaluru',
      isActive: true,
      sortOrder: 10,
      isDeleted: false,
      createdAtMs: 1000,
      updatedAtMs: 1000,
    },
    {
      id: 'c3',
      type: 'city',
      value: 'Ahmedabad',
      isActive: true,
      sortOrder: 10,
      isDeleted: false,
      createdAtMs: 1000,
      updatedAtMs: 1000,
    },
    {
      id: 'c4_dup',
      type: 'city',
      value: ' bengaluru ',
      isActive: true,
      sortOrder: 20,
      isDeleted: false,
      createdAtMs: 1000,
      updatedAtMs: 1000,
    },
    {
      id: 'c5_inactive',
      type: 'city',
      value: 'Inactive City',
      isActive: false,
      sortOrder: 1,
      isDeleted: false,
      createdAtMs: 1000,
      updatedAtMs: 1000,
    },
    {
      id: 'c6_deleted',
      type: 'city',
      value: 'Deleted City',
      isActive: true,
      sortOrder: 1,
      isDeleted: true,
      createdAtMs: 1000,
      updatedAtMs: 1000,
    },
    {
      id: 'c7_blank',
      type: 'city',
      value: '   ',
      isActive: true,
      sortOrder: 1,
      isDeleted: false,
      createdAtMs: 1000,
      updatedAtMs: 1000,
    },
    {
      id: 'r1',
      type: 'religion',
      value: 'Hindu',
      isActive: true,
      sortOrder: 10,
      isDeleted: false,
      createdAtMs: 1000,
      updatedAtMs: 1000,
    },
    {
      id: 'd1',
      type: 'diet',
      value: 'Vegetarian',
      isActive: true,
      sortOrder: 10,
      isDeleted: false,
      createdAtMs: 1000,
      updatedAtMs: 1000,
    },
  ];

  // sortMasterDataItems orders by type, then sortOrder, then value ('   ' < 'Deleted City' < 'Inactive City')
  const sortedCities = sortMasterDataItems(items.filter((i) => i.type === 'city'));
  assert.equal(sortedCities[0].id, 'c7_blank');
  assert.equal(sortedCities[1].id, 'c6_deleted');
  assert.equal(sortedCities[2].id, 'c5_inactive');

  // buildMasterDataMap filters inactive/deleted/blank, sorts by sortOrder & value, and deduplicates case-insensitively
  const map = buildMasterDataMap(items);
  assert.deepEqual(map.city, ['Ahmedabad', 'Bengaluru', 'Zurich']);
  assert.deepEqual(map.religion, ['Hindu']);
  assert.deepEqual(map.diet, ['Vegetarian']);
  assert.deepEqual(map.country, []);

  // mergeMasterDataWithProfiles appends profile values without duplicating existing entries (case-insensitive)
  const extraProfiles: Profile[] = [
    {
      ...sampleProfiles[0],
      id: 'p_merge_1',
      city: 'London',
      country: 'United Kingdom',
      motherTongue: 'Hindi',
      education: 'MA Art History',
      profession: 'Art Curator',
      diet: 'Vegetarian',
      maritalStatus: 'Never Married',
      religionOrHeritage: 'Hindu · Iyer',
      lifestyleInterests: ['Architecture', 'Classical Music', 'Travel'],
    },
    {
      ...sampleProfiles[1],
      id: 'p_merge_2',
      city: 'zurich', // case-insensitive duplicate of Zurich
      country: 'Switzerland',
      motherTongue: 'German',
      education: 'MBA Finance',
      profession: 'Private Equity Director',
      diet: 'Omnivore',
      maritalStatus: 'Never Married',
      religionOrHeritage: 'Member · Cosmopolitan', // 'Member' should be ignored for religion
      lifestyleInterests: ['Skiing', 'Travel'],
    },
  ];

  const merged = mergeMasterDataWithProfiles(map, extraProfiles);
  assert.deepEqual(merged.city, ['Ahmedabad', 'Bengaluru', 'Zurich', 'London']);
  assert.deepEqual(merged.country, ['United Kingdom', 'Switzerland']);
  assert.deepEqual(merged.religion, ['Hindu']);
  assert.deepEqual(merged.community, ['Iyer', 'Cosmopolitan']);
  assert.deepEqual(merged.diet, ['Vegetarian', 'Omnivore']);
  assert.deepEqual(merged.lifestyle_tag, ['Architecture', 'Classical Music', 'Travel', 'Skiing']);
});

test('deriveLiveNotifications derives interest, concierge, message, and family notifications with valid read tracking and safe IDs', () => {
  const VALID_ID_REGEX = /^[a-zA-Z0-9_-]{1,128}$/;

  // Empty uid returns []
  assert.deepEqual(
    deriveLiveNotifications({
      uid: '',
      interestRecords: [],
      conversations: [],
      familyIntros: [],
      profiles: sampleProfiles,
      readIds: new Set(),
    }),
    []
  );

  const now = Date.now();
  const interestRecords: InterestRecord[] = [
    {
      id: 'p1_me',
      senderId: 'p1',
      receiverId: 'me_uid',
      partnerId: 'p1',
      status: 'received',
      rawStatus: 'sent',
      updatedAtMs: now - 300_000,
    },
    {
      id: 'me_p2',
      senderId: 'me_uid',
      receiverId: 'p2',
      partnerId: 'p2',
      status: 'sent',
      rawStatus: 'sent',
      updatedAtMs: now - 250_000,
    },
    {
      id: 'p3_mutual',
      senderId: 'p3',
      receiverId: 'me_uid',
      partnerId: 'p3',
      status: 'mutual',
      rawStatus: 'mutual',
      updatedAtMs: now - 200_000,
    },
    {
      id: 'concierge_pair.with:special/chars',
      senderId: 'me_uid',
      receiverId: 'p1',
      partnerId: 'p1',
      status: 'mutual',
      rawStatus: 'mutual',
      updatedAtMs: now - 100_000,
      introducedBy: 'admin_1',
      conciergeNote: 'Shared love of design.',
    },
  ];

  const conversations: ChatConversation[] = [
    {
      id: 'me_uid__p1',
      profileId: 'p1',
      unreadCount: 1,
      isOnline: true,
      updatedAtMs: now - 50_000,
      messages: [
        {
          id: 'm_me',
          senderId: 'me',
          text: 'Hi Ananya!',
          timestamp: '10:00 AM',
          type: 'text',
          createdAtMs: now - 90_000,
        },
        {
          id: 'm_recv',
          senderId: 'p1',
          text: 'Lovely to connect with you!',
          timestamp: '10:05 AM',
          type: 'text',
          createdAtMs: now - 50_000,
        },
      ],
    },
    {
      id: 'me_uid__p2',
      profileId: 'p2',
      unreadCount: 0,
      isOnline: false,
      updatedAtMs: now - 80_000,
      messages: [
        {
          id: 'm_only_me',
          senderId: 'me',
          text: 'Only outgoing message',
          timestamp: '09:00 AM',
          type: 'text',
          createdAtMs: now - 80_000,
        },
      ],
    },
    {
      id: 'conv_concierge_very_long_' + 'x'.repeat(120),
      profileId: 'p2',
      unreadCount: 1,
      isOnline: true,
      updatedAtMs: now - 20_000,
      messages: [
        {
          id: 'm_intro',
          senderId: 'admin_1',
          text: 'PARINAY Concierge introduced you both.',
          timestamp: '10:15 AM',
          type: 'intro',
          createdAtMs: now - 20_000,
        },
      ],
    },
  ];

  const familyIntros: FamilyIntroRequest[] = [
    {
      id: 'fam_pending',
      profileId: 'p1',
      requestedBy: 'Mother',
      proposedDate: '2026-12-20',
      proposedTime: '18:00 IST',
      format: 'Private Video Tea',
      status: 'Pending',
      sharedFields: ['Education'],
      note: 'Tea call',
    },
    {
      id: 'fam_confirmed',
      profileId: 'p2',
      requestedBy: 'Father',
      proposedDate: '2026-12-21',
      proposedTime: '19:00 IST',
      format: 'Concierge Facilitated Call',
      status: 'Confirmed',
      sharedFields: ['Family Values'],
      note: 'Already confirmed',
    },
  ];

  const readNotifId = sanitizeNotificationId('int_recv_p1_me');
  const notifications = deriveLiveNotifications({
    uid: 'me_uid',
    interestRecords,
    conversations,
    familyIntros,
    profiles: sampleProfiles,
    readIds: new Set([readNotifId]),
  });

  // Should derive: 1 received interest + 1 mutual + 1 concierge interest + 2 incoming convs + 1 pending family intro = 6
  assert.equal(notifications.length, 6);

  // Every generated id must satisfy Firestore doc ID regex ^[a-zA-Z0-9_-]{1,128}$
  for (const n of notifications) {
    assert.ok(VALID_ID_REGEX.test(n.id), `Invalid notification id: ${n.id}`);
  }

  // Sorted descending by createdAtMs (newest first, family intro with 0 last)
  assert.equal(notifications[0].category, 'concierge');
  assert.equal(notifications[0].title, 'Concierge Introduction Note');
  assert.equal(notifications[1].category, 'message');
  assert.equal(notifications[1].title, 'New Message from Ananya Rao');
  assert.equal(notifications[notifications.length - 1].category, 'family');
  assert.equal(notifications[notifications.length - 1].targetTab, 'profile');

  // Read state tracking matches readIds
  const recvNotif = notifications.find((n) => n.id === readNotifId);
  assert.ok(recvNotif);
  assert.equal(recvNotif.read, true);
  assert.equal(notifications[0].read, false);

  // Concierge mutual interest details
  const conciergeInterestNotif = notifications.find((n) => n.id.startsWith('concierge_'));
  assert.ok(conciergeInterestNotif);
  assert.equal(conciergeInterestNotif.title, 'Concierge Introduction');
  assert.equal(conciergeInterestNotif.targetTab, 'chats');
  assert.match(conciergeInterestNotif.body, /Shared love of design/);

  // Regular mutual interest uses fallback name when profile missing
  const mutualNotif = notifications.find((n) => n.id === 'int_mutual_p3_mutual');
  assert.ok(mutualNotif);
  assert.equal(mutualNotif.title, 'Mutual Match Confirmed');
  assert.match(mutualNotif.body, /PARINAY Member/);
});

test('computeAnalyticsFromSnapshots aggregates member counts, moderation queue, tiers, match rate, and 24h conversations accurately', () => {
  const makeMember = (
    uid: string,
    overrides: Partial<AdminMemberRecord> = {}
  ): AdminMemberRecord => ({
    uid,
    name: `Member ${uid}`,
    email: `${uid}@parinay.example`,
    phone: '+91 98200 00000',
    lookingFor: 'Bride',
    age: 28,
    heightCm: 170,
    city: 'Mumbai',
    country: 'India',
    religion: 'Hindu',
    community: 'All Communities',
    motherTongue: 'Hindi',
    maritalStatus: 'Never Married',
    headline: 'Headline',
    about: 'About',
    education: 'MBA',
    institution: 'IIM',
    profession: 'Architect',
    company: 'Studio',
    familySummary: 'Warm family',
    lifestyle: ['Travel'],
    diet: 'Vegetarian',
    partnerPreferencesSummary: 'Kindness',
    managedBy: 'Myself',
    membershipTier: 'essential',
    photoUrl: 'https://example.com/photo.jpg',
    verifications: ['Google Verified Account'],
    privacy: {
      profileVisibility: 'Verified Members Only',
      photoProtection: true,
      hideLastActive: false,
      allowFamilySuggestions: true,
    },
    blockedProfileIds: [],
    shortlistIds: [],
    role: 'member',
    accountStatus: 'active',
    isVerified: false,
    verificationStatus: 'pending',
    verificationNote: '',
    validUntil: null,
    photoModerationStatus: 'approved',
    createdAtMs: 1_700_000_000_000,
    updatedAtMs: 1_700_000_000_000,
    ...overrides,
  });

  const nowMs = 1_700_100_000_000;
  const members: AdminMemberRecord[] = [
    makeMember('m1', {
      accountStatus: 'active',
      isVerified: true,
      verificationStatus: 'verified',
      membershipTier: 'elite',
      photoModerationStatus: 'approved',
    }),
    makeMember('m2', {
      accountStatus: 'pending_verification',
      isVerified: false,
      verificationStatus: 'pending',
      membershipTier: 'premium',
      photoModerationStatus: 'pending',
      photoUrl: 'https://example.com/m2.jpg',
    }),
    makeMember('m3', {
      accountStatus: 'active',
      isVerified: false,
      verificationStatus: 'pending',
      membershipTier: 'essential',
      photoModerationStatus: 'pending',
      photoUrl: '', // Empty photoUrl should NOT count toward pendingPhotoModeration
    }),
    makeMember('m4', {
      accountStatus: 'suspended',
      isVerified: false,
      verificationStatus: 'rejected',
      membershipTier: 'essential',
      photoModerationStatus: 'rejected',
      photoUrl: '',
    }),
    makeMember('m5', {
      accountStatus: 'banned',
      isVerified: true,
      verificationStatus: 'verified',
      membershipTier: 'premium',
      photoModerationStatus: 'approved',
    }),
  ];

  const interests = [
    { status: 'sent' },
    { status: 'mutual' },
    { status: 'mutual', introducedBy: 'admin_1' },
    { status: 'declined' },
    { status: 'withdrawn' }, // Excluded from totalInterests
  ];

  const conversations = [
    { updatedAtMs: nowMs - 3_600_000, introducedBy: 'admin_1' }, // Within 24h
    { createdAtMs: nowMs - 86_400_000 }, // Exact 24h boundary (included)
    { updatedAtMs: nowMs - 86_400_001 }, // Older than 24h (excluded)
  ];

  const analytics = computeAnalyticsFromSnapshots({
    members,
    interests,
    conversations,
    conciergeIntroductionsCount: 4,
    nowMs,
  });

  assert.equal(analytics.totalMembers, 5);
  assert.equal(analytics.activeMembers, 2);
  assert.equal(analytics.pendingVerification, 2);
  assert.equal(analytics.verifiedMembers, 2);
  assert.equal(analytics.suspendedOrBanned, 2);
  assert.equal(analytics.pendingPhotoModeration, 1);
  assert.equal(analytics.rejectedPhotos, 1);
  assert.deepEqual(analytics.tierDistribution, {
    essential: 2,
    premium: 2,
    elite: 1,
  });
  assert.equal(analytics.totalInterests, 4);
  assert.equal(analytics.mutualInterests, 2);
  assert.equal(analytics.mutualMatchRatePct, 50);
  assert.equal(analytics.conciergeIntroductions, 4);
  assert.equal(analytics.totalConversations, 3);
  assert.equal(analytics.activeConversations24h, 2);

  // Fallback concierge count & zero-interest divide-by-zero protection
  const emptyAnalytics = computeAnalyticsFromSnapshots({
    members: [],
    interests: [{ status: 'withdrawn' }],
    conversations: [{ updatedAtMs: nowMs, introducedBy: 'admin_1' }],
    nowMs,
  });
  assert.equal(emptyAnalytics.totalInterests, 0);
  assert.equal(emptyAnalytics.mutualMatchRatePct, 0);
  assert.equal(emptyAnalytics.conciergeIntroductions, 1);
});
