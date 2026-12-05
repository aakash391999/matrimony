import type {
  AppNotification,
  ChatConversation,
  FamilyIntroRequest,
  FamilyMember,
  InterestStatus,
  MembershipTierId,
  OnboardingDraft,
  Profile,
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

export const DEMO_PROFILES: Profile[] = [
  {
    id: 'ananya-rao',
    name: 'Ananya Rao',
    age: 29,
    heightCm: 168,
    city: 'London',
    country: 'United Kingdom',
    profession: 'Curator of Contemporary Art',
    company: 'Mayfair Cultural Foundation',
    education: 'MA History of Art',
    institution: 'Courtauld Institute of Art',
    maritalStatus: 'Never Married',
    motherTongue: 'Hindi',
    languages: ['English', 'Hindi', 'French'],
    religionOrHeritage: 'Hindu · Cosmopolitan',
    diet: 'Vegetarian',
    smoking: 'Non-smoker',
    drinking: 'Social',
    verified: true,
    verificationLevel: 'Identity & Career Verified',
    recentlyActive: true,
    lastActiveLabel: 'Active 14m ago',
    isNew: true,
    isFeatured: true,
    compatibilityScore: 95,
    shortBio:
      'Museum curator splitting time between South Kensington galleries and sunlit walks in Kyoto. Seeking a warm, thoughtful partner who values family traditions and quiet Sunday mornings.',
    aboutFull:
      'Born in Mumbai and educated in London and Paris, I curate international exhibitions focusing on architectural craft and South Asian modernism. Outside the gallery, I find joy in hosting intimate dinners for family, learning ceramic wheel-throwing, and reading literary fiction over Darjeeling tea. I am looking for a lifelong partner who combines emotional steadiness with curiosity about the world.',
    managedBy: 'Myself',
    familyDetails: {
      structure: 'Close-knit nuclear family',
      fatherOccupation: 'Senior Interventional Cardiologist, Mumbai',
      motherOccupation: 'Principal Residential Architect',
      siblings: 'One younger brother (Product Lead in Zurich)',
      familyValues: 'Warm, progressive, rooted in Indian hospitality',
      familyOrigin: 'Mumbai & London',
    },
    lifestyleInterests: ['Architecture', 'Ceramics', 'Chamber Music', 'Slow Travel', 'Botanical Gardens'],
    futureGoals:
      'Establishing a warm, welcoming home in London or Europe, raising a family grounded in empathy and cultural fluency, and continuing meaningful creative work.',
    partnerPreferences: {
      ageRange: '28 – 36 years',
      locationPreference: 'London, Western Europe, or New York',
      educationPreference: 'Postgraduate or equivalent depth in chosen craft',
      values: 'Emotional maturity, loyalty to family, intellectual warmth, and humor',
    },
    whyMatches: [
      'Both prioritize warm, unhurried family gatherings and international cultural life.',
      'Aligned preference for London / European home base with openness to global travel.',
      'Shared aesthetic appreciation for architecture, design, and quiet weekend rituals.',
    ],
    sharedInterests: ['Architecture', 'Slow Travel', 'Fine Art', 'Hosting Dinners'],
    compatibilityBreakdown: [
      { label: 'Core Life Values', score: 97, note: 'Strong alignment on commitment, loyalty, and family involvement.' },
      { label: 'Lifestyle Rhythm', score: 94, note: 'Balanced social calendar, cultural pursuits, and peaceful home life.' },
      { label: 'Family Vision', score: 96, note: 'Mutual desire for close family ties across borders.' },
      { label: 'Intellectual & Career', score: 93, note: 'Both value purposeful careers without sacrificing presence at home.' },
    ],
    conversationSuggestions: [
      'Which recent exhibition or architectural space stayed with you long after visiting?',
      'If you could design a quiet Sunday morning in London, what would it include?',
      'What family tradition from Mumbai do you most hope to carry forward?',
    ],
    gallery: [
      {
        id: 'ananya-1',
        src: ASSETS.ananya,
        caption: 'Morning light at the conservatory studio',
        location: 'South Kensington, London',
      },
      {
        id: 'ananya-2',
        caption: 'Private Family Album · Available after mutual match',
        location: 'Udaipur & Lake Como',
        isPrivatePlaceholder: true,
      },
    ],
    monogram: 'AR',
  },
  {
    id: 'julian-lindner',
    name: 'Julian Lindner',
    age: 33,
    heightCm: 185,
    city: 'Zurich',
    country: 'Switzerland',
    profession: 'Managing Director, Sustainable Infrastructure',
    company: 'Helvetia Capital Partners',
    education: 'MBA Finance & Strategy',
    institution: 'INSEAD Fontainebleau',
    maritalStatus: 'Never Married',
    motherTongue: 'German',
    languages: ['German', 'English', 'French', 'Italian'],
    religionOrHeritage: 'Christian · Cultural',
    diet: 'Omnivore',
    smoking: 'Non-smoker',
    drinking: 'Wine Enthusiast',
    verified: true,
    verificationLevel: 'Concierge Vetted',
    recentlyActive: true,
    lastActiveLabel: 'Active 35m ago',
    isNew: false,
    isFeatured: true,
    compatibilityScore: 93,
    shortBio:
      'Renewable energy investor based on Lake Zurich. Alpine skier, classical cello listener, and devoted uncle looking for a grounded partner to build a meaningful chapter.',
    aboutFull:
      'I lead clean-energy infrastructure investments across Europe, work that keeps me engaged with both engineering and long-term stewardship. Away from work, I spend weekends sailing on Lake Zurich, hiking in Engadin, or cooking Northern Italian recipes for visiting friends and my parents. I value calm communication, mutual respect, and building a lasting home filled with laughter.',
    managedBy: 'Myself',
    familyDetails: {
      structure: 'Close-knit multi-generational family',
      fatherOccupation: 'Emeritus Professor of Economics, ETH Zurich',
      motherOccupation: 'Former Chamber Pianist & Arts Patron',
      siblings: 'One elder sister (Pediatrician in Geneva, two children)',
      familyValues: 'Understated elegance, intellectual rigor, deep loyalty',
      familyOrigin: 'Zurich & Basel, Switzerland',
    },
    lifestyleInterests: ['Alpine Skiing', 'Sailing', 'Architecture', 'Classical Music', 'Culinary Arts'],
    futureGoals:
      'Creating a serene, loving household in Zurich or London where both partners thrive professionally and raise curious, kind children.',
    partnerPreferences: {
      ageRange: '26 – 34 years',
      locationPreference: 'Switzerland, United Kingdom, or Western Europe',
      educationPreference: 'University or Postgraduate degree',
      values: 'Kindness, emotional clarity, love for nature and family life',
    },
    whyMatches: [
      'Complementary temperaments with shared commitment to deliberate, unhurried courtship.',
      'Strong overlap in European city living, architecture, and family-centered weekends.',
      'Both seek an equal partnership rooted in mutual admiration and long-term stability.',
    ],
    sharedInterests: ['Architecture', 'Classical Music', 'Travel', 'Culinary Arts'],
    compatibilityBreakdown: [
      { label: 'Core Life Values', score: 95, note: 'Shared emphasis on fidelity, calm dialogue, and integrity.' },
      { label: 'Lifestyle Rhythm', score: 91, note: 'Active outdoor weekends paired with quiet evenings.' },
      { label: 'Family Vision', score: 94, note: 'Both value multi-generational warmth and respect.' },
      { label: 'Intellectual & Career', score: 92, note: 'High mutual respect for purposeful leadership.' },
    ],
    conversationSuggestions: [
      'What is your favorite quiet valley or lake spot in Switzerland when you want to unwind?',
      'Which Northern Italian dish has become your signature for family dinners?',
      'What did your year at INSEAD teach you beyond finance?',
    ],
    gallery: [
      {
        id: 'julian-1',
        src: ASSETS.julian,
        caption: 'Afternoon overlooking Lake Zurich',
        location: 'Seefeld, Zurich',
      },
      {
        id: 'julian-2',
        caption: 'Engadin Winter Retreat · Private Gallery',
        location: 'St. Moritz, Switzerland',
        isPrivatePlaceholder: true,
      },
    ],
    monogram: 'JL',
  },
  {
    id: 'claire-beaumont',
    name: 'Claire Beaumont-Chen',
    age: 31,
    heightCm: 170,
    city: 'Paris',
    country: 'France',
    profession: 'Founding Partner, Architectural Interiors',
    company: 'Atelier Beaumont',
    education: 'MArch Architecture',
    institution: 'École Spéciale d’Architecture & Columbia GSAPP',
    maritalStatus: 'Never Married',
    motherTongue: 'French',
    languages: ['French', 'English', 'Mandarin'],
    religionOrHeritage: 'Intercultural · Secular',
    diet: 'Pescatarian',
    smoking: 'Non-smoker',
    drinking: 'Wine Enthusiast',
    verified: true,
    verificationLevel: 'Identity & Career Verified',
    recentlyActive: true,
    lastActiveLabel: 'Active 1h ago',
    isNew: true,
    isFeatured: true,
    compatibilityScore: 91,
    shortBio:
      'Franco-Taiwanese architect restoring heritage residences in Paris and Kyoto. Drawn to sincerity, dry wit, and someone excited to build a thoughtful life together.',
    aboutFull:
      'Growing up between Paris and Taipei gave me a deep respect for craft, hospitality, and bridging cultures gracefully. I founded my boutique architectural studio four years ago and love projects that honor natural stone, daylight, and longevity. When I step away from blueprints, you will find me at morning flower markets in the 7th arrondissement, playing tennis, or visiting my parents in Provence.',
    managedBy: 'Myself',
    familyDetails: {
      structure: 'Warm bicultural family',
      fatherOccupation: 'Restaurateur & Vineyard Owner, Provence',
      motherOccupation: 'Art Historian & Translator',
      siblings: 'Only child with close extended family in Taipei and Lyon',
      familyValues: 'Respectful, cosmopolitan, deeply appreciative of shared meals',
      familyOrigin: 'Paris, Provence & Taipei',
    },
    lifestyleInterests: ['Heritage Restoration', 'Tennis', 'Botanical Markets', 'Modern Literature', 'Oolong Tea'],
    futureGoals:
      'Nurturing a partnership that celebrates both cultures, raising children who speak multiple languages, and balancing studio work with long summer months with family.',
    partnerPreferences: {
      ageRange: '30 – 38 years',
      locationPreference: 'Paris, London, Geneva, or New York',
      educationPreference: 'Graduate degree preferred',
      values: 'Sincerity, curiosity, gentleness, and long-term devotion',
    },
    whyMatches: [
      'Deep shared sensibility around craft, design, and intercultural family traditions.',
      'Similar career stage with flexibility to travel between European capitals.',
      'Shared enthusiasm for tennis, quiet mornings, and hosting close friends.',
    ],
    sharedInterests: ['Architecture', 'Tennis', 'Literature', 'Fine Tea'],
    compatibilityBreakdown: [
      { label: 'Core Life Values', score: 93, note: 'Strong alignment on mutual devotion and cultural openness.' },
      { label: 'Lifestyle Rhythm', score: 92, note: 'Refined, unhurried pace with active mornings.' },
      { label: 'Family Vision', score: 90, note: 'Welcoming of close parental involvement and family rituals.' },
      { label: 'Intellectual & Career', score: 91, note: 'Creative leadership paired with grounded practicality.' },
    ],
    conversationSuggestions: [
      'What makes a historic space feel genuinely alive rather than preserved like a museum?',
      'Which dish from your family’s Provence table vs. Taipei kitchen feels most like home?',
      'Have you read a novel this year that you immediately recommended to someone you love?',
    ],
    gallery: [
      {
        id: 'claire-1',
        src: ASSETS.claire,
        caption: 'Morning sun on Rue de l’Université',
        location: '7th Arrondissement, Paris',
      },
      {
        id: 'claire-2',
        caption: 'Provence Summer Table · Private Gallery',
        location: 'Luberon, France',
        isPrivatePlaceholder: true,
      },
    ],
    monogram: 'CB',
  },
  {
    id: 'rohan-mehta',
    name: 'Rohan Mehta',
    age: 32,
    heightCm: 181,
    city: 'New York',
    country: 'United States',
    profession: 'Attending Neurosurgeon & Clinical Researcher',
    company: 'Weill Cornell Medicine',
    education: 'MD, MPhil Neuroscience',
    institution: 'Harvard Medical School & University of Cambridge',
    maritalStatus: 'Never Married',
    motherTongue: 'Gujarati',
    languages: ['English', 'Gujarati', 'Hindi'],
    religionOrHeritage: 'Hindu · Modern',
    diet: 'Plant-Forward',
    smoking: 'Non-smoker',
    drinking: 'Social',
    verified: true,
    verificationLevel: 'Concierge Vetted',
    recentlyActive: true,
    lastActiveLabel: 'Active 22m ago',
    isNew: false,
    isFeatured: true,
    compatibilityScore: 96,
    shortBio:
      'Academic physician in Manhattan who unwinds with jazz vinyl, architectural history, and weekend trips upstate. Looking for a compassionate, articulate partner for life.',
    aboutFull:
      'Medicine taught me patience, presence, and how precious quiet ordinary days truly are. After years in Boston and Cambridge, I now live on the Upper West Side where I split my week between surgical care and mentoring medical fellows. My parents live in New Jersey and we still gather every other Sunday. I am hoping to meet a partner with warmth, independent passions, and a shared desire to build a joyful family.',
    managedBy: 'Myself',
    familyDetails: {
      structure: 'Close-knit family with strong community roots',
      fatherOccupation: 'Founder, Precision Medical Devices',
      motherOccupation: 'Philanthropy Advisor & Classical Vocalist',
      siblings: 'One elder sister (Corporate Counsel in London)',
      familyValues: 'Service-minded, warm, celebratory of both heritage and modernity',
      familyOrigin: 'Ahmedabad & New York',
    },
    lifestyleInterests: ['Jazz Vinyl', 'Running Central Park', 'Architectural History', 'Cooking', 'Philanthropy'],
    futureGoals:
      'Building a deeply supportive marriage in New York or London, starting a family in the coming years, and staying closely connected with both sets of parents.',
    partnerPreferences: {
      ageRange: '27 – 34 years',
      locationPreference: 'New York, Boston, London, or open to relocation',
      educationPreference: 'Postgraduate or established creative/professional path',
      values: 'Compassion, intellectual depth, family warmth, and quiet confidence',
    },
    whyMatches: [
      'Exceptional alignment on family closeness, long-term marriage readiness, and emotional poise.',
      'Shared transatlantic ties between New York and London.',
      'Both prioritize calm communication and intellectual companionship.',
    ],
    sharedInterests: ['Architectural History', 'Family Dinners', 'Philanthropy', 'Literature'],
    compatibilityBreakdown: [
      { label: 'Core Life Values', score: 98, note: 'Remarkable congruence on kindness, loyalty, and family stewardship.' },
      { label: 'Lifestyle Rhythm', score: 94, note: 'Structured weekdays balanced with restorative cultural weekends.' },
      { label: 'Family Vision', score: 97, note: 'Both deeply value regular multi-generational gatherings.' },
      { label: 'Intellectual & Career', score: 95, note: 'Mutual appreciation for dedication and service.' },
    ],
    conversationSuggestions: [
      'Which jazz record is always on your turntable after a long week at the hospital?',
      'What part of Cambridge do you miss most when walking through Manhattan?',
      'What is your favorite family ritual during Sunday dinners in New Jersey?',
    ],
    gallery: [
      {
        id: 'rohan-1',
        src: ASSETS.rohan,
        caption: 'Quiet afternoon in the reading room',
        location: 'Upper West Side, New York',
      },
      {
        id: 'rohan-2',
        caption: 'Hudson Valley Autumn · Private Gallery',
        location: 'Hudson Valley, New York',
        isPrivatePlaceholder: true,
      },
    ],
    monogram: 'RM',
  },
  {
    id: 'amara-okafor',
    name: 'Amara Okafor',
    age: 28,
    heightCm: 173,
    city: 'London',
    country: 'United Kingdom',
    profession: 'International Arbitration Barrister',
    company: 'Temple Chambers London',
    education: 'LLM International Law',
    institution: 'University of Oxford',
    maritalStatus: 'Never Married',
    motherTongue: 'English',
    languages: ['English', 'Yoruba', 'French'],
    religionOrHeritage: 'Christian · Devoted',
    diet: 'Omnivore',
    smoking: 'Non-smoker',
    drinking: 'Social',
    verified: true,
    verificationLevel: 'Identity & Career Verified',
    recentlyActive: false,
    lastActiveLabel: 'Active 5h ago',
    isNew: true,
    isFeatured: false,
    compatibilityScore: 90,
    shortBio:
      'Oxford-trained barrister in London with a love for Georgian architecture, choral evensong, and long coastal walks in Cornwall. Ready for a committed, joyful partnership.',
    aboutFull:
      'I practise international commercial arbitration in London and occasionally argue cases in Geneva and Singapore. While my work demands precision, my personal life is warm, unhurried, and centered on faith, family, and close friendships. I love baking spiced plum tarts, visiting country house libraries, and mentoring young law graduates. I value a partner who leads with kindness, steadiness, and genuine humor.',
    managedBy: 'Myself',
    familyDetails: {
      structure: 'Warm, accomplished Anglo-Nigerian family',
      fatherOccupation: 'Consultant Orthopedic Surgeon',
      motherOccupation: 'Senior University Lecturer in Literature',
      siblings: 'Two brothers (Architect in London, Investment Director in Dubai)',
      familyValues: 'Faith-grounded, generous, deeply supportive',
      familyOrigin: 'Bath, London & Lagos',
    },
    lifestyleInterests: ['Georgian Architecture', 'Baking', 'Choral Music', 'Coastal Walks', 'Mentoring'],
    futureGoals:
      'Building a loving, hospitable home in London or the English countryside while continuing meaningful legal advocacy and family travel.',
    partnerPreferences: {
      ageRange: '28 – 36 years',
      locationPreference: 'London, United Kingdom, or Europe',
      educationPreference: 'University degree or higher',
      values: 'Integrity, faith or strong ethical grounding, warmth, and humor',
    },
    whyMatches: [
      'Shared London base and appreciation for historic architecture and refined hospitality.',
      'Strong alignment on family cohesion and purposeful career balance.',
      'Similar desire for intentional, dignified courtship leading to marriage.',
    ],
    sharedInterests: ['Architecture', 'Literature', 'Hospitality', 'Classical Music'],
    compatibilityBreakdown: [
      { label: 'Core Life Values', score: 92, note: 'Aligned on honesty, generosity, and lifelong commitment.' },
      { label: 'Lifestyle Rhythm', score: 89, note: 'Graceful blend of London culture and countryside weekends.' },
      { label: 'Family Vision', score: 91, note: 'Both cherish active sibling and parental relationships.' },
      { label: 'Intellectual & Career', score: 90, note: 'Stimulating dialogue and mutual professional encouragement.' },
    ],
    conversationSuggestions: [
      'Which stretch of the Cornish coast would you recommend for an autumn walk?',
      'What has been the most rewarding part of mentoring young barristers in London?',
      'Is there a literary work your mother introduced you to that shaped how you view life?',
    ],
    gallery: [
      {
        id: 'amara-1',
        src: ASSETS.amara,
        caption: 'Sunday afternoon in Bath',
        location: 'Bath & London, United Kingdom',
      },
      {
        id: 'amara-2',
        caption: 'Cornwall Coastline · Private Gallery',
        location: 'Cornwall, United Kingdom',
        isPrivatePlaceholder: true,
      },
    ],
    monogram: 'AO',
  },
  {
    id: 'matteo-conti',
    name: 'Matteo Conti',
    age: 35,
    heightCm: 183,
    city: 'Milan',
    country: 'Italy',
    profession: 'Creative Director, Heritage Textiles',
    company: 'Casa Conti Como',
    education: 'MSc Luxury Brand Management',
    institution: 'Bocconi University',
    maritalStatus: 'Never Married',
    motherTongue: 'Italian',
    languages: ['Italian', 'English', 'French'],
    religionOrHeritage: 'Catholic · Cultural',
    diet: 'Omnivore',
    smoking: 'Non-smoker',
    drinking: 'Wine Enthusiast',
    verified: true,
    verificationLevel: 'Concierge Vetted',
    recentlyActive: true,
    lastActiveLabel: 'Active 48m ago',
    isNew: true,
    isFeatured: false,
    compatibilityScore: 89,
    shortBio:
      'Third-generation silk & wool atelier director dividing weeks between Milan and Lake Como. Private photography profile — unlocked immediately upon mutual interest.',
    aboutFull:
      'I oversee design and international partnerships for my family’s textile mill near Lake Como. Because of public-facing family work, I maintain a private photo gallery on PARINAY until mutual interest is established. I cherish long lunches under olive trees, opera at La Scala, vintage sailing boats, and building a marriage defined by tenderness, loyalty, and shared adventure.',
    managedBy: 'Parent',
    familyDetails: {
      structure: 'Heritage family enterprise',
      fatherOccupation: 'Chairman, Casa Conti Textiles',
      motherOccupation: 'Botanical Preservation Patron',
      siblings: 'One younger sister (Curator in Florence)',
      familyValues: 'Stewardship, discretion, warmth, and timeless tradition',
      familyOrigin: 'Milan & Lake Como, Italy',
    },
    lifestyleInterests: ['Opera', 'Heritage Craft', 'Sailing', 'Art Collecting', 'Espresso Rituals'],
    futureGoals:
      'Continuing our family craft sustainably while raising a grounded, joyful family between Milan and Lake Como.',
    partnerPreferences: {
      ageRange: '27 – 35 years',
      locationPreference: 'Europe or open to Milan / Lake Como',
      educationPreference: 'University degree or creative distinction',
      values: 'Discretion, warmth, curiosity, and devotion to family',
    },
    whyMatches: [
      'Shared devotion to architectural craft, heritage quality, and unhurried European living.',
      'High regard for privacy and thoughtful family introductions.',
      'Aligned long-term horizon centered on marriage and shared stewardship.',
    ],
    sharedInterests: ['Heritage Craft', 'Architecture', 'Travel', 'Fine Dining'],
    compatibilityBreakdown: [
      { label: 'Core Life Values', score: 91, note: 'Strong respect for discretion, loyalty, and heritage.' },
      { label: 'Lifestyle Rhythm', score: 88, note: 'Refined artistic lifestyle with close family anchors.' },
      { label: 'Family Vision', score: 90, note: 'Family-involved introduction process welcomed.' },
      { label: 'Intellectual & Career', score: 87, note: 'Creative stewardship and international perspective.' },
    ],
    conversationSuggestions: [
      'What draws you most to preserving heritage textile techniques in a fast-moving world?',
      'Which season on Lake Como feels most special to you?',
      'What performance at La Scala would you recommend to a first-time visitor?',
    ],
    gallery: [
      {
        id: 'matteo-1',
        caption: 'Private Portrait · Unlocked upon mutual match',
        location: 'Brera, Milan',
        isPrivatePlaceholder: true,
      },
      {
        id: 'matteo-2',
        caption: 'Lake Como Atelier · Unlocked upon mutual match',
        location: 'Como, Italy',
        isPrivatePlaceholder: true,
      },
    ],
    monogram: 'MC',
    privateGallery: true,
  },
];

export const INITIAL_INTEREST_MAP: Record<string, InterestStatus> = {
  'rohan-mehta': 'mutual',
  'ananya-rao': 'mutual',
  'julian-lindner': 'received',
  'claire-beaumont': 'sent',
  'amara-okafor': 'none',
  'matteo-conti': 'none',
};

export const INITIAL_SHORTLIST_IDS: string[] = ['ananya-rao', 'julian-lindner', 'claire-beaumont'];

export const INITIAL_CONVERSATIONS: ChatConversation[] = [
  {
    id: 'conv-rohan',
    profileId: 'rohan-mehta',
    unreadCount: 2,
    isOnline: true,
    messages: [
      {
        id: 'm1',
        senderId: 'rohan-mehta',
        text: 'Good evening! Thank you for accepting my interest. I noticed we both love architectural history and have strong ties to London.',
        timestamp: 'Yesterday · 7:15 PM',
        type: 'text',
      },
      {
        id: 'm2',
        senderId: 'me',
        text: 'Good evening Rohan — lovely to connect with you. Your time in Cambridge and work in New York really stood out to me.',
        timestamp: 'Yesterday · 8:02 PM',
        type: 'text',
      },
      {
        id: 'm3',
        senderId: 'rohan-mehta',
        text: 'I am actually visiting London next month to see my sister. Would you be open to a quiet coffee in Marylebone, or a video call beforehand?',
        timestamp: 'Today · 6:40 PM',
        type: 'text',
      },
      {
        id: 'm4',
        senderId: 'rohan-mehta',
        text: 'No rush at all — whenever your week slows down.',
        timestamp: 'Today · 6:42 PM',
        type: 'text',
      },
    ],
  },
  {
    id: 'conv-ananya',
    profileId: 'ananya-rao',
    unreadCount: 1,
    isOnline: true,
    messages: [
      {
        id: 'm5',
        senderId: 'ananya-rao',
        text: 'Delighted that we matched on PARINAY. I loved reading about your approach to quiet residential spaces and family dinners.',
        timestamp: 'Today · 2:10 PM',
        type: 'text',
      },
      {
        id: 'm6',
        senderId: 'me',
        text: 'Thank you Ananya! Your curatorial work around South Asian modernism sounds deeply inspiring.',
        timestamp: 'Today · 3:05 PM',
        type: 'text',
      },
      {
        id: 'm7',
        senderId: 'ananya-rao',
        text: 'I would love to share a few thoughts on the upcoming architecture pavilion opening in Kensington.',
        timestamp: 'Today · 5:22 PM',
        type: 'text',
      },
    ],
  },
];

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

export const INITIAL_FAMILY_MEMBERS: FamilyMember[] = [
  {
    id: 'fam-1',
    name: 'Margaret Vance',
    relationship: 'Mother',
    contact: 'margaret.vance@example.com',
    status: 'Active',
    permissions: {
      viewShortlist: true,
      viewFullProfiles: true,
      suggestMatches: true,
      joinIntroductions: true,
    },
  },
  {
    id: 'fam-2',
    name: 'Oliver Vance',
    relationship: 'Brother',
    contact: '+41 79 555 0142',
    status: 'Active',
    permissions: {
      viewShortlist: true,
      viewFullProfiles: false,
      suggestMatches: true,
      joinIntroductions: false,
    },
  },
];

export const INITIAL_FAMILY_INTROS: FamilyIntroRequest[] = [
  {
    id: 'intro-1',
    profileId: 'rohan-mehta',
    requestedBy: 'Rohan’s Parents (Dr. & Mrs. Mehta)',
    proposedDate: 'Sunday, December 14',
    proposedTime: '4:00 PM GMT / 11:00 AM EST',
    format: 'Private Video Tea',
    status: 'Pending',
    sharedFields: ['First Name & City', 'Education & Career Summary', 'Family Overview'],
    note: 'We would be honored to say hello briefly alongside Rohan and Elena before Rohan visits London.',
  },
];

export const INITIAL_NOTIFICATIONS: AppNotification[] = [
  {
    id: 'notif-1',
    title: 'New Interest Received',
    body: 'Julian Lindner (Zurich) expressed thoughtful interest in your profile.',
    timestamp: '35m ago',
    read: false,
    targetTab: 'matches',
    targetProfileId: 'julian-lindner',
  },
  {
    id: 'notif-2',
    title: 'New Message from Rohan Mehta',
    body: '“Would you be open to a quiet coffee in Marylebone next month?”',
    timestamp: '1h ago',
    read: false,
    targetTab: 'chats',
  },
  {
    id: 'notif-3',
    title: 'Family Introduction Proposed',
    body: 'Dr. & Mrs. Mehta proposed a Private Video Tea for Sunday, Dec 14.',
    timestamp: '3h ago',
    read: true,
    targetTab: 'profile',
  },
];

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
