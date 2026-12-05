import { collection, getDocs, onSnapshot, query } from 'firebase/firestore';
import { clampString, db, timestampToMs } from '../firebase';
import type {
  MasterDataItem,
  MasterDataMap,
  MasterDataType,
  Profile,
} from '../types/vowelle';

export const MASTER_DATA_TYPES: readonly MasterDataType[] = [
  'religion',
  'community',
  'city',
  'country',
  'mother_tongue',
  'education',
  'profession',
  'lifestyle_tag',
  'diet',
  'marital_status',
] as const;

export interface MasterDataSeedEntry {
  type: MasterDataType;
  value: string;
  sortOrder: number;
}

function buildSeedGroup(type: MasterDataType, values: string[]): MasterDataSeedEntry[] {
  return values.map((value, idx) => ({
    type,
    value,
    sortOrder: (idx + 1) * 10,
  }));
}

export const DEFAULT_MASTER_DATA_SEED: MasterDataSeedEntry[] = [
  ...buildSeedGroup('religion', [
    'Hindu',
    'Christian',
    'Catholic',
    'Muslim',
    'Sikh',
    'Jain',
    'Buddhist',
    'Parsi',
    'Jewish',
    'Intercultural',
  ]),
  ...buildSeedGroup('community', [
    'All Communities',
    'Cosmopolitan',
    'Modern',
    'Cultural',
    'Faith-Grounded',
    'Brahmin',
    'Iyer',
    'Nair',
    'Bengali',
    'Vokkaliga',
    'Jat Sikh',
    'Sunni',
    'Shwetambar',
    'Intercultural',
  ]),
  ...buildSeedGroup('city', [
    'Mumbai',
    'Bengaluru',
    'New Delhi',
    'Kochi',
    'Kolkata',
    'Ahmedabad',
    'Chennai',
    'Hyderabad',
    'Pune',
    'London',
    'Zurich',
    'Paris',
    'Milan',
    'New York',
    'Toronto',
    'Dubai',
    'Singapore',
  ]),
  ...buildSeedGroup('country', [
    'India',
    'United Kingdom',
    'United States',
    'Switzerland',
    'France',
    'Italy',
    'Canada',
    'United Arab Emirates',
    'Singapore',
    'Australia',
  ]),
  ...buildSeedGroup('mother_tongue', [
    'English',
    'Hindi',
    'Marathi',
    'Tamil',
    'Telugu',
    'Kannada',
    'Malayalam',
    'Bengali',
    'Gujarati',
    'Punjabi',
    'Urdu',
    'French',
    'German',
    'Italian',
  ]),
  ...buildSeedGroup('education', [
    'BA',
    'BTech',
    'MA',
    'MBA',
    'MArch',
    'MD',
    'LLM',
    'MS',
    'MSc',
    'MTech',
    'PhD',
    'JD',
    'DDS',
  ]),
  ...buildSeedGroup('profession', [
    'Architect',
    'Attorney',
    'Barrister',
    'Cardiologist',
    'Consultant',
    'Curator',
    'Dentist',
    'Director',
    'Doctor',
    'Economist',
    'Engineer',
    'Founder',
    'Hotelier',
    'Investor',
    'Neurosurgeon',
    'Partner',
    'Pediatric Resident',
    'Producer',
    'Product Lead',
    'Venture Capital',
  ]),
  ...buildSeedGroup('lifestyle_tag', [
    'Architecture',
    'Fine Art',
    'Classical Music',
    'Slow Travel',
    'Culinary Arts',
    'Tennis',
    'Literature',
    'Family Dinners',
    'Philanthropy',
    'Ceramics',
    'Sailing',
    'Skiing',
  ]),
  ...buildSeedGroup('diet', [
    'Vegetarian',
    'Plant-Forward',
    'Pescatarian',
    'Omnivore',
    'Jain Vegetarian',
    'Halal',
  ]),
  ...buildSeedGroup('marital_status', [
    'Never Married',
    'Divorced',
    'Widowed',
  ]),
];

function isMasterDataType(val: unknown): val is MasterDataType {
  return typeof val === 'string' && (MASTER_DATA_TYPES as readonly string[]).includes(val);
}

function mapDocToMasterDataItem(
  docId: string,
  data: Record<string, unknown>
): MasterDataItem | null {
  if (!isMasterDataType(data.type)) return null;
  const value = clampString(typeof data.value === 'string' ? data.value : '', 80);
  if (!value) return null;
  const sortNum = Number(data.sortOrder);
  const sortOrder = Number.isFinite(sortNum) ? Math.max(0, Math.min(10000, Math.round(sortNum))) : 100;
  return {
    id: docId,
    type: data.type,
    value,
    isActive: data.isActive !== false,
    sortOrder,
    isDeleted: data.isDeleted === true,
    createdAtMs: timestampToMs(data.createdAt),
    updatedAtMs: timestampToMs(data.updatedAt),
    updatedBy: typeof data.updatedBy === 'string' ? data.updatedBy : undefined,
  };
}

export function sortMasterDataItems(items: MasterDataItem[]): MasterDataItem[] {
  return [...items].sort((a, b) => {
    if (a.type !== b.type) return a.type.localeCompare(b.type);
    if (a.sortOrder !== b.sortOrder) return a.sortOrder - b.sortOrder;
    return a.value.localeCompare(b.value);
  });
}

export function createEmptyMasterDataMap(): MasterDataMap {
  return {
    religion: [],
    community: [],
    city: [],
    country: [],
    mother_tongue: [],
    education: [],
    profession: [],
    lifestyle_tag: [],
    diet: [],
    marital_status: [],
  };
}

export function buildMasterDataMap(items: MasterDataItem[]): MasterDataMap {
  const map = createEmptyMasterDataMap();
  const seen: Record<MasterDataType, Set<string>> = {
    religion: new Set(),
    community: new Set(),
    city: new Set(),
    country: new Set(),
    mother_tongue: new Set(),
    education: new Set(),
    profession: new Set(),
    lifestyle_tag: new Set(),
    diet: new Set(),
    marital_status: new Set(),
  };

  const activeItems = items
    .filter((item) => item.isActive && !item.isDeleted && item.value.trim().length > 0)
    .sort((a, b) => {
      if (a.sortOrder !== b.sortOrder) return a.sortOrder - b.sortOrder;
      return a.value.localeCompare(b.value);
    });

  for (const item of activeItems) {
    const clean = item.value.trim();
    const key = clean.toLowerCase();
    if (!seen[item.type].has(key)) {
      seen[item.type].add(key);
      map[item.type].push(clean);
    }
  }

  return map;
}

function appendUniqueValues(base: string[], extra: Array<string | undefined | null>): string[] {
  const result = [...base];
  const seen = new Set(base.map((v) => v.trim().toLowerCase()));
  for (const raw of extra) {
    const clean = (raw ?? '').trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      result.push(clean);
    }
  }
  return result;
}

export function mergeMasterDataWithProfiles(
  map: MasterDataMap,
  profiles: Profile[]
): MasterDataMap {
  const religions: string[] = [];
  const communities: string[] = [];
  const cities: string[] = [];
  const countries: string[] = [];
  const motherTongues: string[] = [];
  const educations: string[] = [];
  const professions: string[] = [];
  const lifestyleTags: string[] = [];
  const diets: string[] = [];
  const maritalStatuses: string[] = [];

  for (const p of profiles) {
    if (p.city) cities.push(p.city);
    if (p.country) countries.push(p.country);
    if (p.motherTongue) motherTongues.push(p.motherTongue);
    if (p.education) educations.push(p.education);
    if (p.profession) professions.push(p.profession);
    if (p.diet) diets.push(p.diet);
    if (p.maritalStatus) maritalStatuses.push(p.maritalStatus);
    if (Array.isArray(p.lifestyleInterests)) {
      for (const tag of p.lifestyleInterests) {
        if (tag) lifestyleTags.push(tag);
      }
    }
    if (p.religionOrHeritage) {
      const parts = p.religionOrHeritage
        .split('·')
        .map((part) => part.trim())
        .filter(Boolean);
      if (parts[0] && parts[0] !== 'Member' && parts[0] !== 'All') {
        religions.push(parts[0]);
      }
      if (parts[1]) {
        communities.push(parts[1]);
      }
    }
  }

  return {
    religion: appendUniqueValues(map.religion, religions),
    community: appendUniqueValues(map.community, communities),
    city: appendUniqueValues(map.city, cities),
    country: appendUniqueValues(map.country, countries),
    mother_tongue: appendUniqueValues(map.mother_tongue, motherTongues),
    education: appendUniqueValues(map.education, educations),
    profession: appendUniqueValues(map.profession, professions),
    lifestyle_tag: appendUniqueValues(map.lifestyle_tag, lifestyleTags),
    diet: appendUniqueValues(map.diet, diets),
    marital_status: appendUniqueValues(map.marital_status, maritalStatuses),
  };
}

export function subscribeToMasterData(
  onUpdate: (items: MasterDataItem[]) => void,
  onError?: (err: Error) => void
): () => void {
  const q = query(collection(db, 'masterData'));
  return onSnapshot(
    q,
    (snap) => {
      const items: MasterDataItem[] = [];
      snap.forEach((docSnap) => {
        const mapped = mapDocToMasterDataItem(
          docSnap.id,
          docSnap.data() as Record<string, unknown>
        );
        if (mapped) items.push(mapped);
      });
      onUpdate(sortMasterDataItems(items));
    },
    (err) => {
      console.warn('Master data subscription error:', err);
      onError?.(err instanceof Error ? err : new Error(String(err)));
    }
  );
}

export async function fetchMasterData(): Promise<MasterDataItem[]> {
  const snap = await getDocs(collection(db, 'masterData'));
  const items: MasterDataItem[] = [];
  snap.forEach((docSnap) => {
    const mapped = mapDocToMasterDataItem(
      docSnap.id,
      docSnap.data() as Record<string, unknown>
    );
    if (mapped) items.push(mapped);
  });
  return sortMasterDataItems(items);
}
