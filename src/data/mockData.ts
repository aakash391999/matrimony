import type {
  MembershipTierId,
  OnboardingDraft,
  UserProfile,
} from '../types/vowelle';

export const ASSETS = {
  hero: '/src/assets/images/hero_vowelle_editorial_1795887217712.jpg',
  heroVideo: '/assets/aistudio/gemini_generated_video_abf36394_2320dcb4.mp4',
  ananya: '/src/assets/images/profile_ananya_portrait_1795887217936.jpg',
  julian: '/src/assets/images/profile_julian_portrait_1795887217932.jpg',
  claire: '/src/assets/images/profile_claire_portrait_1795887217936.jpg',
  rohan: '/src/assets/images/profile_rohan_portrait_1795887219768.jpg',
  amara: '/src/assets/images/profile_amara_portrait_1795887221977.jpg',
} as const;

export const INITIAL_USER_PROFILE: UserProfile = {
  name: 'Elena Vance',
  age: 29,
  heightCm: 170,
  city: 'London',
  country: 'United Kingdom',
  headline: 'Senior Architectural Designer · Mayfair Studio',
  about:
    'Thoughtful residential architect passionate about timeless stone craft, warm Sunday dinners with family, and exploring quiet coastal towns across Europe. Seeking a grounded, articulate lifelong partner who values kindness and enduring commitment.',
  education: 'MArch Architecture (Distinction)',
  institution: 'Architectural Association School of Architecture, London',
  profession: 'Senior Architectural Designer',
  company: 'Vance & Aldridge Studio',
  familySummary:
    'Close-knit family based between London and Edinburgh. Father is a retired maritime arbitrator; mother runs a botanical conservatory trust. One elder brother in Zurich.',
  lifestyle: ['Architecture', 'Ceramics', 'Tennis', 'Chamber Music', 'Slow Travel'],
  diet: 'Plant-Forward',
  motherTongue: 'English',
  maritalStatus: 'Never Married',
  partnerPreferencesSummary:
    'Looking for a kind, emotionally steady partner aged 28–36 in London, Europe, or New York who values family closeness, curiosity, and lifelong partnership.',
  managedBy: 'Myself',
  email: 'elena.vance@parinay.example',
  phone: '+44 7700 900418',
  membershipTier: 'premium',
  photoUrl: ASSETS.claire,
  coverUrl: ASSETS.hero,
  verifications: ['Government ID Verified', 'Academic & Career Verified', 'Video Liveness Verified'],
  privacy: {
    profileVisibility: 'Verified Members Only',
    photoProtection: true,
    hideLastActive: false,
    allowFamilySuggestions: true,
  },
  blockedProfileIds: [],
};

export const INITIAL_ONBOARDING_DRAFT: OnboardingDraft = {
  authMethod: 'email',
  contactValue: '',
  password: '',
  managedBy: '',
  fullName: '',
  age: '',
  heightCm: '170',
  country: 'United Kingdom',
  city: '',
  maritalStatus: 'Never Married',
  motherTongue: 'English',
  education: '',
  institution: '',
  profession: '',
  company: '',
  familyValues: 'Warm & Cosmopolitan',
  familyOrigin: '',
  familyOverview: '',
  diet: 'Plant-Forward',
  drinking: 'Social',
  interests: [],
  partnerAgeRange: '28 – 36',
  partnerLocation: 'London, Europe, or New York',
  partnerValues: '',
  photoPreviewUrl: '',
  bio: '',
};

export interface MembershipPlan {
  id: MembershipTierId;
  name: string;
  subtitle: string;
  usdMonthly: number;
  accent: 'ivory' | 'gold' | 'burgundy';
  tagline: string;
  benefits: string[];
  ctaLabel: string;
}

export const MEMBERSHIP_PLANS: MembershipPlan[] = [
  {
    id: 'essential',
    name: 'Essential',
    subtitle: 'Curated Foundation',
    usdMonthly: 0,
    accent: 'ivory',
    tagline: 'A dignified beginning inside our verified global community.',
    benefits: [
      'Identity-verified member dossier & privacy controls',
      'Up to 5 curated daily recommendations',
      'Send up to 3 thoughtful interests per week',
      'Messaging unlocked upon mutual interest',
      'Basic search across global cities',
    ],
    ctaLabel: 'Continue with Essential',
  },
  {
    id: 'premium',
    name: 'Premium',
    subtitle: 'Editorial Matchmaking',
    usdMonthly: 95,
    accent: 'gold',
    tagline: 'Designed for intentional members seeking depth, discretion, and global reach.',
    benefits: [
      'Unlimited thoughtful interests & priority profile placement',
      'Full AI Match Assistant compatibility breakdowns (demo preview)',
      'Advanced 11-point international search & lifestyle filters',
      'Private photo album watermarking & selective visibility',
      'Family Connect suite with granular member permissions',
    ],
    ctaLabel: 'Select Premium Membership',
  },
  {
    id: 'elite',
    name: 'Elite',
    subtitle: 'Private Concierge Atelier',
    usdMonthly: 320,
    accent: 'burgundy',
    tagline: 'Bespoke human matchmaking paired with absolute confidentiality.',
    benefits: [
      'Dedicated Senior Relationship Director & personal briefings',
      'Off-market private dossier introductions across 40+ cities',
      'Concierge-facilitated family introductions & meeting coordination',
      'Invisible browsing mode — reveal your profile only to chosen matches',
      'Complimentary editorial portrait consultation & dossier styling',
    ],
    ctaLabel: 'Apply for Elite Atelier',
  },
];

export const MEMBERSHIP_COMPARISON_ROWS: Array<{
  feature: string;
  essential: string;
  premium: string;
  elite: string;
}> = [
  { feature: 'Identity & Career Verification', essential: 'Included', premium: 'Priority Review', elite: 'White-Glove Vetting' },
  { feature: 'Daily Curated Recommendations', essential: '5 / day', premium: 'Unlimited', elite: 'Hand-Curated Dossiers' },
  { feature: 'Advanced International Filters', essential: 'Standard', premium: 'All 11 Criteria', elite: 'Custom Concierge Search' },
  { feature: 'AI Compatibility Insights', essential: 'Summary Score', premium: 'Full Breakdown', elite: 'AI + Human Review' },
  { feature: 'Family Connect Suite', essential: '1 Member', premium: 'Up to 5 Members', elite: 'Facilitated Introductions' },
  { feature: 'Profile Discretion & Invisible Mode', essential: 'Standard Privacy', premium: 'Photo Protection', elite: 'Full Invisible Mode' },
  { feature: 'Dedicated Human Matchmaker', essential: '—', premium: 'Quarterly Check-in', elite: 'Dedicated Director' },
];

export const SUCCESS_STORIES = [
  {
    id: 'story-1',
    couple: 'Priya & Sebastian',
    cities: 'London & Zurich',
    marriedYear: 'Married in Lake Como · Illustrative Story',
    excerpt:
      '“We met across two cities and two cultures, yet our first conversation felt immediately unhurried. Having our families thoughtfully introduced through PARINAY turned a long-distance match into home.”',
  },
  {
    id: 'story-2',
    couple: 'Nadia & Dev',
    cities: 'New York & Toronto',
    marriedYear: 'Engaged in Kyoto · Illustrative Story',
    excerpt:
      '“Every profile felt intentional and authentic. Instead of endless swiping, we connected over shared values, architecture, and the kind of family life we both hoped to build.”',
  },
];

export const DEMO_TESTIMONIALS = [
  {
    id: 't1',
    quote:
      'PARINAY restored dignity to modern matchmaking. The discretion, verified depth, and calm design made every introduction feel genuinely personal.',
    author: 'Dr. Kavita Deshmukh',
    role: 'Consultant Physician · London (Fictional Demo Member)',
  },
  {
    id: 't2',
    quote:
      'As parents living in Geneva, Family Connect let us support our daughter’s journey respectfully while keeping her completely in control of her privacy.',
    author: 'Henrik & Claire Lindholm',
    role: 'Family Connect Members · Geneva (Fictional Demo Member)',
  },
  {
    id: 't3',
    quote:
      'The Elite Concierge team understood nuance no algorithm alone could capture—connecting me with someone whose family ethos matched mine effortlessly.',
    author: 'Aarav Chatterjee',
    role: 'Managing Partner · Singapore (Fictional Demo Member)',
  },
];
