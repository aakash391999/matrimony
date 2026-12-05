import { initializeApp } from 'firebase/app';
import {
  createUserWithEmailAndPassword,
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User as FirebaseUser,
} from 'firebase/auth';
import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  getDocsFromServer,
  getFirestore,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  getDownloadURL,
  getStorage,
  ref,
  uploadBytes,
} from 'firebase/storage';
import firebaseConfig from '../firebase-applet-config.json';
import type {
  AccountStatus,
  AdminMemberRecord,
  ChatConversation,
  ChatMessage,
  FamilyIntroRequest,
  FamilyMember,
  InterestRecord,
  InterestStatus,
  MembershipTierId,
  PhotoModerationStatus,
  Profile,
  UserProfile,
  UserRole,
  VerificationStatus,
} from './types/vowelle';

const app = initializeApp(firebaseConfig);
export const db = firebaseConfig.firestoreDatabaseId
  ? getFirestore(app, firebaseConfig.firestoreDatabaseId)
  : getFirestore(app);
export const auth = getAuth(app);
export const storage = getStorage(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | null | undefined;
    providerInfo: Array<{
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }>;
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData.map((provider) => ({
          providerId: provider.providerId,
          displayName: provider.displayName,
          email: provider.email,
          photoUrl: provider.photoURL,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  if (typeof window === 'undefined') return;
  try {
    await getDocsFromServer(query(collection(db, 'publicProfiles'), limit(1)));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

export function subscribeToAuthChanges(callback: (user: FirebaseUser | null) => void) {
  return onAuthStateChanged(auth, callback);
}

export async function signInWithGoogle(): Promise<FirebaseUser> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signUpWithEmailPassword(
  email: string,
  password: string,
  fullName: string
): Promise<FirebaseUser> {
  const result = await createUserWithEmailAndPassword(auth, email.trim(), password);
  const trimmedName = fullName.trim();
  if (trimmedName) {
    await updateProfile(result.user, { displayName: trimmedName });
  }
  return result.user;
}

export async function signInWithEmailPassword(
  email: string,
  password: string
): Promise<FirebaseUser> {
  const result = await signInWithEmailAndPassword(auth, email.trim(), password);
  return result.user;
}

export function formatFirebaseAuthError(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code ?? '')
      : '';
  const raw = err instanceof Error ? err.message : String(err ?? '');

  if (code === 'auth/operation-not-allowed' || raw.includes('operation-not-allowed')) {
    return 'Email/Password sign-in is not enabled in Firebase Authentication yet. Enable it in Firebase Console or use Google Sign-In.';
  }
  if (code === 'auth/user-disabled' || raw.includes('user-disabled')) {
    return 'This account has been disabled. Please contact PARINAY Member Care for assistance.';
  }
  if (
    code === 'auth/invalid-credential' ||
    code === 'auth/invalid-login-credentials' ||
    code === 'auth/user-not-found' ||
    code === 'auth/wrong-password' ||
    raw.includes('invalid-credential') ||
    raw.includes('wrong-password')
  ) {
    return 'Incorrect email or password, or this account is not registered yet. Use Quick Registration to create an account.';
  }
  if (code === 'auth/missing-password' || raw.includes('missing-password')) {
    return 'Please enter your password to continue.';
  }
  if (code === 'auth/email-already-in-use' || raw.includes('email-already-in-use')) {
    return 'An account with this email already exists. Please sign in instead.';
  }
  if (
    code === 'auth/account-exists-with-different-credential' ||
    raw.includes('account-exists-with-different-credential')
  ) {
    return 'An account already exists with this email using a different sign-in method. Please sign in with that method.';
  }
  if (code === 'auth/weak-password' || raw.includes('weak-password')) {
    return 'Password is too weak. Please use at least 6 characters.';
  }
  if (code === 'auth/invalid-email' || raw.includes('invalid-email')) {
    return 'Please enter a valid email address.';
  }
  if (code === 'auth/too-many-requests' || raw.includes('too-many-requests')) {
    return 'Too many failed attempts. Please wait a few minutes and try again.';
  }
  if (code === 'auth/requires-recent-login' || raw.includes('requires-recent-login')) {
    return 'For your security, please sign out and sign in again before completing this action.';
  }
  if (code === 'auth/popup-blocked' || raw.includes('popup-blocked')) {
    return 'Sign-in popup was blocked by your browser. Please allow popups for this site and try again.';
  }
  if (code === 'auth/cancelled-popup-request' || raw.includes('cancelled-popup-request')) {
    return 'Another sign-in request was already in progress. Please try again.';
  }
  if (code === 'auth/popup-closed-by-user' || raw.includes('popup-closed-by-user')) {
    return 'Google sign-in window was closed before completing.';
  }
  if (code === 'auth/unauthorized-domain' || raw.includes('unauthorized-domain')) {
    return 'This domain is not authorized in Firebase Authentication settings.';
  }
  if (code === 'auth/network-request-failed' || raw.includes('network-request-failed')) {
    return 'Network error while connecting to Firebase. Please check your internet connection.';
  }

  return raw.replace(/^Firebase:\s*/i, '') || 'Authentication failed. Please try again.';
}

export async function signOutFromFirebase(): Promise<void> {
  await signOut(auth);
}

const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export async function uploadProfilePhotoToStorage(
  uid: string,
  file: File
): Promise<string> {
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    throw new Error('Please select a JPEG, PNG, or WebP image.');
  }
  if (file.size > MAX_IMAGE_BYTES) {
    throw new Error('Image must be 5 MB or smaller.');
  }

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 64) || 'portrait.jpg';
  const storageRef = ref(storage, `profiles/${uid}/${Date.now()}-${safeName}`);
  await uploadBytes(storageRef, file, { contentType: file.type });
  return getDownloadURL(storageRef);
}

export function clampString(value: string | undefined | null, maxLen: number): string {
  return (value ?? '').trim().slice(0, maxLen);
}

function clampNumber(value: number | undefined, min: number, max: number, fallback: number): number {
  const num = Number(value);
  if (Number.isNaN(num)) return fallback;
  return Math.min(max, Math.max(min, Math.round(num)));
}

function sanitizePhotoUrlForFirestore(url: string | undefined): string {
  if (!url) return '';
  if (url.startsWith('data:')) return '';
  return url.trim().slice(0, 500);
}

export function sanitizeMembershipTier(tier: MembershipTierId | undefined): MembershipTierId {
  if (tier === 'premium' || tier === 'elite' || tier === 'essential') return tier;
  return 'essential';
}

function sanitizeManagedBy(
  val: UserProfile['managedBy'] | undefined
): UserProfile['managedBy'] {
  if (val === 'Parent' || val === 'Sibling' || val === 'Guardian') return val;
  return 'Myself';
}

function sanitizeLookingFor(val: UserProfile['lookingFor'] | undefined): 'Bride' | 'Groom' {
  return val === 'Groom' ? 'Groom' : 'Bride';
}

function sanitizeVisibility(
  val: UserProfile['privacy']['profileVisibility'] | undefined
): UserProfile['privacy']['profileVisibility'] {
  if (val === 'Mutual Matches Only' || val === 'All Members') return val;
  return 'Verified Members Only';
}

export function sanitizeUserRole(role: unknown): UserRole {
  if (
    role === 'moderator' ||
    role === 'concierge' ||
    role === 'admin' ||
    role === 'superadmin' ||
    role === 'member'
  ) {
    return role;
  }
  return 'member';
}

function sanitizeAccountStatus(status: unknown, fallback: AccountStatus = 'active'): AccountStatus {
  if (
    status === 'active' ||
    status === 'pending_verification' ||
    status === 'suspended' ||
    status === 'banned'
  ) {
    return status;
  }
  return fallback;
}

function resolveVerificationStatusFromDoc(data: {
  verificationStatus?: unknown;
  isVerified?: unknown;
  verifications?: string[];
}): VerificationStatus {
  if (
    data.verificationStatus === 'unverified' ||
    data.verificationStatus === 'pending' ||
    data.verificationStatus === 'verified' ||
    data.verificationStatus === 'rejected'
  ) {
    return data.verificationStatus;
  }
  if (data.isVerified === true || (data.verifications?.length ?? 0) >= 2) {
    return 'verified';
  }
  return 'pending';
}

export function resolvePhotoModerationStatus(data: {
  photoModerationStatus?: unknown;
  photoUrl?: unknown;
}): PhotoModerationStatus {
  if (
    data.photoModerationStatus === 'pending' ||
    data.photoModerationStatus === 'approved' ||
    data.photoModerationStatus === 'rejected'
  ) {
    return data.photoModerationStatus;
  }
  if (typeof data.photoUrl === 'string' && data.photoUrl.trim().length > 0) {
    return 'approved';
  }
  return 'approved';
}

export function timestampToMs(ts?: unknown): number {
  if (!ts) return 0;
  try {
    if (typeof ts === 'number') {
      return Number.isFinite(ts) ? ts : 0;
    }
    if (ts instanceof Date) {
      const ms = ts.getTime();
      return Number.isNaN(ms) ? 0 : ms;
    }
    if (typeof ts === 'string') {
      const ms = new Date(ts).getTime();
      return Number.isNaN(ms) ? 0 : ms;
    }
    if (typeof ts === 'object') {
      const maybeTs = ts as {
        toMillis?: () => number;
        toDate?: () => Date;
        seconds?: number;
        nanoseconds?: number;
      };
      if (typeof maybeTs.toMillis === 'function') {
        const ms = maybeTs.toMillis();
        return Number.isNaN(ms) ? 0 : ms;
      }
      if (typeof maybeTs.toDate === 'function') {
        const d = maybeTs.toDate();
        const ms = d instanceof Date ? d.getTime() : NaN;
        return Number.isNaN(ms) ? 0 : ms;
      }
      if (typeof maybeTs.seconds === 'number' && Number.isFinite(maybeTs.seconds)) {
        const ns = typeof maybeTs.nanoseconds === 'number' && Number.isFinite(maybeTs.nanoseconds)
          ? maybeTs.nanoseconds
          : 0;
        return Math.round(maybeTs.seconds * 1000 + ns / 1_000_000);
      }
    }
  } catch {
    return 0;
  }
  return 0;
}

function toIsoStringOrNull(val: unknown): string | null {
  if (val === null || val === undefined || val === '') return null;
  const ms = timestampToMs(val);
  if (!ms) return null;
  try {
    return new Date(ms).toISOString();
  } catch {
    return null;
  }
}

export interface StoredFirestoreUserDoc {
  uid: string;
  name: string;
  email: string;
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
  phone: string;
  membershipTier: MembershipTierId;
  photoUrl: string;
  verifications: string[];
  privacy: {
    profileVisibility: 'Verified Members Only' | 'Mutual Matches Only' | 'All Members';
    photoProtection: boolean;
    hideLastActive: boolean;
    allowFamilySuggestions: boolean;
  };
  blockedProfileIds: string[];
  shortlistIds: string[];
  role?: UserRole;
  accountStatus?: AccountStatus;
  isVerified?: boolean;
  verificationStatus?: VerificationStatus;
  verificationNote?: string;
  validUntil?: Timestamp | null;
  photoModerationStatus?: PhotoModerationStatus;
  photoModerationNote?: string;
  photoModeratedAt?: Timestamp;
  photoModeratedBy?: string;
  adminUpdatedAt?: Timestamp;
  adminUpdatedBy?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export function buildStarterUserProfileFromGoogle(
  fbUser: FirebaseUser,
  overrides?: Partial<UserProfile>
): UserProfile {
  const displayName = clampString(fbUser.displayName, 120) || 'PARINAY Member';
  const email = clampString(fbUser.email, 180) || 'member@parinay.example';

  return {
    name: overrides?.name ? clampString(overrides.name, 120) : displayName,
    lookingFor: sanitizeLookingFor(overrides?.lookingFor),
    age: clampNumber(overrides?.age, 18, 90, 28),
    heightCm: clampNumber(overrides?.heightCm, 120, 230, 170),
    city: clampString(overrides?.city ?? '', 80),
    country: clampString(overrides?.country ?? 'India', 80),
    religion: clampString(overrides?.religion ?? 'Hindu', 60),
    community: clampString(overrides?.community ?? 'All Communities', 80),
    headline: clampString(overrides?.headline ?? '', 160),
    about: clampString(overrides?.about ?? '', 1200),
    education: clampString(overrides?.education ?? '', 140),
    institution: clampString(overrides?.institution ?? '', 140),
    profession: clampString(overrides?.profession ?? '', 140),
    company: clampString(overrides?.company ?? '', 140),
    familySummary: clampString(overrides?.familySummary ?? '', 800),
    lifestyle: (overrides?.lifestyle ?? []).slice(0, 15),
    diet: clampString(overrides?.diet ?? 'Vegetarian', 40),
    motherTongue: clampString(overrides?.motherTongue ?? 'English', 60),
    maritalStatus: clampString(overrides?.maritalStatus ?? 'Never Married', 40),
    partnerPreferencesSummary: clampString(overrides?.partnerPreferencesSummary ?? '', 800),
    managedBy: sanitizeManagedBy(overrides?.managedBy),
    email,
    phone: clampString(overrides?.phone ?? fbUser.phoneNumber ?? '', 40),
    membershipTier: 'essential',
    photoUrl: sanitizePhotoUrlForFirestore(overrides?.photoUrl ?? fbUser.photoURL ?? ''),
    verifications: ['Google Verified Account'],
    privacy: {
      profileVisibility: 'Verified Members Only',
      photoProtection: true,
      hideLastActive: false,
      allowFamilySuggestions: true,
    },
    blockedProfileIds: [],
  };
}

function toFirestorePayload(
  uid: string,
  profile: UserProfile,
  shortlistIds: string[],
  isCreate: boolean,
  options?: { markPhotoPending?: boolean }
) {
  const safePhotoUrl = sanitizePhotoUrlForFirestore(profile.photoUrl);
  const base = {
    name: clampString(profile.name, 120) || 'PARINAY Member',
    email: clampString(profile.email, 180) || 'member@parinay.example',
    lookingFor: sanitizeLookingFor(profile.lookingFor),
    age: clampNumber(profile.age, 18, 90, 28),
    heightCm: clampNumber(profile.heightCm, 120, 230, 170),
    city: clampString(profile.city, 80),
    country: clampString(profile.country, 80),
    religion: clampString(profile.religion, 60),
    community: clampString(profile.community, 80),
    motherTongue: clampString(profile.motherTongue, 60),
    maritalStatus: clampString(profile.maritalStatus, 40),
    headline: clampString(profile.headline, 160),
    about: clampString(profile.about, 1200),
    education: clampString(profile.education, 140),
    institution: clampString(profile.institution, 140),
    profession: clampString(profile.profession, 140),
    company: clampString(profile.company, 140),
    familySummary: clampString(profile.familySummary, 800),
    lifestyle: (profile.lifestyle ?? []).map((item) => clampString(item, 60)).filter(Boolean).slice(0, 15),
    diet: clampString(profile.diet, 40),
    partnerPreferencesSummary: clampString(profile.partnerPreferencesSummary, 800),
    managedBy: sanitizeManagedBy(profile.managedBy),
    phone: clampString(profile.phone, 40),
    photoUrl: safePhotoUrl,
    privacy: {
      profileVisibility: sanitizeVisibility(profile.privacy?.profileVisibility),
      photoProtection: Boolean(profile.privacy?.photoProtection),
      hideLastActive: Boolean(profile.privacy?.hideLastActive),
      allowFamilySuggestions: Boolean(profile.privacy?.allowFamilySuggestions),
    },
    blockedProfileIds: (profile.blockedProfileIds ?? [])
      .map((id) => clampString(id, 80))
      .filter(Boolean)
      .slice(0, 50),
    shortlistIds: (shortlistIds ?? [])
      .map((id) => clampString(id, 80))
      .filter(Boolean)
      .slice(0, 50),
    updatedAt: serverTimestamp(),
  };

  if (isCreate) {
    return {
      uid,
      ...base,
      membershipTier: 'essential' as const,
      verifications: ['Google Verified Account'],
      role: 'member' as const,
      accountStatus: 'pending_verification' as const,
      isVerified: false,
      verificationStatus: 'pending' as const,
      ...(options?.markPhotoPending || safePhotoUrl
        ? { photoModerationStatus: 'pending' as const }
        : {}),
      createdAt: serverTimestamp(),
    };
  }
  if (options?.markPhotoPending) {
    return {
      ...base,
      photoModerationStatus: 'pending' as const,
    };
  }
  return base;
}

export async function loadUserProfileFromFirestore(
  uid: string
): Promise<{ profile: UserProfile; shortlistIds: string[]; role: UserRole; accountStatus: AccountStatus } | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    const data = snap.data() as StoredFirestoreUserDoc;
    const role = sanitizeUserRole(data.role);
    const accountStatus = sanitizeAccountStatus(data.accountStatus, 'active');
    const verificationStatus = resolveVerificationStatusFromDoc(data);
    const isVerified = verificationStatus === 'verified';

    const profile: UserProfile = {
      name: data.name,
      lookingFor: sanitizeLookingFor(data.lookingFor),
      age: data.age,
      heightCm: data.heightCm,
      city: data.city,
      country: data.country,
      religion: data.religion,
      community: data.community,
      headline: data.headline,
      about: data.about,
      education: data.education,
      institution: data.institution,
      profession: data.profession,
      company: data.company,
      familySummary: data.familySummary,
      lifestyle: data.lifestyle ?? [],
      diet: data.diet,
      motherTongue: data.motherTongue,
      maritalStatus: data.maritalStatus,
      partnerPreferencesSummary: data.partnerPreferencesSummary,
      managedBy: sanitizeManagedBy(data.managedBy),
      email: data.email,
      phone: data.phone,
      membershipTier: sanitizeMembershipTier(data.membershipTier),
      photoUrl: data.photoUrl || undefined,
      verifications: data.verifications ?? ['Google Verified Account'],
      privacy: data.privacy ?? {
        profileVisibility: 'Verified Members Only',
        photoProtection: true,
        hideLastActive: false,
        allowFamilySuggestions: true,
      },
      blockedProfileIds: data.blockedProfileIds ?? [],
      role,
      accountStatus,
      isVerified,
      verificationStatus,
      verificationNote: data.verificationNote,
      validUntil: toIsoStringOrNull(data.validUntil),
      photoModerationStatus: resolvePhotoModerationStatus(data),
      photoModerationNote: data.photoModerationNote,
    };
    return {
      profile,
      shortlistIds: data.shortlistIds ?? [],
      role,
      accountStatus,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveUserProfileToFirestore(
  uid: string,
  profile: UserProfile,
  shortlistIds: string[],
  options?: { markPhotoPending?: boolean }
): Promise<void> {
  const path = `users/${uid}`;
  const docRef = doc(db, 'users', uid);
  try {
    const existingSnap = await getDoc(docRef);
    const isCreate = !existingSnap.exists();
    if (isCreate) {
      const payload = toFirestorePayload(uid, profile, shortlistIds, true, options);
      await setDoc(docRef, payload);
    } else {
      const payload = toFirestorePayload(uid, profile, shortlistIds, false, options);
      await updateDoc(docRef, payload);
    }
    await syncPublicProfileToFirestore(uid, profile, isCreate, options);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

interface PublicProfileSyncOptions {
  isCreate?: boolean;
  includeModerationFields?: boolean;
  markPhotoPending?: boolean;
  photoModerationStatus?: PhotoModerationStatus;
  verifications?: string[];
  accountStatus?: AccountStatus;
  verificationStatus?: VerificationStatus;
  isVerified?: boolean;
}

interface StoredPublicProfileDoc {
  uid: string;
  name: string;
  monogram: string;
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
  membershipTier?: MembershipTierId;
  photoUrl: string;
  photoProtection: boolean;
  photoModerationStatus?: PhotoModerationStatus;
  verifications?: string[];
  accountStatus?: AccountStatus;
  isVerified?: boolean;
  verificationStatus?: VerificationStatus;
  updatedAt: ReturnType<typeof serverTimestamp>;
}

export function userProfileToPublicDoc(
  uid: string,
  profile: UserProfile,
  options: PublicProfileSyncOptions = {}
): StoredPublicProfileDoc {
  const safeName = clampString(profile.name, 120) || 'PARINAY Member';
  const initials = safeName
    .split(/\s+/)
    .map((p) => p[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase();

  const resolvedPhotoModerationStatus =
    options.photoModerationStatus ??
    (options.markPhotoPending ? 'pending' : profile.photoModerationStatus);
  const safePhotoUrl =
    resolvedPhotoModerationStatus === 'rejected'
      ? ''
      : sanitizePhotoUrlForFirestore(profile.photoUrl);

  const includePhotoModerationStatus =
    options.photoModerationStatus !== undefined ||
    options.markPhotoPending === true ||
    (options.isCreate === true && safePhotoUrl !== '') ||
    (options.includeModerationFields === true && resolvedPhotoModerationStatus !== undefined);

  const photoModerationPatch = includePhotoModerationStatus
    ? { photoModerationStatus: resolvedPhotoModerationStatus ?? ('pending' as const) }
    : {};

  const base: StoredPublicProfileDoc = {
    uid,
    name: safeName,
    monogram: initials || 'PM',
    lookingFor: sanitizeLookingFor(profile.lookingFor),
    age: clampNumber(profile.age, 18, 90, 28),
    heightCm: clampNumber(profile.heightCm, 120, 230, 170),
    city: clampString(profile.city, 80) || 'Global',
    country: clampString(profile.country, 80) || 'India',
    religion: clampString(profile.religion, 60) || 'All',
    community: clampString(profile.community, 80),
    motherTongue: clampString(profile.motherTongue, 60) || 'English',
    maritalStatus: clampString(profile.maritalStatus, 40) || 'Never Married',
    headline: clampString(profile.headline, 160),
    about: clampString(profile.about, 1200),
    education: clampString(profile.education, 140),
    institution: clampString(profile.institution, 140),
    profession: clampString(profile.profession, 140),
    company: clampString(profile.company, 140),
    familySummary: clampString(profile.familySummary, 800),
    lifestyle: (profile.lifestyle ?? []).map((item) => clampString(item, 60)).filter(Boolean).slice(0, 15),
    diet: clampString(profile.diet, 40) || 'Vegetarian',
    partnerPreferencesSummary: clampString(profile.partnerPreferencesSummary, 800),
    managedBy: sanitizeManagedBy(profile.managedBy),
    photoUrl: safePhotoUrl,
    photoProtection: Boolean(profile.privacy?.photoProtection),
    ...photoModerationPatch,
    updatedAt: serverTimestamp(),
  };

  if (options.includeModerationFields) {
    const verificationStatus = options.verificationStatus ?? profile.verificationStatus ?? 'pending';
    const isVerified = options.isVerified ?? verificationStatus === 'verified';
    return {
      ...base,
      membershipTier: sanitizeMembershipTier(profile.membershipTier),
      verifications: (options.verifications ?? profile.verifications ?? [])
        .map((item) => clampString(item, 80))
        .filter(Boolean)
        .slice(0, 10),
      accountStatus: options.accountStatus ?? profile.accountStatus ?? 'active',
      isVerified,
      verificationStatus,
    };
  }

  if (options.isCreate) {
    return {
      ...base,
      membershipTier: 'essential',
      verifications: ['Google Verified Account'],
      accountStatus: 'pending_verification',
      isVerified: false,
      verificationStatus: 'pending',
    };
  }

  return base;
}

export async function syncPublicProfileToFirestore(
  uid: string,
  profile: UserProfile,
  isCreate = false,
  options?: { markPhotoPending?: boolean }
): Promise<void> {
  await setDoc(
    doc(db, 'publicProfiles', uid),
    userProfileToPublicDoc(uid, profile, {
      isCreate,
      markPhotoPending: options?.markPhotoPending,
    }),
    { merge: true }
  );
}

export function subscribeToPublicProfiles(
  currentUid: string | null,
  onUpdate: (profiles: Profile[]) => void
): () => void {
  const q = query(collection(db, 'publicProfiles'));
  return onSnapshot(
    q,
    (snapshot) => {
      const list: Profile[] = [];
      snapshot.forEach((docSnap) => {
        if (currentUid && docSnap.id === currentUid) return;
        const d = docSnap.data() as StoredPublicProfileDoc;
        if (d.accountStatus === 'suspended' || d.accountStatus === 'banned') {
          return;
        }
        const isVerified =
          d.verificationStatus !== undefined
            ? d.verificationStatus === 'verified'
            : d.isVerified === true;
        const maritalStatus: Profile['maritalStatus'] =
          d.maritalStatus === 'Divorced' || d.maritalStatus === 'Widowed'
            ? d.maritalStatus
            : 'Never Married';
        const rawDiet = typeof d.diet === 'string' ? d.diet.trim() : '';
        const diet = (rawDiet || 'Vegetarian') as Profile['diet'];
        const verificationLevel: Profile['verificationLevel'] =
          d.membershipTier === 'elite' ? 'Concierge Vetted' : 'Identity Verified';
        const effectivePhotoUrl =
          d.photoModerationStatus === 'rejected' ? '' : d.photoUrl || '';

        list.push({
          id: docSnap.id,
          name: d.name || 'PARINAY Member',
          age: d.age || 28,
          heightCm: d.heightCm || 170,
          city: d.city || 'Global',
          country: d.country || 'India',
          religionOrHeritage: [d.religion, d.community].filter(Boolean).join(' · ') || 'Member',
          motherTongue: d.motherTongue || 'English',
          languages: [d.motherTongue || 'English'],
          education: d.education || 'Graduate',
          institution: d.institution || 'University',
          profession: d.profession || 'Professional',
          company: d.company || 'Private Practice',
          maritalStatus,
          diet,
          smoking: 'Non-smoker',
          drinking: 'Social',
          verified: isVerified,
          verificationLevel,
          compatibilityScore: 88,
          lastActiveLabel: 'Active recently',
          recentlyActive: true,
          isNew: true,
          isFeatured: d.membershipTier === 'elite' || d.membershipTier === 'premium',
          shortBio: d.headline || d.about || 'Verified PARINAY member.',
          aboutFull: d.about || d.headline || 'Verified PARINAY member.',
          futureGoals: d.partnerPreferencesSummary || 'Building a warm, thoughtful partnership.',
          managedBy: d.managedBy || 'Myself',
          privateGallery: Boolean(d.photoProtection),
          photoModerationStatus: d.photoModerationStatus,
          monogram: d.monogram || 'PM',
          gallery: effectivePhotoUrl
            ? [
                {
                  id: `${docSnap.id}-1`,
                  src: effectivePhotoUrl,
                  caption: d.name,
                  location: d.city,
                  isPrivatePlaceholder: Boolean(d.photoProtection),
                },
              ]
            : [
                {
                  id: `${docSnap.id}-1`,
                  caption: d.name,
                  location: d.city,
                  isPrivatePlaceholder: Boolean(d.photoProtection),
                },
              ],
          lifestyleInterests: d.lifestyle ?? [],
          familyDetails: {
            structure: 'Close-knit family',
            fatherOccupation: 'Family details available upon mutual match',
            motherOccupation: 'Family details available upon mutual match',
            siblings: '—',
            familyValues: d.familySummary || 'Warm, grounded values',
            familyOrigin: d.city || 'India',
          },
          partnerPreferences: {
            ageRange: '24 – 36',
            locationPreference: d.country || 'Global',
            educationPreference: 'Graduate / Postgraduate',
            values: d.partnerPreferencesSummary || 'Kindness, curiosity, and shared values.',
          },
          compatibilityBreakdown: [
            { label: 'Values & Family', score: 90, note: 'Aligned outlook on family and commitment.' },
            { label: 'Lifestyle Rhythm', score: 86, note: 'Compatible daily habits and interests.' },
          ],
          sharedInterests: d.lifestyle?.slice(0, 3) ?? [],
          whyMatches: [
            'Verified PARINAY member profile.',
            d.headline || 'Shared cultural and personal values.',
          ],
          conversationSuggestions: [
            `Hi ${d.name.split(' ')[0]}, I enjoyed reading your profile — how has your week in ${d.city} been?`,
          ],
        });
      });
      onUpdate(list);
    },
    (err) => {
      console.warn('Public profiles subscription error:', err);
    }
  );
}

export function subscribeToMyInterests(
  uid: string,
  onUpdate: (map: Record<string, InterestStatus>) => void,
  onRecords?: (records: InterestRecord[]) => void
): () => void {
  const sentQ = query(collection(db, 'interests'), where('senderId', '==', uid));
  const recvQ = query(collection(db, 'interests'), where('receiverId', '==', uid));

  type RawInterestDoc = {
    id: string;
    senderId: string;
    receiverId: string;
    status: string;
    updatedAtMs: number;
    introducedBy?: string;
    conciergeNote?: string;
  };

  let sentDocs: RawInterestDoc[] = [];
  let recvDocs: RawInterestDoc[] = [];

  const emitMerged = () => {
    const PRECEDENCE: Record<Exclude<InterestStatus, 'none'>, number> = {
      mutual: 4,
      received: 3,
      sent: 2,
      declined: 1,
    };
    const merged: Record<string, InterestStatus> = {};
    const recordMap = new Map<string, InterestRecord>();

    const setWithPrecedence = (
      partnerId: string,
      nextStatus: Exclude<InterestStatus, 'none'>,
      raw: RawInterestDoc
    ) => {
      if (!partnerId) return;
      const existingStatus = merged[partnerId];
      if (
        !existingStatus ||
        existingStatus === 'none' ||
        PRECEDENCE[nextStatus] > PRECEDENCE[existingStatus]
      ) {
        merged[partnerId] = nextStatus;
        const normalizedRawStatus: InterestRecord['rawStatus'] =
          raw.status === 'mutual' || raw.status === 'declined' || raw.status === 'withdrawn'
            ? raw.status
            : 'sent';
        recordMap.set(partnerId, {
          id: raw.id,
          senderId: raw.senderId,
          receiverId: raw.receiverId,
          partnerId,
          status: nextStatus,
          rawStatus: normalizedRawStatus,
          updatedAtMs: raw.updatedAtMs,
          introducedBy: raw.introducedBy,
          conciergeNote: raw.conciergeNote,
        });
      }
    };

    for (const r of recvDocs) {
      if (r.status === 'withdrawn') continue;
      if (r.status === 'sent') setWithPrecedence(r.senderId, 'received', r);
      else if (r.status === 'mutual') setWithPrecedence(r.senderId, 'mutual', r);
      else if (r.status === 'declined') setWithPrecedence(r.senderId, 'declined', r);
    }
    for (const s of sentDocs) {
      if (s.status === 'withdrawn') continue;
      if (s.status === 'mutual') setWithPrecedence(s.receiverId, 'mutual', s);
      else if (s.status === 'sent') setWithPrecedence(s.receiverId, 'sent', s);
      else if (s.status === 'declined') setWithPrecedence(s.receiverId, 'declined', s);
    }
    onUpdate(merged);
    if (onRecords) {
      onRecords(
        Array.from(recordMap.values()).sort((a, b) => b.updatedAtMs - a.updatedAtMs)
      );
    }
  };

  const unsubSent = onSnapshot(
    sentQ,
    (snap) => {
      sentDocs = snap.docs.map((d) => {
        const data = d.data() as {
          senderId?: string;
          receiverId?: string;
          status?: string;
          updatedAt?: Timestamp | null;
          createdAt?: Timestamp | null;
          introducedBy?: string;
          conciergeNote?: string;
        };
        return {
          id: d.id,
          senderId: data.senderId || uid,
          receiverId: data.receiverId || '',
          status: data.status || 'sent',
          updatedAtMs: timestampToMs(data.updatedAt) || timestampToMs(data.createdAt),
          introducedBy: data.introducedBy,
          conciergeNote: data.conciergeNote,
        };
      });
      emitMerged();
    },
    (err) => console.warn('Sent interests subscription error:', err)
  );

  const unsubRecv = onSnapshot(
    recvQ,
    (snap) => {
      recvDocs = snap.docs.map((d) => {
        const data = d.data() as {
          senderId?: string;
          receiverId?: string;
          status?: string;
          updatedAt?: Timestamp | null;
          createdAt?: Timestamp | null;
          introducedBy?: string;
          conciergeNote?: string;
        };
        return {
          id: d.id,
          senderId: data.senderId || '',
          receiverId: data.receiverId || uid,
          status: data.status || 'sent',
          updatedAtMs: timestampToMs(data.updatedAt) || timestampToMs(data.createdAt),
          introducedBy: data.introducedBy,
          conciergeNote: data.conciergeNote,
        };
      });
      emitMerged();
    },
    (err) => console.warn('Received interests subscription error:', err)
  );

  return () => {
    unsubSent();
    unsubRecv();
  };
}

export async function upsertInterestInFirestore(
  senderId: string,
  receiverId: string,
  status: 'sent' | 'mutual' | 'declined' | 'withdrawn'
): Promise<void> {
  const forwardId = `${senderId}_${receiverId}`;
  const reverseId = `${receiverId}_${senderId}`;
  const forwardRef = doc(db, 'interests', forwardId);
  const reverseRef = doc(db, 'interests', reverseId);

  if (status === 'mutual' || status === 'declined') {
    const reverseSnap = await getDoc(reverseRef);
    if (reverseSnap.exists() && reverseSnap.data()?.status === 'sent') {
      await updateDoc(reverseRef, { status, updatedAt: serverTimestamp() });
      return;
    }
  }

  const forwardSnap = await getDoc(forwardRef);
  if (forwardSnap.exists()) {
    await updateDoc(forwardRef, { status, updatedAt: serverTimestamp() });
  } else {
    await setDoc(forwardRef, {
      senderId,
      receiverId,
      status,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }
}

export function getCanonicalConversationId(uidA: string, uidB: string): string {
  return [uidA, uidB].sort().join('__');
}

export async function ensureConversationInFirestore(
  uid: string,
  partnerId: string
): Promise<string> {
  const convId = getCanonicalConversationId(uid, partnerId);
  const convRef = doc(db, 'conversations', convId);
  const snap = await getDoc(convRef);
  if (!snap.exists()) {
    await setDoc(convRef, {
      participants: [uid, partnerId].sort(),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }
  return convId;
}

export async function sendChatMessageInFirestore(
  uid: string,
  partnerId: string,
  payload: {
    text: string;
    type?: 'text' | 'voice' | 'attachment';
    attachmentName?: string;
    voiceDuration?: string;
  }
): Promise<void> {
  const convId = await ensureConversationInFirestore(uid, partnerId);
  const messageData: Record<string, unknown> = {
    senderId: uid,
    text: payload.text.slice(0, 2000),
    type: payload.type ?? 'text',
    createdAt: serverTimestamp(),
  };
  if (payload.attachmentName) {
    messageData.attachmentName = payload.attachmentName.slice(0, 200);
  }
  if (payload.voiceDuration) {
    messageData.voiceDuration = payload.voiceDuration.slice(0, 32);
  }
  await addDoc(collection(db, 'conversations', convId, 'messages'), messageData);
  await updateDoc(doc(db, 'conversations', convId), { updatedAt: serverTimestamp() });
}

export function subscribeToMyConversations(
  uid: string,
  onUpdate: (conversations: ChatConversation[]) => void
): () => void {
  const q = query(collection(db, 'conversations'), where('participants', 'array-contains', uid));
  const msgUnsubs = new Map<string, () => void>();
  const convMap = new Map<string, ChatConversation & { updatedAtMs: number }>();

  const emitAll = () => {
    const sorted = Array.from(convMap.values()).sort(
      (a, b) => (b.updatedAtMs ?? 0) - (a.updatedAtMs ?? 0)
    );
    onUpdate(sorted);
  };

  const unsubConvs = onSnapshot(
    q,
    (snap) => {
      const activeIds = new Set(snap.docs.map((d) => d.id));
      for (const existingId of Array.from(convMap.keys())) {
        if (!activeIds.has(existingId)) {
          convMap.delete(existingId);
          const unsubMsg = msgUnsubs.get(existingId);
          if (unsubMsg) {
            unsubMsg();
            msgUnsubs.delete(existingId);
          }
        }
      }

      snap.docs.forEach((convDoc) => {
        const data = convDoc.data() as {
          participants: string[];
          updatedAt?: Timestamp | null;
          createdAt?: Timestamp | null;
          introducedBy?: string;
          conciergeNote?: string;
        };
        const partnerId = data.participants.find((p) => p !== uid) ?? convDoc.id;
        const updatedAtMs = timestampToMs(data.updatedAt) || timestampToMs(data.createdAt);
        const existingConv = convMap.get(convDoc.id);
        if (!existingConv) {
          convMap.set(convDoc.id, {
            id: convDoc.id,
            profileId: partnerId,
            unreadCount: 0,
            isOnline: true,
            messages: [],
            updatedAtMs,
            introducedBy: data.introducedBy,
            conciergeNote: data.conciergeNote,
          });
        } else {
          convMap.set(convDoc.id, {
            ...existingConv,
            profileId: partnerId,
            updatedAtMs: Math.max(existingConv.updatedAtMs, updatedAtMs),
            introducedBy: data.introducedBy ?? existingConv.introducedBy,
            conciergeNote: data.conciergeNote ?? existingConv.conciergeNote,
          });
        }

        if (!msgUnsubs.has(convDoc.id)) {
          const msgQ = query(
            collection(db, 'conversations', convDoc.id, 'messages'),
            orderBy('createdAt', 'asc')
          );
          const unsubMsgs = onSnapshot(
            msgQ,
            (msgSnap) => {
              let latestMsgMs = 0;
              const msgs: ChatMessage[] = msgSnap.docs.map((mDoc) => {
                const m = mDoc.data() as {
                  senderId: string;
                  text: string;
                  type?: ChatMessage['type'];
                  attachmentName?: string | null;
                  voiceDuration?: string | null;
                  createdAt?: Timestamp | null;
                };
                const msgMs = timestampToMs(m.createdAt);
                if (msgMs > latestMsgMs) latestMsgMs = msgMs;
                const dt = m.createdAt?.toDate?.();
                return {
                  id: mDoc.id,
                  senderId: m.senderId === uid ? 'me' : m.senderId,
                  text: m.text,
                  timestamp: dt
                    ? dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                    : 'Just now',
                  type: m.type ?? 'text',
                  attachmentName: m.attachmentName ?? undefined,
                  voiceDuration: m.voiceDuration ?? undefined,
                  createdAtMs: msgMs || undefined,
                };
              });
              const existing = convMap.get(convDoc.id);
              if (existing) {
                convMap.set(convDoc.id, {
                  ...existing,
                  messages: msgs,
                  updatedAtMs: Math.max(existing.updatedAtMs, latestMsgMs),
                });
                emitAll();
              }
            },
            (err) => console.warn('Messages subscription error:', err)
          );
          msgUnsubs.set(convDoc.id, unsubMsgs);
        }
      });
      emitAll();
    },
    (err) => console.warn('Conversations subscription error:', err)
  );

  return () => {
    unsubConvs();
    msgUnsubs.forEach((u) => u());
    msgUnsubs.clear();
    convMap.clear();
  };
}

export function subscribeToFamilyData(
  uid: string,
  onMembers: (members: FamilyMember[]) => void,
  onIntros: (intros: FamilyIntroRequest[]) => void
): () => void {
  const unsubM = onSnapshot(
    collection(db, 'users', uid, 'familyMembers'),
    (snap) => {
      onMembers(
        snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<FamilyMember, 'id'>) }))
      );
    },
    (err) => console.warn('Family members subscription error:', err)
  );
  const unsubI = onSnapshot(
    collection(db, 'users', uid, 'familyIntros'),
    (snap) => {
      onIntros(
        snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<FamilyIntroRequest, 'id'>) }))
      );
    },
    (err) => console.warn('Family intros subscription error:', err)
  );
  return () => {
    unsubM();
    unsubI();
  };
}

export async function saveFamilyMemberInFirestore(
  uid: string,
  member: FamilyMember
): Promise<void> {
  await setDoc(doc(db, 'users', uid, 'familyMembers', member.id), member);
}

export async function updateFamilyMemberPermissionsInFirestore(
  uid: string,
  memberId: string,
  permissions: FamilyMember['permissions']
): Promise<void> {
  await updateDoc(doc(db, 'users', uid, 'familyMembers', memberId), { permissions });
}

export async function saveFamilyIntroInFirestore(
  uid: string,
  intro: FamilyIntroRequest
): Promise<void> {
  await setDoc(doc(db, 'users', uid, 'familyIntros', intro.id), intro);
}

export async function updateFamilyIntroStatusInFirestore(
  uid: string,
  introId: string,
  status: FamilyIntroRequest['status']
): Promise<void> {
  await updateDoc(doc(db, 'users', uid, 'familyIntros', introId), { status });
}

export interface StaffRoleResolution {
  staffRole: UserRole;
  canAccessAdmin: boolean;
  isFullAdmin: boolean;
}

export async function resolveStaffRole(
  fbUser: FirebaseUser | null,
  userDoc?: { role?: UserRole; accountStatus?: AccountStatus } | null
): Promise<StaffRoleResolution> {
  if (!fbUser) {
    return { staffRole: 'member', canAccessAdmin: false, isFullAdmin: false };
  }

  if (userDoc?.accountStatus === 'banned' || userDoc?.accountStatus === 'suspended') {
    return { staffRole: 'member', canAccessAdmin: false, isFullAdmin: false };
  }

  let claims: Record<string, unknown> = {};
  try {
    const tokenResult = await fbUser.getIdTokenResult();
    claims = (tokenResult?.claims ?? {}) as Record<string, unknown>;
  } catch {
    claims = {};
  }

  let staffRole: UserRole = 'member';
  const claimRole = claims.role;
  if (
    claimRole === 'moderator' ||
    claimRole === 'concierge' ||
    claimRole === 'admin' ||
    claimRole === 'superadmin'
  ) {
    staffRole = claimRole;
  } else if (claims.admin === true) {
    staffRole = 'admin';
  } else if (userDoc) {
    staffRole = sanitizeUserRole(userDoc.role);
  }

  const canAccessAdmin =
    staffRole === 'moderator' || staffRole === 'admin' || staffRole === 'superadmin';
  const isFullAdmin = staffRole === 'admin' || staffRole === 'superadmin';

  return { staffRole, canAccessAdmin, isFullAdmin };
}

function mapStoredUserToAdminMember(
  docId: string,
  data: Partial<StoredFirestoreUserDoc>
): AdminMemberRecord {
  const verificationStatus = resolveVerificationStatusFromDoc(data);
  const isVerified = verificationStatus === 'verified';
  const accountStatus = sanitizeAccountStatus(data.accountStatus, 'active');
  const role = sanitizeUserRole(data.role);
  const createdAtMs = timestampToMs(data.createdAt);
  const updatedAtMs = timestampToMs(data.updatedAt) || createdAtMs;
  const adminUpdatedAtMs = timestampToMs(data.adminUpdatedAt) || undefined;

  return {
    uid: data.uid || docId,
    name: clampString(data.name, 120) || 'PARINAY Member',
    email: clampString(data.email, 180) || '',
    phone: clampString(data.phone, 40) || '',
    lookingFor: sanitizeLookingFor(data.lookingFor),
    age: clampNumber(data.age, 18, 90, 28),
    heightCm: clampNumber(data.heightCm, 120, 230, 170),
    city: clampString(data.city, 80) || '',
    country: clampString(data.country, 80) || 'India',
    religion: clampString(data.religion, 60) || '',
    community: clampString(data.community, 80) || '',
    motherTongue: clampString(data.motherTongue, 60) || 'English',
    maritalStatus: clampString(data.maritalStatus, 40) || 'Never Married',
    headline: clampString(data.headline, 160) || '',
    about: clampString(data.about, 1200) || '',
    education: clampString(data.education, 140) || '',
    institution: clampString(data.institution, 140) || '',
    profession: clampString(data.profession, 140) || '',
    company: clampString(data.company, 140) || '',
    familySummary: clampString(data.familySummary, 800) || '',
    lifestyle: Array.isArray(data.lifestyle) ? data.lifestyle.slice(0, 15) : [],
    diet: clampString(data.diet, 40) || 'Vegetarian',
    partnerPreferencesSummary: clampString(data.partnerPreferencesSummary, 800) || '',
    managedBy: sanitizeManagedBy(data.managedBy),
    membershipTier: sanitizeMembershipTier(data.membershipTier),
    photoUrl: sanitizePhotoUrlForFirestore(data.photoUrl),
    verifications: Array.isArray(data.verifications)
      ? data.verifications.slice(0, 10)
      : ['Google Verified Account'],
    privacy: data.privacy ?? {
      profileVisibility: 'Verified Members Only',
      photoProtection: true,
      hideLastActive: false,
      allowFamilySuggestions: true,
    },
    blockedProfileIds: Array.isArray(data.blockedProfileIds) ? data.blockedProfileIds : [],
    shortlistIds: Array.isArray(data.shortlistIds) ? data.shortlistIds : [],
    role,
    accountStatus,
    isVerified,
    verificationStatus,
    verificationNote: clampString(data.verificationNote, 500),
    validUntil: toIsoStringOrNull(data.validUntil),
    photoModerationStatus: resolvePhotoModerationStatus(data),
    photoModerationNote: clampString(data.photoModerationNote, 500),
    photoModeratedAtMs: timestampToMs(data.photoModeratedAt) || undefined,
    photoModeratedBy: data.photoModeratedBy,
    adminUpdatedBy: data.adminUpdatedBy,
    createdAtMs,
    updatedAtMs,
    adminUpdatedAtMs,
  };
}

function sortAdminMembersDesc(members: AdminMemberRecord[]): AdminMemberRecord[] {
  return [...members].sort((a, b) => (b.updatedAtMs || b.createdAtMs) - (a.updatedAtMs || a.createdAtMs));
}

export function adminMemberToUserProfile(member: AdminMemberRecord): UserProfile {
  return {
    name: member.name,
    lookingFor: member.lookingFor,
    age: member.age,
    heightCm: member.heightCm,
    city: member.city,
    country: member.country,
    religion: member.religion,
    community: member.community,
    headline: member.headline,
    about: member.about,
    education: member.education,
    institution: member.institution,
    profession: member.profession,
    company: member.company,
    familySummary: member.familySummary,
    lifestyle: member.lifestyle,
    diet: member.diet,
    motherTongue: member.motherTongue,
    maritalStatus: member.maritalStatus,
    partnerPreferencesSummary: member.partnerPreferencesSummary,
    managedBy: member.managedBy,
    email: member.email,
    phone: member.phone,
    membershipTier: member.membershipTier,
    photoUrl: member.photoUrl || undefined,
    verifications: member.verifications,
    privacy: member.privacy,
    blockedProfileIds: member.blockedProfileIds,
    role: member.role,
    accountStatus: member.accountStatus,
    isVerified: member.isVerified,
    verificationStatus: member.verificationStatus,
    verificationNote: member.verificationNote,
    validUntil: member.validUntil,
    photoModerationStatus: member.photoModerationStatus,
    photoModerationNote: member.photoModerationNote,
  };
}

export function subscribeToAdminMembers(
  onUpdate: (members: AdminMemberRecord[]) => void,
  onError?: (err: Error) => void
): () => void {
  const q = query(collection(db, 'users'));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) =>
        mapStoredUserToAdminMember(d.id, d.data() as Partial<StoredFirestoreUserDoc>)
      );
      onUpdate(sortAdminMembersDesc(list));
    },
    (err) => {
      console.error('Admin members subscription error:', err);
      onError?.(err instanceof Error ? err : new Error(String(err)));
    }
  );
}

export async function fetchAdminMembers(): Promise<AdminMemberRecord[]> {
  try {
    const snap = await getDocs(collection(db, 'users'));
    const list = snap.docs.map((d) =>
      mapStoredUserToAdminMember(d.id, d.data() as Partial<StoredFirestoreUserDoc>)
    );
    return sortAdminMembersDesc(list);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'users');
  }
}

export async function updateAdminMemberVerification(params: {
  targetMember: AdminMemberRecord;
  verificationStatus: VerificationStatus;
  verifications: string[];
  verificationNote?: string;
  adminUid: string;
  adminEmail?: string | null;
}): Promise<void> {
  const { targetMember, verificationStatus, verifications, verificationNote, adminUid, adminEmail } = params;
  const targetUid = targetMember.uid;
  const isVerified = verificationStatus === 'verified';
  const nextAccountStatus: AccountStatus =
    isVerified && targetMember.accountStatus === 'pending_verification'
      ? 'active'
      : targetMember.accountStatus;
  const sanitizedVerifications = verifications
    .map((v) => clampString(v, 80))
    .filter(Boolean)
    .slice(0, 10);
  const sanitizedNote = clampString(verificationNote, 500);

  const userUpdate: Record<string, unknown> = {
    verificationStatus,
    isVerified,
    verifications: sanitizedVerifications,
    verificationNote: sanitizedNote,
    updatedAt: serverTimestamp(),
    adminUpdatedAt: serverTimestamp(),
    adminUpdatedBy: adminUid,
  };
  if (nextAccountStatus !== targetMember.accountStatus) {
    userUpdate.accountStatus = nextAccountStatus;
  }

  const publicProjection = userProfileToPublicDoc(
    targetUid,
    adminMemberToUserProfile(targetMember),
    {
      includeModerationFields: true,
      verifications: sanitizedVerifications,
      accountStatus: nextAccountStatus,
      verificationStatus,
      isVerified,
    }
  );

  const batch = writeBatch(db);
  batch.update(doc(db, 'users', targetUid), userUpdate);
  batch.set(doc(db, 'publicProfiles', targetUid), publicProjection, { merge: true });
  batch.set(doc(collection(db, 'adminAuditLogs')), {
    adminId: adminUid,
    adminEmail: clampString(adminEmail ?? '', 180) || 'staff@parinay.example',
    action: 'verify_member',
    targetUid,
    metadata: {
      verificationStatus,
      isVerified,
      verifications: sanitizedVerifications,
      verificationNote: sanitizedNote,
      promotedAccountStatus: nextAccountStatus !== targetMember.accountStatus ? nextAccountStatus : null,
    },
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${targetUid}`);
  }
}

export async function updateAdminMemberStatus(params: {
  targetMember: AdminMemberRecord;
  accountStatus: Extract<AccountStatus, 'active' | 'suspended' | 'banned'>;
  reason?: string;
  adminUid: string;
  adminEmail?: string | null;
}): Promise<void> {
  const { targetMember, accountStatus, reason, adminUid, adminEmail } = params;
  const targetUid = targetMember.uid;

  if (targetUid === adminUid && (accountStatus === 'suspended' || accountStatus === 'banned')) {
    throw new Error('You cannot suspend or ban your own staff account.');
  }

  const publicProjection = userProfileToPublicDoc(
    targetUid,
    adminMemberToUserProfile(targetMember),
    {
      includeModerationFields: true,
      verifications: targetMember.verifications,
      accountStatus,
      verificationStatus: targetMember.verificationStatus,
      isVerified: targetMember.isVerified,
    }
  );

  const batch = writeBatch(db);
  batch.update(doc(db, 'users', targetUid), {
    accountStatus,
    updatedAt: serverTimestamp(),
    adminUpdatedAt: serverTimestamp(),
    adminUpdatedBy: adminUid,
  });
  batch.set(doc(db, 'publicProfiles', targetUid), publicProjection, { merge: true });
  batch.set(doc(collection(db, 'adminAuditLogs')), {
    adminId: adminUid,
    adminEmail: clampString(adminEmail ?? '', 180) || 'staff@parinay.example',
    action: 'update_status',
    targetUid,
    metadata: {
      previousStatus: targetMember.accountStatus,
      accountStatus,
      reason: clampString(reason, 500),
    },
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${targetUid}`);
  }
}

export async function updateAdminMemberTier(params: {
  targetMember: AdminMemberRecord;
  membershipTier: MembershipTierId;
  validUntil?: Date | string | null;
  adminUid: string;
  adminEmail?: string | null;
}): Promise<void> {
  const { targetMember, membershipTier, validUntil, adminUid, adminEmail } = params;
  const targetUid = targetMember.uid;
  const sanitizedTier = sanitizeMembershipTier(membershipTier);

  const userUpdate: Record<string, unknown> = {
    membershipTier: sanitizedTier,
    updatedAt: serverTimestamp(),
    adminUpdatedAt: serverTimestamp(),
    adminUpdatedBy: adminUid,
  };

  let serializedValidUntil: string | null | undefined = undefined;
  if (sanitizedTier === 'essential' || validUntil === null) {
    userUpdate.validUntil = null;
    serializedValidUntil = null;
  } else if (validUntil !== undefined && validUntil !== '') {
    const parsedDate = validUntil instanceof Date ? validUntil : new Date(validUntil);
    if (!Number.isNaN(parsedDate.getTime())) {
      userUpdate.validUntil = Timestamp.fromDate(parsedDate);
      serializedValidUntil = parsedDate.toISOString();
    }
  }

  const updatedProfile: UserProfile = {
    ...adminMemberToUserProfile(targetMember),
    membershipTier: sanitizedTier,
  };

  const publicProjection = userProfileToPublicDoc(targetUid, updatedProfile, {
    includeModerationFields: true,
    verifications: targetMember.verifications,
    accountStatus: targetMember.accountStatus,
    verificationStatus: targetMember.verificationStatus,
    isVerified: targetMember.isVerified,
  });

  const batch = writeBatch(db);
  batch.update(doc(db, 'users', targetUid), userUpdate);
  batch.set(doc(db, 'publicProfiles', targetUid), publicProjection, { merge: true });
  batch.set(doc(collection(db, 'adminAuditLogs')), {
    adminId: adminUid,
    adminEmail: clampString(adminEmail ?? '', 180) || 'staff@parinay.example',
    action: 'update_tier',
    targetUid,
    metadata: {
      previousTier: targetMember.membershipTier,
      membershipTier: sanitizedTier,
      validUntil: serializedValidUntil ?? null,
    },
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${targetUid}`);
  }
}
