import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { after, before, beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestContext,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type Firestore,
} from 'firebase/firestore';

const PROJECT_ID = 'demo-vowelle-rules-test';
const RULES_PATH = resolve(process.cwd(), 'firestore.rules');

let testEnv: RulesTestEnvironment;

function dbFor(ctx: RulesTestContext): Firestore {
  return ctx.firestore() as unknown as Firestore;
}

function getEmulatorHostAndPort(): { host: string; port: number } {
  const raw = process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8080';
  const [host, portStr] = raw.split(':');
  return {
    host: host || '127.0.0.1',
    port: Number(portStr) || 8080,
  };
}

function buildBaseUserFields(uid: string, overrides: Record<string, unknown> = {}) {
  return {
    uid,
    name: 'Aarav Mehta',
    email: `${uid}@parinay.example`,
    lookingFor: 'Bride',
    age: 29,
    heightCm: 178,
    city: 'Mumbai',
    country: 'India',
    religion: 'Hindu',
    community: 'All Communities',
    motherTongue: 'Hindi',
    maritalStatus: 'Never Married',
    headline: 'Product Architect & Classical Pianist',
    about: 'Thoughtful, family-oriented, and passionate about design and music.',
    education: 'M.Tech Computer Science',
    institution: 'IIT Bombay',
    profession: 'Principal Architect',
    company: 'Studio Vowelle',
    familySummary: 'Warm, grounded family based in Mumbai.',
    lifestyle: ['Classical Music', 'Travel', 'Design'],
    diet: 'Vegetarian',
    partnerPreferencesSummary: 'Kindness, curiosity, and shared family values.',
    managedBy: 'Myself',
    phone: '+91 98200 11223',
    membershipTier: 'essential',
    photoUrl: 'https://example.com/avatar.jpg',
    privacy: {
      profileVisibility: 'Verified Members Only',
      photoProtection: true,
      hideLastActive: false,
      allowFamilySuggestions: true,
    },
    blockedProfileIds: [],
    shortlistIds: [],
    ...overrides,
  };
}

/** Simulates M1's exact toFirestorePayload(..., isCreate = true) */
function buildM1CreateUserPayload(uid: string, overrides: Record<string, unknown> = {}) {
  return {
    ...buildBaseUserFields(uid),
    verifications: ['Google Verified Account'],
    role: 'member',
    accountStatus: 'pending_verification',
    isVerified: false,
    verificationStatus: 'pending',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    ...overrides,
  };
}

/** Simulates M1/M2's exact toFirestorePayload(..., isCreate = false) */
function buildM1UpdateUserPayload(uid: string, overrides: Record<string, unknown> = {}) {
  const base = buildBaseUserFields(uid, overrides);
  const { uid: _omitUid, membershipTier: _omitTier, ...mutableFields } = base;
  return {
    ...mutableFields,
    ...('membershipTier' in overrides ? { membershipTier: overrides.membershipTier } : {}),
    updatedAt: serverTimestamp(),
  };
}

/** Simulates M1/M2's exact userProfileToPublicDoc(...) */
function buildM1PublicProfilePayload(
  uid: string,
  options: {
    isCreate?: boolean;
    includeModerationFields?: boolean;
    membershipTier?: 'essential' | 'premium' | 'elite';
    verifications?: string[];
    accountStatus?: string;
    verificationStatus?: string;
    isVerified?: boolean;
    overrides?: Record<string, unknown>;
  } = {}
) {
  const base: Record<string, unknown> = {
    uid,
    name: 'Aarav Mehta',
    monogram: 'AM',
    lookingFor: 'Bride',
    age: 29,
    heightCm: 178,
    city: 'Mumbai',
    country: 'India',
    religion: 'Hindu',
    community: 'All Communities',
    motherTongue: 'Hindi',
    maritalStatus: 'Never Married',
    headline: 'Product Architect & Classical Pianist',
    about: 'Thoughtful, family-oriented, and passionate about design and music.',
    education: 'M.Tech Computer Science',
    institution: 'IIT Bombay',
    profession: 'Principal Architect',
    company: 'Studio Vowelle',
    familySummary: 'Warm, grounded family based in Mumbai.',
    lifestyle: ['Classical Music', 'Travel', 'Design'],
    diet: 'Vegetarian',
    partnerPreferencesSummary: 'Kindness, curiosity, and shared family values.',
    managedBy: 'Myself',
    photoUrl: 'https://example.com/avatar.jpg',
    photoProtection: true,
    updatedAt: serverTimestamp(),
  };

  if (options.includeModerationFields) {
    return {
      ...base,
      membershipTier: options.membershipTier ?? 'essential',
      verifications: options.verifications ?? ['Google Verified Account'],
      accountStatus: options.accountStatus ?? 'active',
      isVerified: options.isVerified ?? false,
      verificationStatus: options.verificationStatus ?? 'pending',
      ...(options.overrides ?? {}),
    };
  }

  if (options.isCreate) {
    return {
      ...base,
      membershipTier: options.membershipTier ?? 'essential',
      verifications: ['Google Verified Account'],
      accountStatus: 'pending_verification',
      isVerified: false,
      verificationStatus: 'pending',
      ...(options.overrides ?? {}),
    };
  }

  return {
    ...base,
    ...(options.membershipTier !== undefined ? { membershipTier: options.membershipTier } : {}),
    ...(options.overrides ?? {}),
  };
}

async function seedLegacyUser(uid: string, overrides: Record<string, unknown> = {}) {
  const now = Timestamp.now();
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    const db = dbFor(ctx);
    await setDoc(doc(db, 'users', uid), {
      ...buildBaseUserFields(uid),
      verifications: ['Google Verified Account'],
      createdAt: now,
      updatedAt: now,
      ...overrides,
    });
  });
}

async function seedUser(uid: string, overrides: Record<string, unknown> = {}) {
  const now = Timestamp.now();
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    const db = dbFor(ctx);
    await setDoc(doc(db, 'users', uid), {
      ...buildBaseUserFields(uid),
      verifications: ['Google Verified Account'],
      role: 'member',
      accountStatus: 'pending_verification',
      isVerified: false,
      verificationStatus: 'pending',
      createdAt: now,
      updatedAt: now,
      ...overrides,
    });
  });
}

async function seedPublicProfile(uid: string, overrides: Record<string, unknown> = {}) {
  const now = Timestamp.now();
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    const db = dbFor(ctx);
    await setDoc(doc(db, 'publicProfiles', uid), {
      ...buildM1PublicProfilePayload(uid, { isCreate: true }),
      updatedAt: now,
      ...overrides,
    });
  });
}

describe('VOWELLE Firestore Security Rules', () => {
  before(async () => {
    const { host, port } = getEmulatorHostAndPort();
    testEnv = await initializeTestEnvironment({
      projectId: PROJECT_ID,
      firestore: {
        host,
        port,
        rules: readFileSync(RULES_PATH, 'utf8'),
      },
    });
  });

  beforeEach(async () => {
    await testEnv.clearFirestore();
  });

  after(async () => {
    if (testEnv) {
      await testEnv.cleanup();
    }
  });

  describe('1. Unauthenticated & Regular Member Access Restrictions', () => {
    it('denies unauthenticated reads/writes on /users and /adminAuditLogs while allowing publicProfiles read', async () => {
      await seedUser('member_1');
      await seedPublicProfile('member_1');
      await testEnv.withSecurityRulesDisabled(async (ctx) => {
        await setDoc(doc(dbFor(ctx), 'adminAuditLogs', 'log_seed'), {
          adminId: 'admin_1',
          adminEmail: 'admin@parinay.example',
          action: 'verify_member',
          targetUid: 'member_1',
          metadata: {},
          createdAt: Timestamp.now(),
        });
      });

      const unauthDb = dbFor(testEnv.unauthenticatedContext());

      await assertFails(getDoc(doc(unauthDb, 'users', 'member_1')));
      await assertFails(getDocs(collection(unauthDb, 'users')));
      await assertFails(setDoc(doc(unauthDb, 'users', 'anon_1'), buildM1CreateUserPayload('anon_1')));
      await assertFails(updateDoc(doc(unauthDb, 'users', 'member_1'), { headline: 'Hacked' }));
      await assertFails(deleteDoc(doc(unauthDb, 'users', 'member_1')));

      await assertFails(getDoc(doc(unauthDb, 'adminAuditLogs', 'log_seed')));
      await assertFails(getDocs(collection(unauthDb, 'adminAuditLogs')));
      await assertFails(
        setDoc(doc(unauthDb, 'adminAuditLogs', 'log_unauth'), {
          adminId: 'anon',
          action: 'verify_member',
          targetUid: 'member_1',
        })
      );

      await assertSucceeds(getDoc(doc(unauthDb, 'publicProfiles', 'member_1')));
      await assertFails(
        setDoc(doc(unauthDb, 'publicProfiles', 'anon_1'), buildM1PublicProfilePayload('anon_1', { isCreate: true }))
      );
    });

    it('denies regular member from listing /users or accessing/mutating another user doc or audit logs', async () => {
      await seedUser('member_1');
      await seedUser('member_2');
      await testEnv.withSecurityRulesDisabled(async (ctx) => {
        await setDoc(doc(dbFor(ctx), 'adminAuditLogs', 'log_1'), {
          adminId: 'admin_1',
          adminEmail: 'admin@parinay.example',
          action: 'verify_member',
          targetUid: 'member_2',
          metadata: {},
          createdAt: Timestamp.now(),
        });
      });

      const member1Db = dbFor(testEnv.authenticatedContext('member_1', { email_verified: true }));

      await assertFails(getDocs(collection(member1Db, 'users')));
      await assertFails(getDoc(doc(member1Db, 'users', 'member_2')));
      await assertFails(updateDoc(doc(member1Db, 'users', 'member_2'), { headline: 'Tampered', updatedAt: serverTimestamp() }));
      await assertFails(deleteDoc(doc(member1Db, 'users', 'member_2')));

      await assertFails(getDoc(doc(member1Db, 'adminAuditLogs', 'log_1')));
      await assertFails(getDocs(collection(member1Db, 'adminAuditLogs')));
      await assertFails(
        setDoc(doc(member1Db, 'adminAuditLogs', 'log_forged'), {
          adminId: 'member_1',
          action: 'verify_member',
          targetUid: 'member_1',
          createdAt: serverTimestamp(),
        })
      );
    });

    it('denies concierge role from listing or reading other users or accessing adminAuditLogs', async () => {
      await seedUser('concierge_1', { role: 'concierge', accountStatus: 'active' });
      await seedUser('member_1');

      const conciergeDocDb = dbFor(testEnv.authenticatedContext('concierge_1'));
      await assertFails(getDocs(collection(conciergeDocDb, 'users')));
      await assertFails(getDoc(doc(conciergeDocDb, 'users', 'member_1')));
      await assertFails(getDocs(collection(conciergeDocDb, 'adminAuditLogs')));

      const conciergeClaimDb = dbFor(
        testEnv.authenticatedContext('concierge_claim', { role: 'concierge' })
      );
      await assertFails(getDocs(collection(conciergeClaimDb, 'users')));
      await assertFails(getDoc(doc(conciergeClaimDb, 'users', 'member_1')));
    });
  });

  describe('2. Owner Privilege-Escalation Protections & Valid Self-Service Flows', () => {
    it('allows owner create and self-update using exact M1 payload shapes, including after admin edits and for legacy docs', async () => {
      const member1Db = dbFor(testEnv.authenticatedContext('member_1', { email_verified: true }));

      // 1. Create via M1 exact create shape
      await assertSucceeds(
        setDoc(doc(member1Db, 'users', 'member_1'), buildM1CreateUserPayload('member_1'))
      );
      await assertSucceeds(
        setDoc(
          doc(member1Db, 'publicProfiles', 'member_1'),
          buildM1PublicProfilePayload('member_1', { isCreate: true }),
          { merge: true }
        )
      );

      // 2. Owner self-update immediately after create
      await assertSucceeds(
        updateDoc(
          doc(member1Db, 'users', 'member_1'),
          buildM1UpdateUserPayload('member_1', {
            city: 'Bengaluru',
            headline: 'Updated Design Lead',
            shortlistIds: ['p2'],
          })
        )
      );
      await assertSucceeds(
        setDoc(
          doc(member1Db, 'publicProfiles', 'member_1'),
          buildM1PublicProfilePayload('member_1', {
            isCreate: false,
            overrides: { city: 'Bengaluru', headline: 'Updated Design Lead' },
          }),
          { merge: true }
        )
      );

      // 3. Simulate admin editing member_1 (adding all optional admin fields + verifications)
      await seedUser('admin_1', { role: 'admin', accountStatus: 'active' });
      const adminDb = dbFor(testEnv.authenticatedContext('admin_1'));
      await assertSucceeds(
        updateDoc(doc(adminDb, 'users', 'member_1'), {
          verificationStatus: 'verified',
          isVerified: true,
          verifications: ['Google Verified Account', 'Government ID Verified'],
          verificationNote: 'Passport verified by compliance team',
          accountStatus: 'active',
          membershipTier: 'elite',
          validUntil: Timestamp.fromDate(new Date('2027-01-01T00:00:00.000Z')),
          updatedAt: serverTimestamp(),
          adminUpdatedAt: serverTimestamp(),
          adminUpdatedBy: 'admin_1',
        })
      );
      await assertSucceeds(
        setDoc(
          doc(adminDb, 'publicProfiles', 'member_1'),
          buildM1PublicProfilePayload('member_1', {
            includeModerationFields: true,
            membershipTier: 'elite',
            verifications: ['Google Verified Account', 'Government ID Verified'],
            accountStatus: 'active',
            verificationStatus: 'verified',
            isVerified: true,
          }),
          { merge: true }
        )
      );

      // 4. Subsequent owner self-update (omitting membershipTier) after admin edit MUST still succeed!
      await assertSucceeds(
        updateDoc(
          doc(member1Db, 'users', 'member_1'),
          buildM1UpdateUserPayload('member_1', {
            about: 'Updated bio after verification.',
          })
        )
      );
      await assertSucceeds(
        setDoc(
          doc(member1Db, 'publicProfiles', 'member_1'),
          buildM1PublicProfilePayload('member_1', {
            isCreate: false,
            overrides: { about: 'Updated bio after verification.' },
          }),
          { merge: true }
        )
      );

      // Owner cannot self-downgrade or self-upgrade membershipTier even after admin edit
      await assertFails(
        updateDoc(doc(member1Db, 'users', 'member_1'), {
          membershipTier: 'premium',
          updatedAt: serverTimestamp(),
        })
      );
      await assertFails(
        updateDoc(doc(member1Db, 'publicProfiles', 'member_1'), {
          membershipTier: 'premium',
          updatedAt: serverTimestamp(),
        })
      );

      // Owner creating missing /publicProfiles matching admin-provisioned /users/{uid}.membershipTier succeeds
      await seedUser('admin_upgraded_no_pub', { membershipTier: 'elite', accountStatus: 'active' });
      const upgradedOwnerDb = dbFor(testEnv.authenticatedContext('admin_upgraded_no_pub'));
      await assertSucceeds(
        setDoc(
          doc(upgradedOwnerDb, 'publicProfiles', 'admin_upgraded_no_pub'),
          buildM1PublicProfilePayload('admin_upgraded_no_pub', {
            isCreate: true,
            membershipTier: 'elite',
          })
        )
      );

      // 5. Legacy doc without optional admin fields MUST still allow owner self-update!
      await seedLegacyUser('legacy_1');
      const legacyDb = dbFor(testEnv.authenticatedContext('legacy_1'));
      await assertSucceeds(
        updateDoc(
          doc(legacyDb, 'users', 'legacy_1'),
          buildM1UpdateUserPayload('legacy_1', { city: 'Delhi' })
        )
      );
    });

    it('denies privilege escalation on /users create', async () => {
      const uid = 'escalator_create';
      const db = dbFor(testEnv.authenticatedContext(uid));

      // Escalate membershipTier on create
      await assertFails(
        setDoc(doc(db, 'users', uid), buildM1CreateUserPayload(uid, { membershipTier: 'elite' }))
      );
      await assertFails(
        setDoc(doc(db, 'users', uid), buildM1CreateUserPayload(uid, { membershipTier: 'premium' }))
      );
      // Escalate role on create
      await assertFails(
        setDoc(doc(db, 'users', uid), buildM1CreateUserPayload(uid, { role: 'admin' }))
      );
      await assertFails(
        setDoc(doc(db, 'users', uid), buildM1CreateUserPayload(uid, { role: 'moderator' }))
      );
      // Escalate verification on create
      await assertFails(
        setDoc(doc(db, 'users', uid), buildM1CreateUserPayload(uid, { isVerified: true }))
      );
      await assertFails(
        setDoc(doc(db, 'users', uid), buildM1CreateUserPayload(uid, { verificationStatus: 'verified' }))
      );
      await assertFails(
        setDoc(
          doc(db, 'users', uid),
          buildM1CreateUserPayload(uid, {
            verifications: ['Google Verified Account', 'Government ID Verified'],
          })
        )
      );
      await assertFails(
        setDoc(
          doc(db, 'users', uid),
          buildM1CreateUserPayload(uid, { verifications: ['Government ID Verified'] })
        )
      );
      // Forge accountStatus or admin metadata on create
      await assertFails(
        setDoc(doc(db, 'users', uid), buildM1CreateUserPayload(uid, { accountStatus: 'suspended' }))
      );
      await assertFails(
        setDoc(
          doc(db, 'users', uid),
          buildM1CreateUserPayload(uid, { verificationNote: 'Self approved' })
        )
      );
      await assertFails(
        setDoc(
          doc(db, 'users', uid),
          buildM1CreateUserPayload(uid, { adminUpdatedBy: uid })
        )
      );
      await assertFails(
        setDoc(
          doc(db, 'users', uid),
          buildM1CreateUserPayload(uid, { adminUpdatedAt: serverTimestamp() })
        )
      );
      await assertFails(
        setDoc(
          doc(db, 'users', uid),
          buildM1CreateUserPayload(uid, { validUntil: Timestamp.now() })
        )
      );
      // Spoof uid or extra undeclared field
      await assertFails(
        setDoc(doc(db, 'users', uid), buildM1CreateUserPayload(uid, { uid: 'other_user' }))
      );
      await assertFails(
        setDoc(doc(db, 'users', uid), buildM1CreateUserPayload(uid, { isAdmin: true }))
      );
    });

    it('denies privilege escalation and Dirty Dozen payloads on owner /users update', async () => {
      await seedUser('member_1');
      const db = dbFor(testEnv.authenticatedContext('member_1'));

      await assertFails(
        updateDoc(doc(db, 'users', 'member_1'), { role: 'admin', updatedAt: serverTimestamp() })
      );
      await assertFails(
        updateDoc(doc(db, 'users', 'member_1'), { isVerified: true, updatedAt: serverTimestamp() })
      );
      await assertFails(
        updateDoc(doc(db, 'users', 'member_1'), {
          verificationStatus: 'verified',
          updatedAt: serverTimestamp(),
        })
      );
      await assertFails(
        updateDoc(doc(db, 'users', 'member_1'), {
          accountStatus: 'active',
          updatedAt: serverTimestamp(),
        })
      );
      await assertFails(
        updateDoc(doc(db, 'users', 'member_1'), {
          verifications: ['Google Verified Account', 'Government ID Verified'],
          updatedAt: serverTimestamp(),
        })
      );
      await assertFails(
        updateDoc(doc(db, 'users', 'member_1'), {
          verificationNote: 'Self-verified',
          updatedAt: serverTimestamp(),
        })
      );
      await assertFails(
        updateDoc(doc(db, 'users', 'member_1'), {
          validUntil: Timestamp.now(),
          updatedAt: serverTimestamp(),
        })
      );
      await assertFails(
        updateDoc(doc(db, 'users', 'member_1'), {
          adminUpdatedAt: serverTimestamp(),
          adminUpdatedBy: 'member_1',
          updatedAt: serverTimestamp(),
        })
      );
      await assertFails(
        updateDoc(doc(db, 'users', 'member_1'), {
          createdAt: Timestamp.fromMillis(1000),
          updatedAt: serverTimestamp(),
        })
      );
      await assertFails(
        updateDoc(doc(db, 'users', 'member_1'), {
          headline: 'Backdated',
          updatedAt: Timestamp.fromMillis(1000),
        })
      );
      await assertFails(
        updateDoc(doc(db, 'users', 'member_1'), {
          age: 15,
          updatedAt: serverTimestamp(),
        })
      );
    });

    it('denies PII writes and verification/status forgery by owners on /publicProfiles', async () => {
      await seedPublicProfile('member_1');
      const db = dbFor(testEnv.authenticatedContext('member_1'));

      // Create with PII or forged verification
      await assertFails(
        setDoc(
          doc(db, 'publicProfiles', 'member_2'),
          buildM1PublicProfilePayload('member_2', { isCreate: true })
        )
      );

      const newOwnerDb = dbFor(testEnv.authenticatedContext('member_new'));
      await assertFails(
        setDoc(
          doc(newOwnerDb, 'publicProfiles', 'member_new'),
          buildM1PublicProfilePayload('member_new', {
            isCreate: true,
            overrides: { email: 'leak@parinay.example' },
          })
        )
      );
      await assertFails(
        setDoc(
          doc(newOwnerDb, 'publicProfiles', 'member_new'),
          buildM1PublicProfilePayload('member_new', {
            isCreate: true,
            overrides: { phone: '+91 9999999999' },
          })
        )
      );
      await assertFails(
        setDoc(
          doc(newOwnerDb, 'publicProfiles', 'member_new'),
          buildM1PublicProfilePayload('member_new', {
            isCreate: true,
            overrides: { isVerified: true },
          })
        )
      );
      await assertFails(
        setDoc(
          doc(newOwnerDb, 'publicProfiles', 'member_new'),
          buildM1PublicProfilePayload('member_new', {
            isCreate: true,
            overrides: { verificationStatus: 'verified' },
          })
        )
      );
      await assertFails(
        setDoc(
          doc(newOwnerDb, 'publicProfiles', 'member_new'),
          buildM1PublicProfilePayload('member_new', {
            isCreate: true,
            overrides: { verifications: ['Government ID Verified'] },
          })
        )
      );

      // Update with PII or forged moderation fields
      await assertFails(
        updateDoc(doc(db, 'publicProfiles', 'member_1'), {
          email: 'leak@parinay.example',
          updatedAt: serverTimestamp(),
        })
      );
      await assertFails(
        updateDoc(doc(db, 'publicProfiles', 'member_1'), {
          phone: '+91 98200 11223',
          updatedAt: serverTimestamp(),
        })
      );
      await assertFails(
        updateDoc(doc(db, 'publicProfiles', 'member_1'), {
          isVerified: true,
          updatedAt: serverTimestamp(),
        })
      );
      await assertFails(
        updateDoc(doc(db, 'publicProfiles', 'member_1'), {
          verificationStatus: 'verified',
          updatedAt: serverTimestamp(),
        })
      );
      await assertFails(
        updateDoc(doc(db, 'publicProfiles', 'member_1'), {
          accountStatus: 'active',
          updatedAt: serverTimestamp(),
        })
      );
      await assertFails(
        updateDoc(doc(db, 'publicProfiles', 'member_1'), {
          verifications: ['Google Verified Account', 'Concierge Vetted'],
          updatedAt: serverTimestamp(),
        })
      );

      // Owner cannot create /publicProfiles with elevated membershipTier or forbidden admin keys
      await assertFails(
        setDoc(
          doc(newOwnerDb, 'publicProfiles', 'member_new'),
          buildM1PublicProfilePayload('member_new', {
            isCreate: true,
            overrides: { membershipTier: 'elite' },
          })
        )
      );
      await assertFails(
        setDoc(
          doc(newOwnerDb, 'publicProfiles', 'member_new'),
          buildM1PublicProfilePayload('member_new', {
            isCreate: true,
            overrides: { adminUpdatedAt: serverTimestamp() },
          })
        )
      );

      // Owner cannot update /publicProfiles with invalid membershipTier or forbidden admin keys
      await assertFails(
        updateDoc(doc(db, 'publicProfiles', 'member_1'), {
          membershipTier: 'vip',
          updatedAt: serverTimestamp(),
        })
      );
      await assertFails(
        updateDoc(doc(db, 'publicProfiles', 'member_1'), {
          adminUpdatedAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );
      await assertFails(
        updateDoc(doc(db, 'publicProfiles', 'member_1'), {
          validUntil: Timestamp.now(),
          updatedAt: serverTimestamp(),
        })
      );

      // Regular member self-upgrade of membershipTier ('premium' / 'elite') is DENIED on both /users and /publicProfiles
      await assertFails(
        updateDoc(doc(db, 'publicProfiles', 'member_1'), {
          membershipTier: 'premium',
          updatedAt: serverTimestamp(),
        })
      );
      await assertFails(
        updateDoc(doc(db, 'publicProfiles', 'member_1'), {
          membershipTier: 'elite',
          updatedAt: serverTimestamp(),
        })
      );
      await assertFails(
        setDoc(
          doc(db, 'publicProfiles', 'member_1'),
          buildM1PublicProfilePayload('member_1', {
            isCreate: false,
            membershipTier: 'premium',
          }),
          { merge: true }
        )
      );

      await seedUser('member_essential', { membershipTier: 'essential' });
      const essentialDb = dbFor(testEnv.authenticatedContext('member_essential'));
      await assertFails(
        updateDoc(doc(essentialDb, 'users', 'member_essential'), {
          membershipTier: 'premium',
          updatedAt: serverTimestamp(),
        })
      );
      await assertFails(
        updateDoc(doc(essentialDb, 'users', 'member_essential'), {
          membershipTier: 'elite',
          updatedAt: serverTimestamp(),
        })
      );
      // Owner creating /publicProfiles with 'elite' when /users/{uid} is 'essential' is DENIED
      await assertFails(
        setDoc(
          doc(essentialDb, 'publicProfiles', 'member_essential'),
          buildM1PublicProfilePayload('member_essential', {
            isCreate: true,
            membershipTier: 'elite',
          })
        )
      );
      // Owner creating /publicProfiles with 'essential' passes
      await assertSucceeds(
        setDoc(
          doc(essentialDb, 'publicProfiles', 'member_essential'),
          buildM1PublicProfilePayload('member_essential', {
            isCreate: true,
            membershipTier: 'essential',
          })
        )
      );
    });
  });

  describe('3. Moderator RBAC & Staff Moderation Batches', () => {
    it('allows active moderator (doc role or custom claim) to read/list /users and execute M1 verification & status batches', async () => {
      await seedUser('mod_1', { role: 'moderator', accountStatus: 'active' });
      await seedUser('member_1');
      await seedPublicProfile('member_1');

      const modDb = dbFor(testEnv.authenticatedContext('mod_1'));

      // get & list /users
      await assertSucceeds(getDoc(doc(modDb, 'users', 'member_1')));
      const listSnap = await assertSucceeds(getDocs(collection(modDb, 'users')));
      assert.equal(listSnap.size, 2);

      // Simulate M1 updateAdminMemberVerification writeBatch
      const verifyBatch = writeBatch(modDb);
      verifyBatch.update(doc(modDb, 'users', 'member_1'), {
        verificationStatus: 'verified',
        isVerified: true,
        verifications: ['Google Verified Account', 'Government ID Verified'],
        verificationNote: 'ID document verified',
        accountStatus: 'active',
        updatedAt: serverTimestamp(),
        adminUpdatedAt: serverTimestamp(),
        adminUpdatedBy: 'mod_1',
      });
      verifyBatch.set(
        doc(modDb, 'publicProfiles', 'member_1'),
        buildM1PublicProfilePayload('member_1', {
          includeModerationFields: true,
          verifications: ['Google Verified Account', 'Government ID Verified'],
          accountStatus: 'active',
          verificationStatus: 'verified',
          isVerified: true,
        }),
        { merge: true }
      );
      verifyBatch.set(doc(collection(modDb, 'adminAuditLogs')), {
        adminId: 'mod_1',
        adminEmail: 'mod1@parinay.example',
        action: 'verify_member',
        targetUid: 'member_1',
        metadata: {
          verificationStatus: 'verified',
          isVerified: true,
        },
        createdAt: serverTimestamp(),
      });
      await assertSucceeds(verifyBatch.commit());

      // Simulate M1 updateAdminMemberStatus writeBatch
      const statusBatch = writeBatch(modDb);
      statusBatch.update(doc(modDb, 'users', 'member_1'), {
        accountStatus: 'suspended',
        updatedAt: serverTimestamp(),
        adminUpdatedAt: serverTimestamp(),
        adminUpdatedBy: 'mod_1',
      });
      statusBatch.set(
        doc(modDb, 'publicProfiles', 'member_1'),
        buildM1PublicProfilePayload('member_1', {
          includeModerationFields: true,
          verifications: ['Google Verified Account', 'Government ID Verified'],
          accountStatus: 'suspended',
          verificationStatus: 'verified',
          isVerified: true,
        }),
        { merge: true }
      );
      statusBatch.set(doc(collection(modDb, 'adminAuditLogs')), {
        adminId: 'mod_1',
        adminEmail: 'mod1@parinay.example',
        action: 'update_status',
        targetUid: 'member_1',
        metadata: {
          previousStatus: 'active',
          accountStatus: 'suspended',
          reason: 'Pending review',
        },
        createdAt: serverTimestamp(),
      });
      await assertSucceeds(statusBatch.commit());

      // Custom-claim moderator without a /users/{uid} doc can also list /users
      const claimModDb = dbFor(
        testEnv.authenticatedContext('mod_claim', { role: 'moderator' })
      );
      await assertSucceeds(getDocs(collection(claimModDb, 'users')));

      // Moderator verifying a 'premium' member who does NOT yet have /publicProfiles/{uid} succeeds
      await seedUser('premium_no_pub', { membershipTier: 'premium', accountStatus: 'pending_verification' });
      const modPremiumBatch = writeBatch(modDb);
      modPremiumBatch.update(doc(modDb, 'users', 'premium_no_pub'), {
        verificationStatus: 'verified',
        isVerified: true,
        verifications: ['Google Verified Account', 'Government ID Verified'],
        verificationNote: 'Verified premium member',
        accountStatus: 'active',
        updatedAt: serverTimestamp(),
        adminUpdatedAt: serverTimestamp(),
        adminUpdatedBy: 'mod_1',
      });
      modPremiumBatch.set(
        doc(modDb, 'publicProfiles', 'premium_no_pub'),
        buildM1PublicProfilePayload('premium_no_pub', {
          includeModerationFields: true,
          membershipTier: 'premium',
          verifications: ['Google Verified Account', 'Government ID Verified'],
          accountStatus: 'active',
          verificationStatus: 'verified',
          isVerified: true,
        }),
        { merge: true }
      );
      modPremiumBatch.set(doc(collection(modDb, 'adminAuditLogs')), {
        adminId: 'mod_1',
        adminEmail: 'mod1@parinay.example',
        action: 'verify_member',
        targetUid: 'premium_no_pub',
        metadata: { verificationStatus: 'verified' },
        createdAt: serverTimestamp(),
      });
      await assertSucceeds(modPremiumBatch.commit());

      // Moderator suspending an 'elite' member who does NOT yet have /publicProfiles/{uid} succeeds
      await seedUser('elite_no_pub', { membershipTier: 'elite', accountStatus: 'active' });
      const modEliteSuspendBatch = writeBatch(modDb);
      modEliteSuspendBatch.update(doc(modDb, 'users', 'elite_no_pub'), {
        accountStatus: 'suspended',
        updatedAt: serverTimestamp(),
        adminUpdatedAt: serverTimestamp(),
        adminUpdatedBy: 'mod_1',
      });
      modEliteSuspendBatch.set(
        doc(modDb, 'publicProfiles', 'elite_no_pub'),
        buildM1PublicProfilePayload('elite_no_pub', {
          includeModerationFields: true,
          membershipTier: 'elite',
          accountStatus: 'suspended',
        }),
        { merge: true }
      );
      await assertSucceeds(modEliteSuspendBatch.commit());

      // Moderator creating missing /publicProfiles for an 'essential' user with escalated 'elite' tier is DENIED
      await seedUser('essential_no_pub', { membershipTier: 'essential', accountStatus: 'active' });
      await assertFails(
        setDoc(
          doc(modDb, 'publicProfiles', 'essential_no_pub'),
          buildM1PublicProfilePayload('essential_no_pub', {
            includeModerationFields: true,
            membershipTier: 'elite',
          })
        )
      );
    });

    it('denies moderator from changing membershipTier, validUntil, role, or suspending/banning self', async () => {
      await seedUser('mod_1', { role: 'moderator', accountStatus: 'active' });
      await seedUser('member_1');
      await seedPublicProfile('member_1');

      const modDb = dbFor(testEnv.authenticatedContext('mod_1'));

      // Cannot mutate membershipTier on /users
      await assertFails(
        updateDoc(doc(modDb, 'users', 'member_1'), {
          membershipTier: 'elite',
          updatedAt: serverTimestamp(),
          adminUpdatedAt: serverTimestamp(),
          adminUpdatedBy: 'mod_1',
        })
      );

      // Cannot mutate validUntil on /users
      await assertFails(
        updateDoc(doc(modDb, 'users', 'member_1'), {
          validUntil: Timestamp.fromDate(new Date('2027-01-01T00:00:00.000Z')),
          updatedAt: serverTimestamp(),
          adminUpdatedAt: serverTimestamp(),
          adminUpdatedBy: 'mod_1',
        })
      );

      // Cannot mutate membershipTier on /publicProfiles
      await assertFails(
        updateDoc(doc(modDb, 'publicProfiles', 'member_1'), {
          membershipTier: 'elite',
          updatedAt: serverTimestamp(),
        })
      );

      // Cannot mutate role
      await assertFails(
        updateDoc(doc(modDb, 'users', 'member_1'), {
          role: 'admin',
          updatedAt: serverTimestamp(),
          adminUpdatedAt: serverTimestamp(),
          adminUpdatedBy: 'mod_1',
        })
      );

      // Cannot suspend or ban self
      await assertFails(
        updateDoc(doc(modDb, 'users', 'mod_1'), {
          accountStatus: 'suspended',
          updatedAt: serverTimestamp(),
          adminUpdatedAt: serverTimestamp(),
          adminUpdatedBy: 'mod_1',
        })
      );
      await assertFails(
        updateDoc(doc(modDb, 'users', 'mod_1'), {
          accountStatus: 'banned',
          updatedAt: serverTimestamp(),
          adminUpdatedAt: serverTimestamp(),
          adminUpdatedBy: 'mod_1',
        })
      );

      // Suspended moderator loses staff access
      await seedUser('mod_suspended', { role: 'moderator', accountStatus: 'suspended' });
      const suspendedModDb = dbFor(testEnv.authenticatedContext('mod_suspended'));
      await assertFails(getDocs(collection(suspendedModDb, 'users')));
      await assertFails(getDoc(doc(suspendedModDb, 'users', 'member_1')));
    });
  });

  describe('4. Full Admin RBAC, Tier Management & Audit Log Immutability', () => {
    it('allows full admin (doc role or custom claim) to update membershipTier + validUntil via M1 writeBatch and read/list audit logs', async () => {
      await seedUser('admin_1', { role: 'admin', accountStatus: 'active' });
      await seedUser('member_1');
      await seedPublicProfile('member_1');

      const adminDb = dbFor(testEnv.authenticatedContext('admin_1'));

      // Upgrade to elite with validUntil timestamp
      const validUntilDate = new Date('2027-06-30T00:00:00.000Z');
      const upgradeBatch = writeBatch(adminDb);
      upgradeBatch.update(doc(adminDb, 'users', 'member_1'), {
        membershipTier: 'elite',
        validUntil: Timestamp.fromDate(validUntilDate),
        updatedAt: serverTimestamp(),
        adminUpdatedAt: serverTimestamp(),
        adminUpdatedBy: 'admin_1',
      });
      upgradeBatch.set(
        doc(adminDb, 'publicProfiles', 'member_1'),
        buildM1PublicProfilePayload('member_1', {
          includeModerationFields: true,
          membershipTier: 'elite',
        }),
        { merge: true }
      );
      const logRef = doc(collection(adminDb, 'adminAuditLogs'));
      upgradeBatch.set(logRef, {
        adminId: 'admin_1',
        adminEmail: 'admin1@parinay.example',
        action: 'update_tier',
        targetUid: 'member_1',
        metadata: {
          previousTier: 'essential',
          membershipTier: 'elite',
          validUntil: validUntilDate.toISOString(),
        },
        createdAt: serverTimestamp(),
      });
      await assertSucceeds(upgradeBatch.commit());

      // Downgrade to essential with validUntil: null
      const downgradeBatch = writeBatch(adminDb);
      downgradeBatch.update(doc(adminDb, 'users', 'member_1'), {
        membershipTier: 'essential',
        validUntil: null,
        updatedAt: serverTimestamp(),
        adminUpdatedAt: serverTimestamp(),
        adminUpdatedBy: 'admin_1',
      });
      downgradeBatch.set(
        doc(adminDb, 'publicProfiles', 'member_1'),
        buildM1PublicProfilePayload('member_1', {
          includeModerationFields: true,
          membershipTier: 'essential',
        }),
        { merge: true }
      );
      await assertSucceeds(downgradeBatch.commit());

      // Read & list adminAuditLogs allowed for staff
      await assertSucceeds(getDoc(logRef));
      const logsSnap = await assertSucceeds(getDocs(collection(adminDb, 'adminAuditLogs')));
      assert.equal(logsSnap.size, 1);

      // Update & delete on adminAuditLogs strictly denied even for full admin
      await assertFails(updateDoc(logRef, { action: 'tampered' }));
      await assertFails(deleteDoc(logRef));

      // Custom-claim admin (claims.admin === true) & superadmin can update tier too
      const claimAdminDb = dbFor(
        testEnv.authenticatedContext('claim_admin', { admin: true })
      );
      await assertSucceeds(
        updateDoc(doc(claimAdminDb, 'users', 'member_1'), {
          membershipTier: 'premium',
          updatedAt: serverTimestamp(),
          adminUpdatedAt: serverTimestamp(),
          adminUpdatedBy: 'claim_admin',
        })
      );

      // Admin verifying their own staff profile (hits Branch A false -> Branch B true) MUST succeed
      await assertSucceeds(
        updateDoc(doc(adminDb, 'users', 'admin_1'), {
          verificationStatus: 'verified',
          isVerified: true,
          verifications: ['Google Verified Account', 'Concierge Vetted'],
          verificationNote: 'Staff self-verification allowed',
          updatedAt: serverTimestamp(),
          adminUpdatedAt: serverTimestamp(),
          adminUpdatedBy: 'admin_1',
        })
      );
    });

    it('denies full admin from mutating role, forging adminUpdatedBy, or banning themselves', async () => {
      await seedUser('admin_1', { role: 'admin', accountStatus: 'active' });
      await seedUser('member_1');

      const adminDb = dbFor(testEnv.authenticatedContext('admin_1'));

      // Role is never mutable from client rules
      await assertFails(
        updateDoc(doc(adminDb, 'users', 'member_1'), {
          role: 'superadmin',
          updatedAt: serverTimestamp(),
          adminUpdatedAt: serverTimestamp(),
          adminUpdatedBy: 'admin_1',
        })
      );

      // Cannot spoof adminUpdatedBy to another uid
      await assertFails(
        updateDoc(doc(adminDb, 'users', 'member_1'), {
          membershipTier: 'premium',
          updatedAt: serverTimestamp(),
          adminUpdatedAt: serverTimestamp(),
          adminUpdatedBy: 'someone_else',
        })
      );

      // Cannot self-ban or self-suspend
      await assertFails(
        updateDoc(doc(adminDb, 'users', 'admin_1'), {
          accountStatus: 'banned',
          updatedAt: serverTimestamp(),
          adminUpdatedAt: serverTimestamp(),
          adminUpdatedBy: 'admin_1',
        })
      );

      // Banned or suspended custom-claim admin loses staff access AND cannot self-reactivate
      await seedUser('claim_banned_admin', { role: 'admin', accountStatus: 'banned' });
      const bannedClaimAdminDb = dbFor(
        testEnv.authenticatedContext('claim_banned_admin', { admin: true, role: 'admin' })
      );
      await assertFails(getDocs(collection(bannedClaimAdminDb, 'users')));
      await assertFails(getDoc(doc(bannedClaimAdminDb, 'users', 'member_1')));
      await assertFails(
        updateDoc(doc(bannedClaimAdminDb, 'users', 'member_1'), {
          membershipTier: 'elite',
          updatedAt: serverTimestamp(),
          adminUpdatedAt: serverTimestamp(),
          adminUpdatedBy: 'claim_banned_admin',
        })
      );
      await assertFails(
        updateDoc(doc(bannedClaimAdminDb, 'users', 'claim_banned_admin'), {
          accountStatus: 'active',
          updatedAt: serverTimestamp(),
          adminUpdatedAt: serverTimestamp(),
          adminUpdatedBy: 'claim_banned_admin',
        })
      );

      await seedUser('claim_suspended_mod', { role: 'moderator', accountStatus: 'suspended' });
      const suspendedClaimModDb = dbFor(
        testEnv.authenticatedContext('claim_suspended_mod', { role: 'moderator' })
      );
      await assertFails(getDocs(collection(suspendedClaimModDb, 'users')));
      await assertFails(
        updateDoc(doc(suspendedClaimModDb, 'users', 'claim_suspended_mod'), {
          accountStatus: 'active',
          updatedAt: serverTimestamp(),
          adminUpdatedAt: serverTimestamp(),
          adminUpdatedBy: 'claim_suspended_mod',
        })
      );
    });
  });

  describe('5. /interests/{interestId} Rules Enforcement', () => {
    it('allows participant getDoc on non-existent doc and denies 3rd party', async () => {
      const uidADb = dbFor(testEnv.authenticatedContext('uidA'));
      const uidBDb = dbFor(testEnv.authenticatedContext('uidB'));
      const uidCDb = dbFor(testEnv.authenticatedContext('uidC'));

      await assertSucceeds(getDoc(doc(uidADb, 'interests', 'uidA_uidB')));
      await assertSucceeds(getDoc(doc(uidADb, 'interests', 'uidB_uidA')));
      await assertSucceeds(getDoc(doc(uidBDb, 'interests', 'uidA_uidB')));
      await assertFails(getDoc(doc(uidCDb, 'interests', 'uidA_uidB')));
    });

    it('enforces sent-only canonical create, role-gated transitions, key allowlist, and 3rd party denial', async () => {
      const uidADb = dbFor(testEnv.authenticatedContext('uidA'));
      const uidBDb = dbFor(testEnv.authenticatedContext('uidB'));
      const uidCDb = dbFor(testEnv.authenticatedContext('uidC'));

      // Invalid creates: status 'mutual', non-canonical ID, self-interest, spoofed senderId, extra keys
      await assertFails(
        setDoc(doc(uidADb, 'interests', 'uidA_uidB'), {
          senderId: 'uidA',
          receiverId: 'uidB',
          status: 'mutual',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );
      await assertFails(
        setDoc(doc(uidADb, 'interests', 'uidB_uidA'), {
          senderId: 'uidA',
          receiverId: 'uidB',
          status: 'sent',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );
      await assertFails(
        setDoc(doc(uidADb, 'interests', 'uidA_uidA'), {
          senderId: 'uidA',
          receiverId: 'uidA',
          status: 'sent',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );
      await assertFails(
        setDoc(doc(uidADb, 'interests', 'uidB_uidC'), {
          senderId: 'uidB',
          receiverId: 'uidC',
          status: 'sent',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );
      await assertFails(
        setDoc(doc(uidADb, 'interests', 'uidA_uidB'), {
          senderId: 'uidA',
          receiverId: 'uidB',
          status: 'sent',
          injectedNote: 'bypass',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );

      // Valid canonical create with status: 'sent'
      await assertSucceeds(
        setDoc(doc(uidADb, 'interests', 'uidA_uidB'), {
          senderId: 'uidA',
          receiverId: 'uidB',
          status: 'sent',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );

      // Sender cannot self-mark 'mutual' or 'declined'
      await assertFails(
        updateDoc(doc(uidADb, 'interests', 'uidA_uidB'), {
          status: 'mutual',
          updatedAt: serverTimestamp(),
        })
      );
      await assertFails(
        updateDoc(doc(uidADb, 'interests', 'uidA_uidB'), {
          status: 'declined',
          updatedAt: serverTimestamp(),
        })
      );

      // Key injection or createdAt tampering on update is denied
      await assertFails(
        updateDoc(doc(uidADb, 'interests', 'uidA_uidB'), {
          status: 'withdrawn',
          extraField: true,
          updatedAt: serverTimestamp(),
        })
      );
      await assertFails(
        updateDoc(doc(uidADb, 'interests', 'uidA_uidB'), {
          status: 'withdrawn',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );

      // Sender can withdraw ('sent' -> 'withdrawn') and re-send ('withdrawn' -> 'sent')
      await assertSucceeds(
        updateDoc(doc(uidADb, 'interests', 'uidA_uidB'), {
          status: 'withdrawn',
          updatedAt: serverTimestamp(),
        })
      );
      await assertSucceeds(
        updateDoc(doc(uidADb, 'interests', 'uidA_uidB'), {
          status: 'sent',
          updatedAt: serverTimestamp(),
        })
      );

      // 3rd party cannot read, update, or delete
      await assertFails(getDoc(doc(uidCDb, 'interests', 'uidA_uidB')));
      await assertFails(
        updateDoc(doc(uidCDb, 'interests', 'uidA_uidB'), {
          status: 'mutual',
          updatedAt: serverTimestamp(),
        })
      );
      await assertFails(deleteDoc(doc(uidADb, 'interests', 'uidA_uidB')));
      await assertFails(deleteDoc(doc(uidBDb, 'interests', 'uidA_uidB')));

      // Receiver can accept ('sent' -> 'mutual')
      await assertSucceeds(
        updateDoc(doc(uidBDb, 'interests', 'uidA_uidB'), {
          status: 'mutual',
          updatedAt: serverTimestamp(),
        })
      );

      // Receiver can decline a fresh sent interest, and sender CANNOT re-open declined interest
      await assertSucceeds(
        setDoc(doc(uidADb, 'interests', 'uidA_uidC'), {
          senderId: 'uidA',
          receiverId: 'uidC',
          status: 'sent',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );
      await assertSucceeds(
        updateDoc(doc(uidCDb, 'interests', 'uidA_uidC'), {
          status: 'declined',
          updatedAt: serverTimestamp(),
        })
      );
      await assertFails(
        updateDoc(doc(uidADb, 'interests', 'uidA_uidC'), {
          status: 'sent',
          updatedAt: serverTimestamp(),
        })
      );
    });
  });

  describe('6. /conversations & /messages Rules Enforcement', () => {
    it('enforces non-existent getDoc gating, canonical ID + mutual interest on create, and blocks participant injection', async () => {
      const uidADb = dbFor(testEnv.authenticatedContext('uidA'));
      const uidBDb = dbFor(testEnv.authenticatedContext('uidB'));
      const uidCDb = dbFor(testEnv.authenticatedContext('uidC'));

      // Non-existent getDoc succeeds for participant, fails for 3rd party
      await assertSucceeds(getDoc(doc(uidADb, 'conversations', 'uidA__uidB')));
      await assertSucceeds(getDoc(doc(uidBDb, 'conversations', 'uidA__uidB')));
      await assertFails(getDoc(doc(uidCDb, 'conversations', 'uidA__uidB')));

      // Unsolicited conversation creation without mutual interest fails
      await assertFails(
        setDoc(doc(uidADb, 'conversations', 'uidA__uidB'), {
          participants: ['uidA', 'uidB'],
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );

      // Even a 'sent' (non-mutual) interest is insufficient to create a conversation
      await testEnv.withSecurityRulesDisabled(async (ctx) => {
        await setDoc(doc(dbFor(ctx), 'interests', 'uidA_uidB'), {
          senderId: 'uidA',
          receiverId: 'uidB',
          status: 'sent',
          createdAt: Timestamp.now(),
          updatedAt: Timestamp.now(),
        });
      });
      await assertFails(
        setDoc(doc(uidADb, 'conversations', 'uidA__uidB'), {
          participants: ['uidA', 'uidB'],
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );

      // Upgrade interest to 'mutual'
      await testEnv.withSecurityRulesDisabled(async (ctx) => {
        await updateDoc(doc(dbFor(ctx), 'interests', 'uidA_uidB'), {
          status: 'mutual',
          updatedAt: Timestamp.now(),
        });
      });

      // Unsorted participants, non-canonical ID, or 3-party participant injection on create fail
      await assertFails(
        setDoc(doc(uidADb, 'conversations', 'uidB__uidA'), {
          participants: ['uidB', 'uidA'],
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );
      await assertFails(
        setDoc(doc(uidADb, 'conversations', 'uidA__uidB'), {
          participants: ['uidA', 'uidB', 'uidC'],
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );
      await assertFails(
        setDoc(doc(uidCDb, 'conversations', 'uidA__uidB'), {
          participants: ['uidA', 'uidB'],
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );

      // Valid canonical create succeeds once mutual interest exists
      await assertSucceeds(
        setDoc(doc(uidADb, 'conversations', 'uidA__uidB'), {
          participants: ['uidA', 'uidB'],
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );

      // Update allows updatedAt touch, denies participant injection or createdAt mutation
      await assertSucceeds(
        updateDoc(doc(uidBDb, 'conversations', 'uidA__uidB'), {
          updatedAt: serverTimestamp(),
        })
      );
      await assertFails(
        updateDoc(doc(uidADb, 'conversations', 'uidA__uidB'), {
          participants: ['uidA', 'uidB', 'uidC'],
          updatedAt: serverTimestamp(),
        })
      );
      await assertFails(
        updateDoc(doc(uidADb, 'conversations', 'uidA__uidB'), {
          createdAt: Timestamp.fromMillis(1000),
          updatedAt: serverTimestamp(),
        })
      );

      // 3rd party cannot read, update, or delete conversation
      await assertFails(getDoc(doc(uidCDb, 'conversations', 'uidA__uidB')));
      await assertFails(
        updateDoc(doc(uidCDb, 'conversations', 'uidA__uidB'), { updatedAt: serverTimestamp() })
      );
      await assertFails(deleteDoc(doc(uidADb, 'conversations', 'uidA__uidB')));
    });

    it('enforces participant-only message read/create, senderId integrity, schema bounds, and immutability', async () => {
      await testEnv.withSecurityRulesDisabled(async (ctx) => {
        const db = dbFor(ctx);
        await setDoc(doc(db, 'conversations', 'uidA__uidB'), {
          participants: ['uidA', 'uidB'],
          createdAt: Timestamp.now(),
          updatedAt: Timestamp.now(),
        });
      });

      const uidADb = dbFor(testEnv.authenticatedContext('uidA'));
      const uidBDb = dbFor(testEnv.authenticatedContext('uidB'));
      const uidCDb = dbFor(testEnv.authenticatedContext('uidC'));

      // Valid text, voice, and attachment messages succeed
      await assertSucceeds(
        setDoc(doc(uidADb, 'conversations', 'uidA__uidB', 'messages', 'msg_1'), {
          senderId: 'uidA',
          text: 'Hello, lovely to connect!',
          type: 'text',
          createdAt: serverTimestamp(),
        })
      );
      await assertSucceeds(
        setDoc(doc(uidBDb, 'conversations', 'uidA__uidB', 'messages', 'msg_2'), {
          senderId: 'uidB',
          text: 'Sent a voice note',
          type: 'voice',
          voiceDuration: '0:24',
          createdAt: serverTimestamp(),
        })
      );
      await assertSucceeds(
        setDoc(doc(uidADb, 'conversations', 'uidA__uidB', 'messages', 'msg_3'), {
          senderId: 'uidA',
          text: 'Family biodata attached',
          type: 'attachment',
          attachmentName: 'biodata.pdf',
          createdAt: serverTimestamp(),
        })
      );

      // Participants can read messages; 3rd party is denied
      await assertSucceeds(getDocs(collection(uidBDb, 'conversations', 'uidA__uidB', 'messages')));
      await assertFails(getDoc(doc(uidCDb, 'conversations', 'uidA__uidB', 'messages', 'msg_1')));
      await assertFails(getDocs(collection(uidCDb, 'conversations', 'uidA__uidB', 'messages')));

      // 3rd party create denied
      await assertFails(
        setDoc(doc(uidCDb, 'conversations', 'uidA__uidB', 'messages', 'msg_intrude'), {
          senderId: 'uidC',
          text: 'Intruding',
          type: 'text',
          createdAt: serverTimestamp(),
        })
      );

      // Sender spoofing, invalid type, oversized text/attachmentName/voiceDuration, backdated timestamp, extra keys denied
      await assertFails(
        setDoc(doc(uidADb, 'conversations', 'uidA__uidB', 'messages', 'msg_spoof'), {
          senderId: 'uidB',
          text: 'Spoofed message',
          type: 'text',
          createdAt: serverTimestamp(),
        })
      );
      await assertFails(
        setDoc(doc(uidADb, 'conversations', 'uidA__uidB', 'messages', 'msg_bad_type'), {
          senderId: 'uidA',
          text: 'Bad type',
          type: 'system',
          createdAt: serverTimestamp(),
        })
      );
      await assertFails(
        setDoc(doc(uidADb, 'conversations', 'uidA__uidB', 'messages', 'msg_long'), {
          senderId: 'uidA',
          text: 'x'.repeat(2001),
          type: 'text',
          createdAt: serverTimestamp(),
        })
      );
      await assertFails(
        setDoc(doc(uidADb, 'conversations', 'uidA__uidB', 'messages', 'msg_bad_attach'), {
          senderId: 'uidA',
          text: 'Attached',
          type: 'attachment',
          attachmentName: 'a'.repeat(201),
          createdAt: serverTimestamp(),
        })
      );
      await assertFails(
        setDoc(doc(uidADb, 'conversations', 'uidA__uidB', 'messages', 'msg_bad_voice'), {
          senderId: 'uidA',
          text: 'Voice',
          type: 'voice',
          voiceDuration: 'v'.repeat(33),
          createdAt: serverTimestamp(),
        })
      );
      await assertFails(
        setDoc(doc(uidADb, 'conversations', 'uidA__uidB', 'messages', 'msg_backdate'), {
          senderId: 'uidA',
          text: 'Backdated',
          type: 'text',
          createdAt: Timestamp.fromMillis(1000),
        })
      );
      await assertFails(
        setDoc(doc(uidADb, 'conversations', 'uidA__uidB', 'messages', 'msg_extra'), {
          senderId: 'uidA',
          text: 'Extra',
          type: 'text',
          injected: true,
          createdAt: serverTimestamp(),
        })
      );

      // Messages are immutable (update & delete denied even for sender)
      await assertFails(
        updateDoc(doc(uidADb, 'conversations', 'uidA__uidB', 'messages', 'msg_1'), {
          text: 'Edited',
        })
      );
      await assertFails(deleteDoc(doc(uidADb, 'conversations', 'uidA__uidB', 'messages', 'msg_1')));
    });
  });

  describe('7. /users/{uid}/familyMembers & familyIntros Rules Enforcement', () => {
    it('allows owner CRUD within schema bounds and denies invalid payloads or other-user access', async () => {
      const ownerDb = dbFor(testEnv.authenticatedContext('member_1'));
      const otherDb = dbFor(testEnv.authenticatedContext('member_2'));

      const validMember = {
        id: 'fam_1',
        name: 'Meenakshi Mehta',
        relationship: 'Mother',
        contact: 'meenakshi@parinay.example',
        status: 'Invitation Sent',
        permissions: {
          viewShortlist: true,
          viewFullProfiles: false,
          suggestMatches: true,
          joinIntroductions: true,
        },
      };

      await assertSucceeds(setDoc(doc(ownerDb, 'users', 'member_1', 'familyMembers', 'fam_1'), validMember));
      await assertSucceeds(getDoc(doc(ownerDb, 'users', 'member_1', 'familyMembers', 'fam_1')));
      await assertSucceeds(
        updateDoc(doc(ownerDb, 'users', 'member_1', 'familyMembers', 'fam_1'), {
          status: 'Active',
        })
      );

      // Invalid / oversized familyMember payloads fail
      await assertFails(
        setDoc(doc(ownerDb, 'users', 'member_1', 'familyMembers', 'fam_bad_id'), validMember)
      );
      await assertFails(
        setDoc(doc(ownerDb, 'users', 'member_1', 'familyMembers', 'fam_bad_rel'), {
          ...validMember,
          id: 'fam_bad_rel',
          relationship: 'Stranger',
        })
      );
      await assertFails(
        setDoc(doc(ownerDb, 'users', 'member_1', 'familyMembers', 'fam_oversize'), {
          ...validMember,
          id: 'fam_oversize',
          name: 'N'.repeat(121),
        })
      );
      await assertFails(
        setDoc(doc(ownerDb, 'users', 'member_1', 'familyMembers', 'fam_extra'), {
          ...validMember,
          id: 'fam_extra',
          extra: 'denied',
        })
      );

      // Other user cannot read or write member_1's familyMembers
      await assertFails(getDoc(doc(otherDb, 'users', 'member_1', 'familyMembers', 'fam_1')));
      await assertFails(getDocs(collection(otherDb, 'users', 'member_1', 'familyMembers')));
      await assertFails(
        setDoc(doc(otherDb, 'users', 'member_1', 'familyMembers', 'fam_other'), {
          ...validMember,
          id: 'fam_other',
        })
      );
      await assertFails(
        updateDoc(doc(otherDb, 'users', 'member_1', 'familyMembers', 'fam_1'), { status: 'Active' })
      );
      await assertFails(deleteDoc(doc(otherDb, 'users', 'member_1', 'familyMembers', 'fam_1')));

      // familyIntros CRUD & bounds
      const validIntro = {
        id: 'intro_1',
        profileId: 'groom01',
        requestedBy: 'Meenakshi Mehta (Mother)',
        proposedDate: '2026-12-20',
        proposedTime: '18:00 IST',
        format: 'Private Video Tea',
        status: 'Pending',
        sharedFields: ['Education', 'Family Values'],
        note: 'Warm family tea call.',
      };

      await assertSucceeds(setDoc(doc(ownerDb, 'users', 'member_1', 'familyIntros', 'intro_1'), validIntro));
      await assertSucceeds(getDoc(doc(ownerDb, 'users', 'member_1', 'familyIntros', 'intro_1')));
      await assertSucceeds(
        updateDoc(doc(ownerDb, 'users', 'member_1', 'familyIntros', 'intro_1'), {
          status: 'Confirmed',
        })
      );

      // Invalid / oversized familyIntro payloads fail
      await assertFails(
        setDoc(doc(ownerDb, 'users', 'member_1', 'familyIntros', 'intro_bad_fmt'), {
          ...validIntro,
          id: 'intro_bad_fmt',
          format: 'Unapproved Format',
        })
      );
      await assertFails(
        setDoc(doc(ownerDb, 'users', 'member_1', 'familyIntros', 'intro_long_note'), {
          ...validIntro,
          id: 'intro_long_note',
          note: 'n'.repeat(501),
        })
      );
      await assertFails(
        setDoc(doc(ownerDb, 'users', 'member_1', 'familyIntros', 'intro_many_fields'), {
          ...validIntro,
          id: 'intro_many_fields',
          sharedFields: Array.from({ length: 11 }, (_, i) => `f${i}`),
        })
      );

      // Other user cannot read or write member_1's familyIntros
      await assertFails(getDoc(doc(otherDb, 'users', 'member_1', 'familyIntros', 'intro_1')));
      await assertFails(
        updateDoc(doc(otherDb, 'users', 'member_1', 'familyIntros', 'intro_1'), { status: 'Declined' })
      );
      await assertFails(deleteDoc(doc(otherDb, 'users', 'member_1', 'familyIntros', 'intro_1')));

      // Owner delete succeeds
      await assertSucceeds(deleteDoc(doc(ownerDb, 'users', 'member_1', 'familyIntros', 'intro_1')));
      await assertSucceeds(deleteDoc(doc(ownerDb, 'users', 'member_1', 'familyMembers', 'fam_1')));
    });
  });

  describe('8. /publicProfiles Schema Bounds, photoUrl Validation & Legacy Partial Updates', () => {
    it('allows valid partial updates (including legacy docs) and blocks unsafe photoUrl, negative age, and undeclared keys', async () => {
      // Seed a legacy/minimal publicProfile missing optional fields
      await testEnv.withSecurityRulesDisabled(async (ctx) => {
        await setDoc(doc(dbFor(ctx), 'publicProfiles', 'legacy_pub'), {
          uid: 'legacy_pub',
          name: 'Legacy Member',
          photoProtection: true,
          updatedAt: Timestamp.now(),
        });
      });

      const legacyDb = dbFor(testEnv.authenticatedContext('legacy_pub'));

      // Partial update of photoUrl (Cloudinary / relative path) and headline succeeds
      await assertSucceeds(
        updateDoc(doc(legacyDb, 'publicProfiles', 'legacy_pub'), {
          headline: 'Updated Heritage Architect',
          photoUrl: 'https://res.cloudinary.com/daluokxmc/image/upload/v1/portrait.jpg',
          updatedAt: serverTimestamp(),
        })
      );
      await assertSucceeds(
        updateDoc(doc(legacyDb, 'publicProfiles', 'legacy_pub'), {
          photoUrl: '/src/assets/images/portrait.jpg',
          updatedAt: serverTimestamp(),
        })
      );

      // Rejects javascript: and data: photoUrl, negative age, oversized headline, and undeclared keys
      await assertFails(
        updateDoc(doc(legacyDb, 'publicProfiles', 'legacy_pub'), {
          photoUrl: 'javascript:alert(1)',
          updatedAt: serverTimestamp(),
        })
      );
      await assertFails(
        updateDoc(doc(legacyDb, 'publicProfiles', 'legacy_pub'), {
          photoUrl: 'data:image/png;base64,iVBORw0KGgo=',
          updatedAt: serverTimestamp(),
        })
      );
      await assertFails(
        updateDoc(doc(legacyDb, 'publicProfiles', 'legacy_pub'), {
          age: -5,
          updatedAt: serverTimestamp(),
        })
      );
      await assertFails(
        updateDoc(doc(legacyDb, 'publicProfiles', 'legacy_pub'), {
          headline: 'h'.repeat(161),
          updatedAt: serverTimestamp(),
        })
      );
      await assertFails(
        updateDoc(doc(legacyDb, 'publicProfiles', 'legacy_pub'), {
          role: 'admin',
          updatedAt: serverTimestamp(),
        })
      );
      await assertFails(
        updateDoc(doc(legacyDb, 'publicProfiles', 'legacy_pub'), {
          undeclaredField: 'evil',
          updatedAt: serverTimestamp(),
        })
      );

      // Also rejects javascript: photoUrl and negative age on create
      const newDb = dbFor(testEnv.authenticatedContext('new_pub'));
      await assertFails(
        setDoc(
          doc(newDb, 'publicProfiles', 'new_pub'),
          buildM1PublicProfilePayload('new_pub', {
            isCreate: true,
            overrides: { photoUrl: 'javascript:alert(1)' },
          })
        )
      );
      await assertFails(
        setDoc(
          doc(newDb, 'publicProfiles', 'new_pub'),
          buildM1PublicProfilePayload('new_pub', {
            isCreate: true,
            overrides: { age: -1 },
          })
        )
      );
    });
  });

  describe('9. /masterData Rules Enforcement', () => {
    it('allows unauthenticated get/list, denies member/moderator writes, and enforces full admin CRUD + validation', async () => {
      await seedUser('member_1', { role: 'member', accountStatus: 'active' });
      await seedUser('mod_1', { role: 'moderator', accountStatus: 'active' });
      await seedUser('admin_1', { role: 'admin', accountStatus: 'active' });
      await seedUser('super_1', { role: 'superadmin', accountStatus: 'active' });

      await testEnv.withSecurityRulesDisabled(async (ctx) => {
        const now = Timestamp.now();
        await setDoc(doc(dbFor(ctx), 'masterData', 'seed_city_mumbai'), {
          type: 'city',
          value: 'Mumbai',
          isActive: true,
          sortOrder: 10,
          isDeleted: false,
          createdAt: now,
          updatedAt: now,
          updatedBy: 'admin_1',
        });
      });

      const unauthDb = dbFor(testEnv.unauthenticatedContext());
      const memberDb = dbFor(testEnv.authenticatedContext('member_1'));
      const modDb = dbFor(testEnv.authenticatedContext('mod_1'));
      const adminDb = dbFor(testEnv.authenticatedContext('admin_1'));
      const superDb = dbFor(testEnv.authenticatedContext('super_1'));

      // Unauthenticated get & list succeed
      await assertSucceeds(getDoc(doc(unauthDb, 'masterData', 'seed_city_mumbai')));
      await assertSucceeds(getDocs(collection(unauthDb, 'masterData')));

      // Unauthenticated, member, and moderator writes are denied
      const memberPayload = {
        type: 'city',
        value: 'Pune',
        isActive: true,
        sortOrder: 20,
        isDeleted: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        updatedBy: 'member_1',
      };
      await assertFails(setDoc(doc(unauthDb, 'masterData', 'city_unauth'), memberPayload));
      await assertFails(setDoc(doc(memberDb, 'masterData', 'city_member'), memberPayload));
      await assertFails(
        updateDoc(doc(memberDb, 'masterData', 'seed_city_mumbai'), {
          value: 'Bombay',
          updatedAt: serverTimestamp(),
          updatedBy: 'member_1',
        })
      );
      await assertFails(deleteDoc(doc(memberDb, 'masterData', 'seed_city_mumbai')));

      await assertFails(
        setDoc(doc(modDb, 'masterData', 'city_mod'), {
          ...memberPayload,
          updatedBy: 'mod_1',
        })
      );
      await assertFails(
        updateDoc(doc(modDb, 'masterData', 'seed_city_mumbai'), {
          isActive: false,
          updatedAt: serverTimestamp(),
          updatedBy: 'mod_1',
        })
      );
      await assertFails(deleteDoc(doc(modDb, 'masterData', 'seed_city_mumbai')));

      // Admin create validation failures: invalid type, empty/oversized value, invalid sortOrder, forged updatedBy, extra keys
      await assertFails(
        setDoc(doc(adminDb, 'masterData', 'bad_type'), {
          type: 'zodiac',
          value: 'Aries',
          isActive: true,
          sortOrder: 10,
          isDeleted: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
          updatedBy: 'admin_1',
        })
      );
      await assertFails(
        setDoc(doc(adminDb, 'masterData', 'bad_empty'), {
          type: 'city',
          value: '',
          isActive: true,
          sortOrder: 10,
          isDeleted: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
          updatedBy: 'admin_1',
        })
      );
      await assertFails(
        setDoc(doc(adminDb, 'masterData', 'bad_long'), {
          type: 'city',
          value: 'C'.repeat(81),
          isActive: true,
          sortOrder: 10,
          isDeleted: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
          updatedBy: 'admin_1',
        })
      );
      await assertFails(
        setDoc(doc(adminDb, 'masterData', 'bad_sort_neg'), {
          type: 'city',
          value: 'Jaipur',
          isActive: true,
          sortOrder: -1,
          isDeleted: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
          updatedBy: 'admin_1',
        })
      );
      await assertFails(
        setDoc(doc(adminDb, 'masterData', 'bad_sort_high'), {
          type: 'city',
          value: 'Jaipur',
          isActive: true,
          sortOrder: 10001,
          isDeleted: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
          updatedBy: 'admin_1',
        })
      );
      await assertFails(
        setDoc(doc(adminDb, 'masterData', 'bad_updated_by'), {
          type: 'city',
          value: 'Jaipur',
          isActive: true,
          sortOrder: 10,
          isDeleted: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
          updatedBy: 'super_1',
        })
      );
      await assertFails(
        setDoc(doc(adminDb, 'masterData', 'bad_extra'), {
          type: 'city',
          value: 'Jaipur',
          isActive: true,
          sortOrder: 10,
          isDeleted: false,
          extra: 'nope',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
          updatedBy: 'admin_1',
        })
      );

      // Admin valid create succeeds
      await assertSucceeds(
        setDoc(doc(adminDb, 'masterData', 'city_jaipur'), {
          type: 'city',
          value: 'Jaipur',
          isActive: true,
          sortOrder: 30,
          isDeleted: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
          updatedBy: 'admin_1',
        })
      );

      // Update must preserve createdAt and enforce updatedBy == caller
      await assertFails(
        updateDoc(doc(adminDb, 'masterData', 'city_jaipur'), {
          value: 'Pink City Jaipur',
          createdAt: Timestamp.fromMillis(1000),
          updatedAt: serverTimestamp(),
          updatedBy: 'admin_1',
        })
      );
      await assertFails(
        updateDoc(doc(adminDb, 'masterData', 'city_jaipur'), {
          value: 'Pink City Jaipur',
          updatedAt: serverTimestamp(),
          updatedBy: 'someone_else',
        })
      );

      // Admin update & superadmin soft-delete + hard-delete succeed
      await assertSucceeds(
        updateDoc(doc(adminDb, 'masterData', 'city_jaipur'), {
          value: 'Jaipur (Pink City)',
          sortOrder: 25,
          updatedAt: serverTimestamp(),
          updatedBy: 'admin_1',
        })
      );
      await assertSucceeds(
        updateDoc(doc(superDb, 'masterData', 'city_jaipur'), {
          isActive: false,
          isDeleted: true,
          updatedAt: serverTimestamp(),
          updatedBy: 'super_1',
        })
      );
      await assertSucceeds(deleteDoc(doc(superDb, 'masterData', 'city_jaipur')));
    });
  });

  describe('10. /users/{uid} Role Assignment & Superadmin RBAC', () => {
    it('allows superadmin to assign valid roles to others, blocks self-role-change, blocks admin/moderator, and rejects invalid roles', async () => {
      await seedUser('super_1', { role: 'superadmin', accountStatus: 'active' });
      await seedUser('admin_1', { role: 'admin', accountStatus: 'active' });
      await seedUser('mod_1', { role: 'moderator', accountStatus: 'active' });
      await seedUser('target_1', { role: 'member', accountStatus: 'active' });
      await seedUser('target_2', { role: 'member', accountStatus: 'active' });
      await seedUser('suspended_super', { role: 'superadmin', accountStatus: 'suspended' });

      const superDb = dbFor(testEnv.authenticatedContext('super_1'));
      const superClaimDb = dbFor(
        testEnv.authenticatedContext('super_claim', { role: 'superadmin' })
      );
      const adminDb = dbFor(testEnv.authenticatedContext('admin_1'));
      const modDb = dbFor(testEnv.authenticatedContext('mod_1'));
      const suspendedSuperDb = dbFor(testEnv.authenticatedContext('suspended_super'));

      // Admin & moderator cannot change role (on another user or self)
      await assertFails(
        updateDoc(doc(adminDb, 'users', 'target_1'), {
          role: 'moderator',
          updatedAt: serverTimestamp(),
          adminUpdatedAt: serverTimestamp(),
          adminUpdatedBy: 'admin_1',
        })
      );
      await assertFails(
        updateDoc(doc(adminDb, 'users', 'admin_1'), {
          role: 'superadmin',
          updatedAt: serverTimestamp(),
          adminUpdatedAt: serverTimestamp(),
          adminUpdatedBy: 'admin_1',
        })
      );
      await assertFails(
        updateDoc(doc(modDb, 'users', 'target_1'), {
          role: 'moderator',
          updatedAt: serverTimestamp(),
          adminUpdatedAt: serverTimestamp(),
          adminUpdatedBy: 'mod_1',
        })
      );

      // Superadmin CANNOT change their own role
      await assertFails(
        updateDoc(doc(superDb, 'users', 'super_1'), {
          role: 'member',
          updatedAt: serverTimestamp(),
          adminUpdatedAt: serverTimestamp(),
          adminUpdatedBy: 'super_1',
        })
      );

      // Suspended superadmin cannot change roles
      await assertFails(
        updateDoc(doc(suspendedSuperDb, 'users', 'target_1'), {
          role: 'moderator',
          updatedAt: serverTimestamp(),
          adminUpdatedAt: serverTimestamp(),
          adminUpdatedBy: 'suspended_super',
        })
      );

      // Invalid role strings are denied even for superadmin
      await assertFails(
        updateDoc(doc(superDb, 'users', 'target_1'), {
          role: 'root_superuser',
          updatedAt: serverTimestamp(),
          adminUpdatedAt: serverTimestamp(),
          adminUpdatedBy: 'super_1',
        })
      );

      // Active superadmin (doc role or custom claim) can assign valid roles to other users
      await assertSucceeds(
        updateDoc(doc(superDb, 'users', 'target_1'), {
          role: 'concierge',
          updatedAt: serverTimestamp(),
          adminUpdatedAt: serverTimestamp(),
          adminUpdatedBy: 'super_1',
        })
      );
      await assertSucceeds(
        updateDoc(doc(superClaimDb, 'users', 'target_2'), {
          role: 'moderator',
          updatedAt: serverTimestamp(),
          adminUpdatedAt: serverTimestamp(),
          adminUpdatedBy: 'super_claim',
        })
      );
    });
  });

  describe('11. photoModerationStatus & /publicProfiles Moderation Guard', () => {
    it('restricts owner photoModerationStatus to pending only while letting moderator/admin approve or reject and enforcing empty photoUrl on rejected publicProfiles', async () => {
      await seedUser('mod_1', { role: 'moderator', accountStatus: 'active' });
      await seedUser('admin_1', { role: 'admin', accountStatus: 'active' });

      const ownerDb = dbFor(testEnv.authenticatedContext('owner_1'));
      const modDb = dbFor(testEnv.authenticatedContext('mod_1'));
      const adminDb = dbFor(testEnv.authenticatedContext('admin_1'));

      // Owner cannot create /users or /publicProfiles with approved/rejected status or moderation metadata
      await assertFails(
        setDoc(
          doc(ownerDb, 'users', 'owner_1'),
          buildM1CreateUserPayload('owner_1', { photoModerationStatus: 'approved' })
        )
      );
      await assertFails(
        setDoc(
          doc(ownerDb, 'users', 'owner_1'),
          buildM1CreateUserPayload('owner_1', {
            photoModerationStatus: 'pending',
            photoModerationNote: 'Self approved',
          })
        )
      );
      await assertFails(
        setDoc(
          doc(ownerDb, 'users', 'owner_1'),
          buildM1CreateUserPayload('owner_1', {
            photoModerationStatus: 'pending',
            photoModeratedBy: 'owner_1',
          })
        )
      );
      await assertFails(
        setDoc(
          doc(ownerDb, 'publicProfiles', 'owner_1'),
          buildM1PublicProfilePayload('owner_1', {
            isCreate: true,
            overrides: { photoModerationStatus: 'approved' },
          })
        )
      );

      // Owner CAN create with photoModerationStatus: 'pending'
      await assertSucceeds(
        setDoc(
          doc(ownerDb, 'users', 'owner_1'),
          buildM1CreateUserPayload('owner_1', { photoModerationStatus: 'pending' })
        )
      );
      await assertSucceeds(
        setDoc(
          doc(ownerDb, 'publicProfiles', 'owner_1'),
          buildM1PublicProfilePayload('owner_1', {
            isCreate: true,
            overrides: { photoModerationStatus: 'pending' },
          })
        )
      );

      // Owner CANNOT self-approve or self-reject on update, nor write photoModerationNote/At/By
      await assertFails(
        updateDoc(
          doc(ownerDb, 'users', 'owner_1'),
          buildM1UpdateUserPayload('owner_1', { photoModerationStatus: 'approved' })
        )
      );
      await assertFails(
        updateDoc(
          doc(ownerDb, 'users', 'owner_1'),
          buildM1UpdateUserPayload('owner_1', {
            photoModerationStatus: 'pending',
            photoModerationNote: 'Forged note',
          })
        )
      );
      await assertFails(
        updateDoc(doc(ownerDb, 'publicProfiles', 'owner_1'), {
          photoModerationStatus: 'approved',
          updatedAt: serverTimestamp(),
        })
      );

      // Owner CAN reset photoModerationStatus to 'pending' when updating photoUrl
      await assertSucceeds(
        updateDoc(
          doc(ownerDb, 'users', 'owner_1'),
          buildM1UpdateUserPayload('owner_1', {
            photoUrl: 'https://example.com/new-portrait.jpg',
            photoModerationStatus: 'pending',
          })
        )
      );

      // Moderator cannot forge photoModeratedBy or backdate photoModeratedAt
      await assertFails(
        updateDoc(doc(modDb, 'users', 'owner_1'), {
          photoModerationStatus: 'approved',
          photoModeratedAt: serverTimestamp(),
          photoModeratedBy: 'admin_1',
          updatedAt: serverTimestamp(),
          adminUpdatedAt: serverTimestamp(),
          adminUpdatedBy: 'mod_1',
        })
      );
      await assertFails(
        updateDoc(doc(modDb, 'users', 'owner_1'), {
          photoModerationStatus: 'approved',
          photoModeratedAt: Timestamp.fromMillis(1000),
          photoModeratedBy: 'mod_1',
          updatedAt: serverTimestamp(),
          adminUpdatedAt: serverTimestamp(),
          adminUpdatedBy: 'mod_1',
        })
      );

      // Moderator CAN approve photo in batch (/users + /publicProfiles + /adminAuditLogs)
      const approveBatch = writeBatch(modDb);
      approveBatch.update(doc(modDb, 'users', 'owner_1'), {
        photoModerationStatus: 'approved',
        photoModerationNote: 'Clear portrait',
        photoModeratedAt: serverTimestamp(),
        photoModeratedBy: 'mod_1',
        updatedAt: serverTimestamp(),
        adminUpdatedAt: serverTimestamp(),
        adminUpdatedBy: 'mod_1',
      });
      approveBatch.set(
        doc(modDb, 'publicProfiles', 'owner_1'),
        {
          uid: 'owner_1',
          photoModerationStatus: 'approved',
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
      approveBatch.set(doc(modDb, 'adminAuditLogs', 'log_approve_photo'), {
        adminId: 'mod_1',
        adminEmail: 'mod@parinay.example',
        action: 'approve_photo',
        targetUid: 'owner_1',
        metadata: { photoModerationStatus: 'approved' },
        createdAt: serverTimestamp(),
      });
      await assertSucceeds(approveBatch.commit());

      // /publicProfiles rejects photoModerationStatus == 'rejected' when photoUrl is non-empty (create & update)
      await assertFails(
        updateDoc(doc(adminDb, 'publicProfiles', 'owner_1'), {
          photoModerationStatus: 'rejected',
          photoUrl: 'https://example.com/still-visible.jpg',
          updatedAt: serverTimestamp(),
        })
      );
      await assertFails(
        setDoc(
          doc(adminDb, 'publicProfiles', 'owner_rejected_create'),
          buildM1PublicProfilePayload('owner_rejected_create', {
            includeModerationFields: true,
            overrides: {
              photoModerationStatus: 'rejected',
              photoUrl: 'https://example.com/not-cleared.jpg',
            },
          })
        )
      );

      // Admin CAN reject photo when clearing photoUrl: '' on /publicProfiles
      const rejectBatch = writeBatch(adminDb);
      rejectBatch.update(doc(adminDb, 'users', 'owner_1'), {
        photoModerationStatus: 'rejected',
        photoModerationNote: 'Group photo not allowed',
        photoModeratedAt: serverTimestamp(),
        photoModeratedBy: 'admin_1',
        updatedAt: serverTimestamp(),
        adminUpdatedAt: serverTimestamp(),
        adminUpdatedBy: 'admin_1',
      });
      rejectBatch.set(
        doc(adminDb, 'publicProfiles', 'owner_1'),
        {
          uid: 'owner_1',
          photoUrl: '',
          photoModerationStatus: 'rejected',
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
      rejectBatch.set(doc(adminDb, 'adminAuditLogs', 'log_reject_photo'), {
        adminId: 'admin_1',
        adminEmail: 'admin@parinay.example',
        action: 'reject_photo',
        targetUid: 'owner_1',
        metadata: { photoModerationStatus: 'rejected' },
        createdAt: serverTimestamp(),
      });
      await assertSucceeds(rejectBatch.commit());
    });
  });

  describe('12. Staff Analytics Reads & Concierge Matchmaking Batch', () => {
    it('allows moderator/admin to list interests & conversations for analytics while keeping member queries participant-scoped and messages participant-only', async () => {
      await seedUser('mod_1', { role: 'moderator', accountStatus: 'active' });
      await seedUser('admin_1', { role: 'admin', accountStatus: 'active' });
      await seedUser('concierge_1', { role: 'concierge', accountStatus: 'active' });
      await seedUser('uidA', { role: 'member', accountStatus: 'active' });
      await seedUser('uidB', { role: 'member', accountStatus: 'active' });
      await seedUser('uidC', { role: 'member', accountStatus: 'active' });

      await testEnv.withSecurityRulesDisabled(async (ctx) => {
        const db = dbFor(ctx);
        const now = Timestamp.now();
        await setDoc(doc(db, 'interests', 'uidA_uidB'), {
          senderId: 'uidA',
          receiverId: 'uidB',
          status: 'mutual',
          createdAt: now,
          updatedAt: now,
        });
        await setDoc(doc(db, 'conversations', 'uidA__uidB'), {
          participants: ['uidA', 'uidB'],
          createdAt: now,
          updatedAt: now,
        });
        await setDoc(doc(db, 'conversations', 'uidA__uidB', 'messages', 'm1'), {
          senderId: 'uidA',
          text: 'Private hello',
          type: 'text',
          createdAt: now,
        });
      });

      const modDb = dbFor(testEnv.authenticatedContext('mod_1'));
      const adminDb = dbFor(testEnv.authenticatedContext('admin_1'));
      const conciergeDb = dbFor(testEnv.authenticatedContext('concierge_1'));
      const uidADb = dbFor(testEnv.authenticatedContext('uidA'));
      const uidCDb = dbFor(testEnv.authenticatedContext('uidC'));

      // Staff (moderator & admin) can get & list /interests and /conversations for analytics
      await assertSucceeds(getDoc(doc(modDb, 'interests', 'uidA_uidB')));
      await assertSucceeds(getDocs(collection(modDb, 'interests')));
      await assertSucceeds(getDoc(doc(modDb, 'conversations', 'uidA__uidB')));
      await assertSucceeds(getDocs(collection(modDb, 'conversations')));

      await assertSucceeds(getDocs(collection(adminDb, 'interests')));
      await assertSucceeds(getDocs(collection(adminDb, 'conversations')));

      // Even staff CANNOT read private 1-on-1 messages unless they are a participant
      await assertFails(getDoc(doc(modDb, 'conversations', 'uidA__uidB', 'messages', 'm1')));
      await assertFails(getDocs(collection(adminDb, 'conversations', 'uidA__uidB', 'messages')));

      // Concierge & regular members cannot list all /interests or /conversations
      await assertFails(getDocs(collection(conciergeDb, 'interests')));
      await assertFails(getDocs(collection(conciergeDb, 'conversations')));
      await assertFails(getDocs(collection(uidADb, 'interests')));
      await assertFails(getDocs(collection(uidADb, 'conversations')));
      await assertFails(getDocs(collection(uidCDb, 'interests')));
      await assertFails(getDocs(collection(uidCDb, 'conversations')));

      // Participant-scoped queries succeed for uidA, while 3rd party uidC still gets nothing / denied on direct reads
      await assertSucceeds(
        getDocs(query(collection(uidADb, 'interests'), where('senderId', '==', 'uidA')))
      );
      await assertSucceeds(
        getDocs(
          query(collection(uidADb, 'conversations'), where('participants', 'array-contains', 'uidA'))
        )
      );
      await assertFails(getDoc(doc(uidCDb, 'conversations', 'uidA__uidB', 'messages', 'm1')));
    });

    it('allows full admin concierge matchmaking batch, denies moderator/concierge/member, and enforces /conciergeIntroductions read & immutability rules', async () => {
      await seedUser('admin_1', { role: 'admin', accountStatus: 'active' });
      await seedUser('mod_1', { role: 'moderator', accountStatus: 'active' });
      await seedUser('concierge_1', { role: 'concierge', accountStatus: 'active' });
      await seedUser('uidA', { role: 'member', accountStatus: 'active' });
      await seedUser('uidB', { role: 'member', accountStatus: 'active' });
      await seedUser('uidC', { role: 'member', accountStatus: 'active' });

      const adminDb = dbFor(testEnv.authenticatedContext('admin_1'));
      const modDb = dbFor(testEnv.authenticatedContext('mod_1'));
      const conciergeDb = dbFor(testEnv.authenticatedContext('concierge_1'));
      const uidADb = dbFor(testEnv.authenticatedContext('uidA'));
      const uidBDb = dbFor(testEnv.authenticatedContext('uidB'));
      const uidCDb = dbFor(testEnv.authenticatedContext('uidC'));

      // Moderator, concierge, and member cannot perform concierge staff interest/conv/intro writes
      await assertFails(
        setDoc(doc(modDb, 'interests', 'uidA_uidB'), {
          senderId: 'uidA',
          receiverId: 'uidB',
          status: 'mutual',
          introducedBy: 'mod_1',
          conciergeNote: 'Mod attempt',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );
      await assertFails(
        setDoc(doc(conciergeDb, 'conversations', 'uidA__uidB'), {
          participants: ['uidA', 'uidB'],
          introducedBy: 'concierge_1',
          conciergeNote: 'Concierge attempt',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );
      await assertFails(
        setDoc(doc(modDb, 'conciergeIntroductions', 'intro_mod'), {
          userAId: 'uidA',
          userBId: 'uidB',
          conversationId: 'uidA__uidB',
          note: 'Mod intro',
          adminId: 'mod_1',
          adminEmail: 'mod@parinay.example',
          createdAt: serverTimestamp(),
        })
      );
      await assertFails(
        setDoc(doc(uidCDb, 'conciergeIntroductions', 'intro_member'), {
          userAId: 'uidA',
          userBId: 'uidB',
          conversationId: 'uidA__uidB',
          note: 'Member intro',
          adminId: 'uidC',
          adminEmail: 'uidc@parinay.example',
          createdAt: serverTimestamp(),
        })
      );

      // Full admin executes canonical M1 concierge matchmaking batch (new interest + new conversation + intro message + conciergeIntroduction + audit log)
      const batch = writeBatch(adminDb);
      batch.set(doc(adminDb, 'interests', 'uidA_uidB'), {
        senderId: 'uidA',
        receiverId: 'uidB',
        status: 'mutual',
        introducedBy: 'admin_1',
        conciergeNote: 'Shared passion for architecture and classical music.',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(adminDb, 'conversations', 'uidA__uidB'), {
        participants: ['uidA', 'uidB'],
        introducedBy: 'admin_1',
        conciergeNote: 'Shared passion for architecture and classical music.',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(adminDb, 'conversations', 'uidA__uidB', 'messages', 'intro_msg_1'), {
        senderId: 'admin_1',
        text: 'PARINAY Concierge Introduction (A & B): Shared passion for architecture.',
        type: 'intro',
        createdAt: serverTimestamp(),
      });
      batch.set(doc(adminDb, 'conciergeIntroductions', 'intro_1'), {
        userAId: 'uidA',
        userBId: 'uidB',
        conversationId: 'uidA__uidB',
        note: 'Shared passion for architecture and classical music.',
        adminId: 'admin_1',
        adminEmail: 'admin@parinay.example',
        createdAt: serverTimestamp(),
      });
      batch.set(doc(adminDb, 'adminAuditLogs', 'log_concierge_1'), {
        adminId: 'admin_1',
        adminEmail: 'admin@parinay.example',
        action: 'concierge_introduce',
        targetUid: 'uidA__uidB',
        metadata: { userAId: 'uidA', userBId: 'uidB', introId: 'intro_1' },
        createdAt: serverTimestamp(),
      });
      await assertSucceeds(batch.commit());

      // Admin can also upgrade an existing sent interest & existing conversation in a follow-up batch
      await testEnv.withSecurityRulesDisabled(async (ctx) => {
        const now = Timestamp.now();
        await setDoc(doc(dbFor(ctx), 'interests', 'uidA_uidC'), {
          senderId: 'uidA',
          receiverId: 'uidC',
          status: 'sent',
          createdAt: now,
          updatedAt: now,
        });
      });
      const upgradeBatch = writeBatch(adminDb);
      upgradeBatch.update(doc(adminDb, 'interests', 'uidA_uidC'), {
        status: 'mutual',
        introducedBy: 'admin_1',
        conciergeNote: 'Upgraded by concierge.',
        updatedAt: serverTimestamp(),
      });
      upgradeBatch.set(doc(adminDb, 'conversations', 'uidA__uidC'), {
        participants: ['uidA', 'uidC'],
        introducedBy: 'admin_1',
        conciergeNote: 'Upgraded by concierge.',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      upgradeBatch.set(doc(adminDb, 'conversations', 'uidA__uidC', 'messages', 'intro_msg_2'), {
        senderId: 'admin_1',
        text: 'PARINAY Concierge Introduction (A & C)',
        type: 'intro',
        createdAt: serverTimestamp(),
      });
      upgradeBatch.set(doc(adminDb, 'conciergeIntroductions', 'intro_2'), {
        userAId: 'uidA',
        userBId: 'uidC',
        conversationId: 'uidA__uidC',
        note: 'Upgraded by concierge.',
        adminId: 'admin_1',
        adminEmail: 'admin@parinay.example',
        createdAt: serverTimestamp(),
      });
      await assertSucceeds(upgradeBatch.commit());

      // Moderator cannot send intro messages into conversations
      await assertFails(
        setDoc(doc(modDb, 'conversations', 'uidA__uidB', 'messages', 'intro_mod_msg'), {
          senderId: 'mod_1',
          text: 'Moderator intro attempt',
          type: 'intro',
          createdAt: serverTimestamp(),
        })
      );

      // /conciergeIntroductions readable by staff (admin & moderator) and the two participants only
      await assertSucceeds(getDoc(doc(adminDb, 'conciergeIntroductions', 'intro_1')));
      await assertSucceeds(getDocs(collection(adminDb, 'conciergeIntroductions')));
      await assertSucceeds(getDocs(collection(modDb, 'conciergeIntroductions')));
      await assertSucceeds(getDoc(doc(uidADb, 'conciergeIntroductions', 'intro_1')));
      await assertSucceeds(getDoc(doc(uidBDb, 'conciergeIntroductions', 'intro_1')));
      await assertSucceeds(
        getDocs(query(collection(uidADb, 'conciergeIntroductions'), where('userAId', '==', 'uidA')))
      );
      await assertFails(getDoc(doc(uidCDb, 'conciergeIntroductions', 'intro_1')));
      await assertFails(getDocs(collection(uidCDb, 'conciergeIntroductions')));

      // /conciergeIntroductions is immutable (update & delete denied even for admin/superadmin)
      await seedUser('super_1', { role: 'superadmin', accountStatus: 'active' });
      const superDb = dbFor(testEnv.authenticatedContext('super_1'));
      await assertFails(
        updateDoc(doc(superDb, 'conciergeIntroductions', 'intro_1'), {
          note: 'Tampered note',
        })
      );
      await assertFails(deleteDoc(doc(superDb, 'conciergeIntroductions', 'intro_1')));
    });
  });
});
