import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildHashPath,
  calculateProfileCompletion,
  calculateSearchCompatibility,
  countActiveFilters,
  DEFAULT_SEARCH_FILTERS,
  filterProfiles,
  formatHeightDisplay,
  formatMembershipPrice,
  parseLocationToRoute,
  validateOnboardingStep,
} from './matchmaking';
import type { OnboardingDraft, Profile, UserProfile } from '../types/vowelle';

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
