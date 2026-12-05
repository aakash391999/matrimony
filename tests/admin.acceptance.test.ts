import { after, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { User as FirebaseUser } from 'firebase/auth';
import { terminate } from 'firebase/firestore';
import {
  buildStarterUserProfileFromGoogle,
  db,
  formatFirebaseAuthError,
  getCanonicalConversationId,
  resolveStaffRole,
  updateAdminMemberStatus,
  userProfileToPublicDoc,
} from '../src/firebase';
import {
  updateAdminMemberRole,
} from '../src/services/adminService';
import { createEmptyMasterDataMap } from '../src/services/masterDataService';
import { AdminPanelScreen } from '../src/components/admin/AdminPanelScreen';
import { AdminAnalyticsTab } from '../src/components/admin/AdminAnalyticsTab';
import { AdminAuditLogsTab } from '../src/components/admin/AdminAuditLogsTab';
import { AdminConciergeTab } from '../src/components/admin/AdminConciergeTab';
import { AdminMasterDataTab } from '../src/components/admin/AdminMasterDataTab';
import { AdminPhotoModerationTab } from '../src/components/admin/AdminPhotoModerationTab';
import { ChatsScreen } from '../src/components/chats/ChatsScreen';
import { LandingPage } from '../src/components/landing/LandingPage';
import { AuthenticatedTopBar, DesktopSidebar } from '../src/components/layout/Navigation';
import { OnboardingFlow } from '../src/components/onboarding/OnboardingFlow';
import { MyProfileScreen } from '../src/components/profile/MyProfileScreen';
import { ProfileDetailScreen } from '../src/components/profile/ProfileDetailScreen';
import { SearchScreen } from '../src/components/search/SearchScreen';
import * as mockData from '../src/data/mockData';
import { INITIAL_ONBOARDING_DRAFT, INITIAL_USER_PROFILE } from '../src/data/mockData';
import { LanguageProvider } from '../src/i18n/LanguageContext';
import type {
  AdminAnalyticsSnapshot,
  AdminAuditLogRecord,
  AdminMemberRecord,
  AdminTab,
  AppNotification,
  ChatConversation,
  ConciergeIntroductionRecord,
  InterestStatus,
  MasterDataItem,
  MasterDataMap,
  Profile,
  UserProfile,
} from '../src/types/vowelle';
import { buildHashPath, parseLocationToRoute } from '../src/utils/matchmaking';

function makeMockFirebaseUser(
  overrides: {
    uid?: string;
    email?: string | null;
    displayName?: string | null;
    phoneNumber?: string | null;
    photoURL?: string | null;
    claims?: Record<string, unknown>;
    claimsError?: Error;
  } = {}
): FirebaseUser {
  return {
    uid: overrides.uid ?? 'user-123',
    email: overrides.email ?? 'member@parinay.example',
    displayName: overrides.displayName ?? 'Aarav Mehta',
    phoneNumber: overrides.phoneNumber ?? null,
    photoURL: overrides.photoURL ?? 'https://example.com/avatar.jpg',
    getIdTokenResult: async () => {
      if (overrides.claimsError) {
        throw overrides.claimsError;
      }
      return {
        claims: overrides.claims ?? {},
      } as Awaited<ReturnType<FirebaseUser['getIdTokenResult']>>;
    },
  } as unknown as FirebaseUser;
}

function makeSampleUserProfile(overrides: Partial<UserProfile> = {}): UserProfile {
  return {
    ...INITIAL_USER_PROFILE,
    name: 'Aarav Mehta',
    email: 'aarav.private@parinay.example',
    phone: '+91 98200 11223',
    city: 'Mumbai',
    country: 'India',
    religion: 'Hindu',
    community: 'All Communities',
    membershipTier: 'premium',
    photoUrl: 'https://example.com/aarav.jpg',
    verifications: ['Google Verified Account', 'Government ID Verified'],
    blockedProfileIds: ['blocked-uid-1'],
    role: 'admin',
    accountStatus: 'active',
    isVerified: true,
    verificationStatus: 'verified',
    verificationNote: 'Internal reviewer note: passport matched',
    ...overrides,
  };
}

function makeSampleAdminMember(overrides: Partial<AdminMemberRecord> = {}): AdminMemberRecord {
  const base = makeSampleUserProfile();
  return {
    uid: 'target-uid-1',
    name: base.name,
    email: base.email,
    phone: base.phone,
    lookingFor: base.lookingFor ?? 'Bride',
    age: base.age,
    heightCm: base.heightCm,
    city: base.city,
    country: base.country,
    religion: base.religion ?? 'Hindu',
    community: base.community ?? 'All Communities',
    motherTongue: base.motherTongue,
    maritalStatus: base.maritalStatus,
    headline: base.headline,
    about: base.about,
    education: base.education,
    institution: base.institution,
    profession: base.profession,
    company: base.company,
    familySummary: base.familySummary,
    lifestyle: base.lifestyle,
    diet: base.diet,
    partnerPreferencesSummary: base.partnerPreferencesSummary,
    managedBy: base.managedBy,
    membershipTier: base.membershipTier,
    photoUrl: base.photoUrl ?? '',
    verifications: base.verifications,
    privacy: base.privacy,
    blockedProfileIds: base.blockedProfileIds,
    shortlistIds: ['shortlisted-uid-1'],
    role: 'member',
    accountStatus: 'active',
    isVerified: true,
    verificationStatus: 'verified',
    verificationNote: '',
    validUntil: null,
    adminUpdatedBy: 'admin-uid-1',
    createdAtMs: 1_700_000_000_000,
    updatedAtMs: 1_700_000_100_000,
    ...overrides,
  };
}

after(async () => {
  await terminate(db);
});

describe('Admin Panel & Cross-Stack Alignment Acceptance Tests', () => {
  describe('1. Staff Role Resolution (resolveStaffRole)', () => {
    it('denies unauthenticated users', async () => {
      const resolved = await resolveStaffRole(null, { role: 'admin', accountStatus: 'active' });
      assert.deepEqual(resolved, {
        staffRole: 'member',
        canAccessAdmin: false,
        isFullAdmin: false,
      });
    });

    it('grants full admin access for custom claim admin: true', async () => {
      const fbUser = makeMockFirebaseUser({ claims: { admin: true } });
      const resolved = await resolveStaffRole(fbUser, { role: 'member', accountStatus: 'active' });
      assert.deepEqual(resolved, {
        staffRole: 'admin',
        canAccessAdmin: true,
        isFullAdmin: true,
      });
    });

    it('grants moderator access (canAccessAdmin=true, isFullAdmin=false) for custom claim role: moderator', async () => {
      const fbUser = makeMockFirebaseUser({ claims: { role: 'moderator' } });
      const resolved = await resolveStaffRole(fbUser, { role: 'member', accountStatus: 'active' });
      assert.deepEqual(resolved, {
        staffRole: 'moderator',
        canAccessAdmin: true,
        isFullAdmin: false,
      });
    });

    it('grants full admin access for custom claim role: superadmin', async () => {
      const fbUser = makeMockFirebaseUser({ claims: { role: 'superadmin' } });
      const resolved = await resolveStaffRole(fbUser, null);
      assert.deepEqual(resolved, {
        staffRole: 'superadmin',
        canAccessAdmin: true,
        isFullAdmin: true,
      });
    });

    it('denies Firestore admin panel access to concierge role', async () => {
      const fbUser = makeMockFirebaseUser({ claims: { role: 'concierge' } });
      const resolved = await resolveStaffRole(fbUser, { role: 'concierge', accountStatus: 'active' });
      assert.deepEqual(resolved, {
        staffRole: 'concierge',
        canAccessAdmin: false,
        isFullAdmin: false,
      });
    });

    it('resolves active /users/{uid} role fallback when custom claims are absent', async () => {
      const fbUser = makeMockFirebaseUser({ claims: {} });

      const adminRes = await resolveStaffRole(fbUser, { role: 'admin', accountStatus: 'active' });
      assert.deepEqual(adminRes, {
        staffRole: 'admin',
        canAccessAdmin: true,
        isFullAdmin: true,
      });

      const modRes = await resolveStaffRole(fbUser, {
        role: 'moderator',
        accountStatus: 'pending_verification',
      });
      assert.deepEqual(modRes, {
        staffRole: 'moderator',
        canAccessAdmin: true,
        isFullAdmin: false,
      });
    });

    it('falls back to /users/{uid} role cleanly if getIdTokenResult rejects', async () => {
      const fbUser = makeMockFirebaseUser({
        claimsError: new Error('token lookup failed'),
      });
      const resolved = await resolveStaffRole(fbUser, { role: 'admin', accountStatus: 'active' });
      assert.deepEqual(resolved, {
        staffRole: 'admin',
        canAccessAdmin: true,
        isFullAdmin: true,
      });
    });

    it('denies suspended or banned /users/{uid} staff accounts when no custom claims exist', async () => {
      const fbUser = makeMockFirebaseUser({ claims: {} });

      const suspended = await resolveStaffRole(fbUser, {
        role: 'admin',
        accountStatus: 'suspended',
      });
      assert.deepEqual(suspended, {
        staffRole: 'member',
        canAccessAdmin: false,
        isFullAdmin: false,
      });

      const banned = await resolveStaffRole(fbUser, {
        role: 'superadmin',
        accountStatus: 'banned',
      });
      assert.deepEqual(banned, {
        staffRole: 'member',
        canAccessAdmin: false,
        isFullAdmin: false,
      });
    });

    it('denies suspended or banned staff accounts even when Firebase custom claims grant admin/superadmin/moderator', async () => {
      const claimAdminBool = makeMockFirebaseUser({ claims: { admin: true } });
      const claimAdminRole = makeMockFirebaseUser({ claims: { role: 'admin' } });
      const claimSuperadminRole = makeMockFirebaseUser({ claims: { role: 'superadmin' } });
      const claimModeratorRole = makeMockFirebaseUser({ claims: { role: 'moderator' } });

      const expectedDenied = {
        staffRole: 'member',
        canAccessAdmin: false,
        isFullAdmin: false,
      };

      assert.deepEqual(
        await resolveStaffRole(claimAdminBool, { role: 'admin', accountStatus: 'suspended' }),
        expectedDenied
      );
      assert.deepEqual(
        await resolveStaffRole(claimAdminBool, { role: 'admin', accountStatus: 'banned' }),
        expectedDenied
      );
      assert.deepEqual(
        await resolveStaffRole(claimAdminRole, { role: 'admin', accountStatus: 'banned' }),
        expectedDenied
      );
      assert.deepEqual(
        await resolveStaffRole(claimSuperadminRole, { role: 'superadmin', accountStatus: 'suspended' }),
        expectedDenied
      );
      assert.deepEqual(
        await resolveStaffRole(claimModeratorRole, { role: 'moderator', accountStatus: 'banned' }),
        expectedDenied
      );
    });

    it('denies regular members', async () => {
      const fbUser = makeMockFirebaseUser({ claims: {} });
      const resolved = await resolveStaffRole(fbUser, { role: 'member', accountStatus: 'active' });
      assert.deepEqual(resolved, {
        staffRole: 'member',
        canAccessAdmin: false,
        isFullAdmin: false,
      });
    });
  });

  describe('2. Non-PII Public Profile Projection (userProfileToPublicDoc)', () => {
    const FORBIDDEN_PUBLIC_KEYS = [
      'email',
      'phone',
      'blockedProfileIds',
      'shortlistIds',
      'role',
      'verificationNote',
      'adminUpdatedBy',
    ] as const;

    it('never leaks PII or internal moderation keys across create, update, and admin sync modes', () => {
      const profile = makeSampleUserProfile();

      const createDoc = userProfileToPublicDoc('uid-1', profile, { isCreate: true }) as unknown as Record<string, unknown>;
      const updateDoc = userProfileToPublicDoc('uid-1', profile, { isCreate: false }) as unknown as Record<string, unknown>;
      const adminDoc = userProfileToPublicDoc('uid-1', profile, {
        includeModerationFields: true,
        verifications: ['Google Verified Account', 'Government ID Verified'],
        accountStatus: 'active',
        verificationStatus: 'verified',
      }) as unknown as Record<string, unknown>;

      for (const docPayload of [createDoc, updateDoc, adminDoc]) {
        for (const forbidden of FORBIDDEN_PUBLIC_KEYS) {
          assert.equal(
            forbidden in docPayload,
            false,
            `Forbidden key "${forbidden}" leaked into /publicProfiles projection`
          );
        }
      }
    });

    it('omits verifications and admin-managed keys on regular member updates (isCreate = false)', () => {
      const profile = makeSampleUserProfile({
        membershipTier: 'premium',
        verifications: ['Government ID Verified'],
        accountStatus: 'suspended',
        verificationStatus: 'verified',
        isVerified: true,
      });

      const docPayload = userProfileToPublicDoc('uid-2', profile, {
        isCreate: false,
      }) as unknown as Record<string, unknown>;

      assert.equal(docPayload.uid, 'uid-2');
      assert.equal(docPayload.name, 'Aarav Mehta');
      assert.equal(docPayload.monogram, 'AM');
      assert.equal('membershipTier' in docPayload, false);
      assert.equal('verifications' in docPayload, false);
      assert.equal('accountStatus' in docPayload, false);
      assert.equal('isVerified' in docPayload, false);
      assert.equal('verificationStatus' in docPayload, false);

      const adminDocPayload = userProfileToPublicDoc('uid-2', profile, {
        includeModerationFields: true,
      }) as unknown as Record<string, unknown>;
      assert.equal(adminDocPayload.membershipTier, 'premium');
    });

    it('enforces safe starter defaults on initial account creation (isCreate = true)', () => {
      const profile = makeSampleUserProfile({
        membershipTier: 'elite',
        verifications: ['Concierge Vetted'],
        accountStatus: 'active',
        verificationStatus: 'verified',
        isVerified: true,
        photoUrl: 'data:image/png;base64,iVBORw0KGgo=',
      });

      const docPayload = userProfileToPublicDoc('uid-3', profile, { isCreate: true });
      assert.equal(docPayload.membershipTier, 'essential');
      assert.deepEqual(docPayload.verifications, ['Google Verified Account']);
      assert.equal(docPayload.accountStatus, 'pending_verification');
      assert.equal(docPayload.verificationStatus, 'pending');
      assert.equal(docPayload.isVerified, false);
      assert.equal(docPayload.photoUrl, '');
    });

    it('populates full non-PII profile + consistent verification fields for admin batch sync', () => {
      const profile = makeSampleUserProfile({
        name: 'Ananya Rao',
        membershipTier: 'elite',
      });

      const verifiedDoc = userProfileToPublicDoc('uid-4', profile, {
        includeModerationFields: true,
        verifications: ['Google Verified Account', 'Government ID Verified'],
        accountStatus: 'active',
        verificationStatus: 'verified',
      });

      assert.equal(verifiedDoc.uid, 'uid-4');
      assert.equal(verifiedDoc.name, 'Ananya Rao');
      assert.equal(verifiedDoc.monogram, 'AR');
      assert.equal(verifiedDoc.membershipTier, 'elite');
      assert.equal(verifiedDoc.accountStatus, 'active');
      assert.equal(verifiedDoc.verificationStatus, 'verified');
      assert.equal(verifiedDoc.isVerified, true);
      assert.deepEqual(verifiedDoc.verifications, [
        'Google Verified Account',
        'Government ID Verified',
      ]);

      const rejectedDoc = userProfileToPublicDoc('uid-4', profile, {
        includeModerationFields: true,
        verifications: ['Google Verified Account'],
        accountStatus: 'suspended',
        verificationStatus: 'rejected',
      });

      assert.equal(rejectedDoc.accountStatus, 'suspended');
      assert.equal(rejectedDoc.verificationStatus, 'rejected');
      assert.equal(rejectedDoc.isVerified, false);
    });
  });

  describe('3. Client Guards, Starter Builders & Admin Routing', () => {
    it('prevents staff from suspending or banning their own account before any Firestore write', async () => {
      const selfMember = makeSampleAdminMember({ uid: 'staff-1', role: 'admin' });

      await assert.rejects(
        () =>
          updateAdminMemberStatus({
            targetMember: selfMember,
            accountStatus: 'suspended',
            reason: 'Self test',
            adminUid: 'staff-1',
            adminEmail: 'staff@parinay.example',
          }),
        /cannot suspend or ban your own staff account/i
      );

      await assert.rejects(
        () =>
          updateAdminMemberStatus({
            targetMember: selfMember,
            accountStatus: 'banned',
            reason: 'Self test',
            adminUid: 'staff-1',
            adminEmail: 'staff@parinay.example',
          }),
        /cannot suspend or ban your own staff account/i
      );
    });

    it('builds safe starter profile from Firebase user with clamped values', () => {
      const fbUser = makeMockFirebaseUser({
        displayName: 'Meera Kapoor',
        email: 'meera@parinay.example',
        photoURL: 'data:image/jpeg;base64,abc123',
      });
      const starter = buildStarterUserProfileFromGoogle(fbUser, {
        age: 14,
        heightCm: 300,
      });

      assert.equal(starter.name, 'Meera Kapoor');
      assert.equal(starter.email, 'meera@parinay.example');
      assert.equal(starter.membershipTier, 'essential');
      assert.deepEqual(starter.verifications, ['Google Verified Account']);
      assert.equal(starter.photoUrl, '');
      assert.equal(starter.age, 18);
      assert.equal(starter.heightCm, 230);
    });

    it('supports canonical conversation IDs and /app/admin route resolution', () => {
      assert.equal(getCanonicalConversationId('uid_b', 'uid_a'), 'uid_a__uid_b');
      assert.equal(buildHashPath('app', 'profile', { kind: 'admin' }), '/app/admin');
      assert.deepEqual(parseLocationToRoute('/app/admin', ''), {
        screen: 'app',
        tab: 'profile',
        subView: { kind: 'admin' },
      });
    });
  });

  describe('4. Admin UI Access Guards & Navigation Entrypoints (SSR Black-Box)', () => {
    it('renders access-denied guard and omits admin console when unauthorized or unauthenticated', () => {
      const unauthHtml = renderToStaticMarkup(
        React.createElement(
          LanguageProvider,
          null,
          React.createElement(AdminPanelScreen, {
            currentUid: null,
            currentEmail: null,
            staffRole: 'member',
            canAccessAdmin: false,
            isFullAdmin: false,
            onBack: () => {},
            onToast: () => {},
          })
        )
      );
      assert.ok(unauthHtml.includes('data-testid="admin-access-denied"'));
      assert.equal(unauthHtml.includes('data-testid="admin-panel-screen"'), false);

      const memberSpoofHtml = renderToStaticMarkup(
        React.createElement(
          LanguageProvider,
          null,
          React.createElement(AdminPanelScreen, {
            currentUid: 'member-1',
            currentEmail: 'member@parinay.example',
            staffRole: 'member',
            canAccessAdmin: false,
            isFullAdmin: false,
            onBack: () => {},
            onToast: () => {},
          })
        )
      );
      assert.ok(memberSpoofHtml.includes('data-testid="admin-access-denied"'));
      assert.equal(memberSpoofHtml.includes('data-testid="admin-panel-screen"'), false);
    });

    it('renders admin console workspace when staff is authorized', () => {
      const modHtml = renderToStaticMarkup(
        React.createElement(
          LanguageProvider,
          null,
          React.createElement(AdminPanelScreen, {
            currentUid: 'mod-1',
            currentEmail: 'mod@parinay.example',
            staffRole: 'moderator',
            canAccessAdmin: true,
            isFullAdmin: false,
            onBack: () => {},
            onToast: () => {},
          })
        )
      );
      assert.ok(modHtml.includes('data-testid="admin-panel-screen"'));
      assert.ok(modHtml.includes('data-testid="admin-search-input"'));
      assert.ok(modHtml.includes('moderator'));
      assert.equal(modHtml.includes('data-testid="admin-access-denied"'), false);
    });

    it('renders sidebar, topbar, and profile admin entrypoints strictly when canAccessAdmin is true', () => {
      const renderNavSet = (canAccessAdmin: boolean) => ({
        sidebar: renderToStaticMarkup(
          React.createElement(
            LanguageProvider,
            null,
            React.createElement(DesktopSidebar, {
              activeTab: 'profile',
              subView: { kind: 'none' },
              user: INITIAL_USER_PROFILE,
              canAccessAdmin,
              matchesBadge: 0,
              chatsBadge: 0,
              onSelectTab: () => {},
              onOpenSubView: () => {},
              onOpenAtelier3D: () => {},
              onGoLanding: () => {},
            })
          )
        ),
        topbar: renderToStaticMarkup(
          React.createElement(
            LanguageProvider,
            null,
            React.createElement(AuthenticatedTopBar, {
              user: INITIAL_USER_PROFILE,
              canAccessAdmin,
              notifications: [],
              onMarkAllRead: () => {},
              onSelectNotification: () => {},
              onOpenProfile: () => {},
              onOpenAdmin: () => {},
              onGoLanding: () => {},
            })
          )
        ),
        profile: renderToStaticMarkup(
          React.createElement(
            LanguageProvider,
            null,
            React.createElement(MyProfileScreen, {
              user: INITIAL_USER_PROFILE,
              profiles: [],
              isSignedInWithGoogle: true,
              canAccessAdmin,
              staffRole: canAccessAdmin ? 'admin' : 'member',
              onUpdateUser: () => {},
              onUnblockProfile: () => {},
              onOpenSubView: () => {},
              onLogout: () => {},
            })
          )
        ),
      });

      const staffViews = renderNavSet(true);
      assert.ok(staffViews.sidebar.includes('data-testid="nav-admin-console"'));
      assert.ok(staffViews.topbar.includes('data-testid="topbar-admin-console"'));
      assert.ok(staffViews.profile.includes('data-testid="profile-admin-console-card"'));

      const memberViews = renderNavSet(false);
      assert.equal(memberViews.sidebar.includes('data-testid="nav-admin-console"'), false);
      assert.equal(memberViews.topbar.includes('data-testid="topbar-admin-console"'), false);
      assert.equal(memberViews.profile.includes('data-testid="profile-admin-console-card"'), false);
    });
  });

  describe('5. Auth Error Formatting & Profile Photo Privacy Guards', () => {
    it('formats extended Firebase Auth error codes cleanly without raw stack traces', () => {
      const cases: Array<[string, RegExp]> = [
        ['auth/user-disabled', /disabled/i],
        ['auth/popup-blocked', /popup was blocked/i],
        ['auth/cancelled-popup-request', /already in progress/i],
        ['auth/requires-recent-login', /sign out and sign in again/i],
        ['auth/missing-password', /enter your password/i],
        ['auth/wrong-password', /incorrect email or password/i],
      ];

      for (const [code, pattern] of cases) {
        const msg = formatFirebaseAuthError({ code, message: `Firebase: Error (${code}).` });
        assert.match(msg, pattern, `Expected formatted message for ${code} to match ${pattern}`);
        assert.equal(msg.includes('Firebase:'), false, `Raw prefix leaked for ${code}`);
      }
    });

    it('locks privateGallery photos in ProfileDetailScreen until interestStatus === mutual', () => {
      const protectedPhotoUrl = 'https://res.cloudinary.com/daluokxmc/image/upload/v1/private-portrait.jpg';
      const privateProfile: Profile = {
        id: 'private-uid-1',
        name: 'Meera Krishnan',
        age: 26,
        heightCm: 165,
        city: 'Bengaluru',
        country: 'India',
        profession: 'AI Product Lead',
        company: 'Google DeepMind',
        education: 'MSc Data Science',
        institution: 'IISc Bengaluru',
        maritalStatus: 'Never Married',
        motherTongue: 'Tamil',
        languages: ['Tamil', 'English'],
        religionOrHeritage: 'Hindu · Iyer',
        diet: 'Vegetarian',
        smoking: 'Non-smoker',
        drinking: 'Non-drinker',
        verified: true,
        verificationLevel: 'Identity Verified',
        recentlyActive: true,
        lastActiveLabel: 'Active recently',
        isNew: true,
        isFeatured: false,
        compatibilityScore: 92,
        shortBio: 'Product leader in Bengaluru.',
        aboutFull: 'Passionate about classical music and thoughtful AI design.',
        managedBy: 'Myself',
        privateGallery: true,
        familyDetails: {
          structure: 'Close-knit family',
          fatherOccupation: 'Professor',
          motherOccupation: 'Musician',
          siblings: '1 brother',
          familyValues: 'Warm and grounded',
          familyOrigin: 'Chennai',
        },
        lifestyleInterests: ['Classical Music', 'Reading'],
        futureGoals: 'Building a warm, balanced life.',
        partnerPreferences: {
          ageRange: '27–33',
          locationPreference: 'India or Global',
          educationPreference: 'Postgraduate',
          values: 'Kindness and curiosity',
        },
        whyMatches: ['Shared interests'],
        sharedInterests: ['Classical Music'],
        compatibilityBreakdown: [{ label: 'Values', score: 92, note: 'Aligned outlook' }],
        conversationSuggestions: ['Hi Meera!'],
        gallery: [
          {
            id: 'private-uid-1-1',
            src: protectedPhotoUrl,
            caption: 'Meera Krishnan',
            location: 'Bengaluru',
            isPrivatePlaceholder: true,
          },
        ],
        monogram: 'MK',
      };

      const renderDetail = (interestStatus: InterestStatus) =>
        renderToStaticMarkup(
          React.createElement(
            LanguageProvider,
            null,
            React.createElement(ProfileDetailScreen, {
              profile: privateProfile,
              interestStatus,
              shortlisted: false,
              onBack: () => {},
              onToggleInterest: () => {},
              onToggleShortlist: () => {},
              onOpenChat: () => {},
              onOpenAiAssistant: () => {},
              onBlockProfile: () => {},
            })
          )
        );

      for (const nonMutual of ['none', 'sent', 'received', 'declined'] as InterestStatus[]) {
        const lockedHtml = renderDetail(nonMutual);
        assert.equal(
          lockedHtml.includes(protectedPhotoUrl),
          false,
          `Protected photo URL leaked when interestStatus=${nonMutual}`
        );
        assert.ok(
          lockedHtml.includes('lucide-lock'),
          `Expected lock overlay icon when interestStatus=${nonMutual}`
        );
        assert.ok(lockedHtml.includes('>MK<'));
      }

      const unlockedHtml = renderDetail('mutual');
      assert.ok(
        unlockedHtml.includes(`src="${protectedPhotoUrl}"`),
        'Expected protected photo <img> to unlock when interestStatus=mutual'
      );
      assert.equal(unlockedHtml.includes('lucide-lock'), false);
    });
  });

  describe('6. R1 Dynamic Frontend Acceptance Tests (SSR & Mock Cleanup)', () => {
    const makeSampleProfile = (overrides: Partial<Profile> & Pick<Profile, 'id' | 'name'>): Profile => ({
      age: 29,
      heightCm: 170,
      city: 'Mumbai',
      country: 'India',
      profession: 'Principal Architect',
      company: 'Studio Vowelle',
      education: 'MArch',
      institution: 'IIT Bombay',
      maritalStatus: 'Never Married',
      motherTongue: 'Hindi',
      languages: ['English', 'Hindi'],
      religionOrHeritage: 'Hindu · Iyer',
      diet: 'Vegetarian',
      smoking: 'Non-smoker',
      drinking: 'Social',
      verified: true,
      verificationLevel: 'Identity Verified',
      recentlyActive: true,
      lastActiveLabel: 'Active recently',
      isNew: true,
      isFeatured: true,
      compatibilityScore: 93,
      shortBio: 'Thoughtful member bio.',
      aboutFull: 'Full bio text.',
      managedBy: 'Myself',
      familyDetails: {
        structure: 'Close-knit family',
        fatherOccupation: 'Doctor',
        motherOccupation: 'Educator',
        siblings: '1 sibling',
        familyValues: 'Warm',
        familyOrigin: 'Mumbai',
      },
      lifestyleInterests: ['Architecture', 'Classical Music'],
      futureGoals: 'Warm international home.',
      partnerPreferences: {
        ageRange: '27–35',
        locationPreference: 'Global',
        educationPreference: 'Postgraduate',
        values: 'Kindness',
      },
      whyMatches: ['Shared values'],
      sharedInterests: ['Architecture'],
      compatibilityBreakdown: [],
      conversationSuggestions: [],
      gallery: [
        {
          id: `${overrides.id}-1`,
          src: 'https://example.com/portrait.jpg',
          caption: overrides.name,
          location: 'Mumbai',
        },
      ],
      monogram: overrides.name.slice(0, 2).toUpperCase(),
      ...overrides,
    });

    const sampleMasterMap: MasterDataMap = {
      ...createEmptyMasterDataMap(),
      religion: ['Hindu', 'Jain', 'Zoroastrian-Custom'],
      community: ['Iyer', 'Atelier-Community'],
      city: ['Mumbai', 'Udaipur-Custom'],
      country: ['India', 'Switzerland', 'Monaco-Custom'],
      mother_tongue: ['Hindi', 'Tamil', 'Konkani-Custom'],
      education: ['MArch', 'MDes-Custom'],
      profession: ['Principal Architect', 'Botanist-Custom'],
      lifestyle_tag: ['Architecture', 'Equestrian-Custom'],
      diet: ['Vegetarian', 'Ayurvedic-Custom'],
      marital_status: ['Never Married', 'Divorced'],
    };

    it('removes DEMO_PROFILES and INITIAL_NOTIFICATIONS exports from src/data/mockData.ts', () => {
      assert.equal('DEMO_PROFILES' in mockData, false);
      assert.equal('INITIAL_NOTIFICATIONS' in mockData, false);
    });

    it('renders LandingPage dynamically from /publicProfiles & /masterData and handles empty/loading states cleanly', () => {
      const verifiedProfile = makeSampleProfile({
        id: 'live-verified-1',
        name: 'Ananya Live',
        verified: true,
        isFeatured: true,
        compatibilityScore: 95,
      });
      const unverifiedProfile = makeSampleProfile({
        id: 'live-unverified-2',
        name: 'Rohan Unverified',
        verified: false,
        isFeatured: false,
        compatibilityScore: 81,
        religionOrHeritage: 'Jain · Shwetambar',
      });

      const populatedHtml = renderToStaticMarkup(
        React.createElement(
          LanguageProvider,
          null,
          React.createElement(LandingPage, {
            profiles: [verifiedProfile, unverifiedProfile],
            profilesLoading: false,
            masterDataMap: sampleMasterMap,
            onOpenSignIn: () => {},
            onStartOnboarding: () => {},
            onEnterDemoApp: () => {},
            onHeroQuickSearch: () => {},
            onOpenMembershipInApp: () => {},
            onOpenAtelier3D: () => {},
          })
        )
      );

      assert.ok(populatedHtml.includes('Ananya Live'));
      assert.ok(populatedHtml.includes('Rohan Unverified'));
      // Quick-search dropdowns include /masterData values
      assert.ok(populatedHtml.includes('Zoroastrian-Custom'));
      assert.ok(populatedHtml.includes('Atelier-Community'));
      assert.ok(populatedHtml.includes('Udaipur-Custom'));
      assert.ok(populatedHtml.includes('Konkani-Custom'));
      // VerificationBadge ("Verified") renders in Featured section strictly for verified: true profile,
      // while verified: false profile renders religionOrHeritage ("Jain · Shwetambar") instead
      const discoverSection = populatedHtml.slice(
        populatedHtml.indexOf('id="discover-preview"')
      );
      const badgeMatches =
        discoverSection.match(
          /text-\[#B8001F\] whitespace-nowrap shrink-0"><svg[^>]*>[\s\S]*?<\/svg><span>Verified<\/span>/g
        ) ?? [];
      assert.equal(badgeMatches.length, 1);
      assert.ok(discoverSection.includes('Jain · Shwetambar'));
      assert.equal(discoverSection.includes('Hindu · Iyer'), false);

      // Empty state (0 profiles, not loading)
      const emptyHtml = renderToStaticMarkup(
        React.createElement(
          LanguageProvider,
          null,
          React.createElement(LandingPage, {
            profiles: [],
            profilesLoading: false,
            masterDataMap: sampleMasterMap,
            onOpenSignIn: () => {},
            onStartOnboarding: () => {},
            onEnterDemoApp: () => {},
            onHeroQuickSearch: () => {},
            onOpenMembershipInApp: () => {},
            onOpenAtelier3D: () => {},
          })
        )
      );
      assert.ok(emptyHtml.includes('data-testid="featured-profiles-empty"'));
      assert.equal(emptyHtml.includes('data-testid="featured-profiles-loading"'), false);

      // Loading state
      const loadingHtml = renderToStaticMarkup(
        React.createElement(
          LanguageProvider,
          null,
          React.createElement(LandingPage, {
            profiles: [],
            profilesLoading: true,
            masterDataMap: sampleMasterMap,
            onOpenSignIn: () => {},
            onStartOnboarding: () => {},
            onEnterDemoApp: () => {},
            onHeroQuickSearch: () => {},
            onOpenMembershipInApp: () => {},
            onOpenAtelier3D: () => {},
          })
        )
      );
      assert.ok(loadingHtml.includes('data-testid="featured-profiles-loading"'));
    });

    it('renders SearchScreen filter dropdowns dynamically from masterDataMap and live profiles', () => {
      const profileWithExtraTag = makeSampleProfile({
        id: 'search-p1',
        name: 'Kavya Search',
        city: 'Kochi-Profile',
        lifestyleInterests: ['Architecture', 'Sitar-Profile'],
      });

      const searchHtml = renderToStaticMarkup(
        React.createElement(
          LanguageProvider,
          null,
          React.createElement(SearchScreen, {
            user: INITIAL_USER_PROFILE,
            profiles: [profileWithExtraTag],
            masterDataMap: sampleMasterMap,
            blockedIds: [],
            interestMap: {},
            shortlistIds: [],
            onOpenProfile: () => {},
            onToggleInterest: () => {},
            onToggleShortlist: () => {},
          })
        )
      );

      for (const expected of [
        'Zoroastrian-Custom',
        'Monaco-Custom',
        'Udaipur-Custom',
        'Kochi-Profile',
        'MDes-Custom',
        'Botanist-Custom',
        'Konkani-Custom',
        'Ayurvedic-Custom',
        'Equestrian-Custom',
        'Sitar-Profile',
      ]) {
        assert.ok(
          searchHtml.includes(expected),
          `Expected SearchScreen to include dynamic option "${expected}"`
        );
      }
      assert.ok(searchHtml.includes('Kavya Search'));
    });

    it('renders OnboardingFlow basics fields (#quick-tongue, #quick-religion, #quick-city, #quick-country) from masterDataMap', () => {
      const onboardingHtml = renderToStaticMarkup(
        React.createElement(
          LanguageProvider,
          null,
          React.createElement(OnboardingFlow, {
            initialDraft: INITIAL_ONBOARDING_DRAFT,
            masterDataMap: sampleMasterMap,
            isSignedInWithGoogle: true,
            googleEmail: 'newmember@parinay.example',
            googleDisplayName: 'Priya Sharma',
            onExitToLanding: () => {},
            onGoogleSignIn: async () => false,
            onEmailSignUp: async () => {},
            onCompleteSimpleOnboarding: () => {},
            onSkipToDiscover: () => {},
          })
        )
      );

      assert.ok(onboardingHtml.includes('id="quick-tongue"'));
      assert.ok(onboardingHtml.includes('id="quick-religion"'));
      assert.ok(onboardingHtml.includes('id="quick-city"'));
      assert.ok(onboardingHtml.includes('id="quick-country"'));
      assert.ok(onboardingHtml.includes('Konkani-Custom'));
      assert.ok(onboardingHtml.includes('Zoroastrian-Custom'));
      assert.ok(onboardingHtml.includes('Udaipur-Custom'));
      assert.ok(onboardingHtml.includes('Monaco-Custom'));
    });

    it('renders MyProfileScreen dynamic lifestyle tags and photoModerationStatus/photoModerationNote states', () => {
      const rejectedUser = makeSampleUserProfile({
        lifestyle: ['Equestrian-Custom', 'Ceramics'],
        photoModerationStatus: 'rejected',
        photoModerationNote: 'Please upload a solo portrait without sunglasses.',
      });

      const rejectedHtml = renderToStaticMarkup(
        React.createElement(
          LanguageProvider,
          null,
          React.createElement(MyProfileScreen, {
            user: rejectedUser,
            profiles: [],
            masterDataMap: sampleMasterMap,
            isSignedInWithGoogle: true,
            canAccessAdmin: false,
            staffRole: 'member',
            onUpdateUser: () => {},
            onUnblockProfile: () => {},
            onOpenSubView: () => {},
            onLogout: () => {},
          })
        )
      );

      assert.ok(rejectedHtml.includes('Equestrian-Custom'));
      assert.ok(rejectedHtml.includes('data-testid="photo-moderation-badge"'));
      assert.ok(rejectedHtml.includes('Photo Rejected'));
      assert.ok(rejectedHtml.includes('data-testid="photo-moderation-note"'));
      assert.ok(rejectedHtml.includes('Please upload a solo portrait without sunglasses.'));

      const pendingHtml = renderToStaticMarkup(
        React.createElement(
          LanguageProvider,
          null,
          React.createElement(MyProfileScreen, {
            user: makeSampleUserProfile({ photoModerationStatus: 'pending' }),
            profiles: [],
            masterDataMap: sampleMasterMap,
            onUpdateUser: () => {},
            onUnblockProfile: () => {},
            onOpenSubView: () => {},
            onLogout: () => {},
          })
        )
      );
      assert.ok(pendingHtml.includes('Pending Review'));
      assert.equal(pendingHtml.includes('data-testid="photo-moderation-note"'), false);
    });

    it('renders AuthenticatedTopBar notification counts cleanly and renders concierge intro messages in ChatsScreen', () => {
      const emptyBarHtml = renderToStaticMarkup(
        React.createElement(
          LanguageProvider,
          null,
          React.createElement(AuthenticatedTopBar, {
            user: INITIAL_USER_PROFILE,
            canAccessAdmin: false,
            notifications: [],
            onMarkAllRead: () => {},
            onSelectNotification: () => {},
            onOpenProfile: () => {},
            onGoLanding: () => {},
          })
        )
      );
      assert.ok(emptyBarHtml.includes('aria-label="Notifications (0)"'));

      const liveNotifications: AppNotification[] = [
        {
          id: 'n1',
          title: 'Concierge Introduction',
          body: 'Concierge introduced you.',
          timestamp: 'Just now',
          read: false,
          targetTab: 'chats',
          category: 'concierge',
        },
        {
          id: 'n2',
          title: 'New Interest Received',
          body: 'Ananya expressed interest.',
          timestamp: '5m ago',
          read: false,
          targetTab: 'matches',
          category: 'interest',
        },
      ];

      const populatedBarHtml = renderToStaticMarkup(
        React.createElement(
          LanguageProvider,
          null,
          React.createElement(AuthenticatedTopBar, {
            user: INITIAL_USER_PROFILE,
            canAccessAdmin: false,
            notifications: liveNotifications,
            onMarkAllRead: () => {},
            onSelectNotification: () => {},
            onOpenProfile: () => {},
            onGoLanding: () => {},
          })
        )
      );
      assert.ok(populatedBarHtml.includes('aria-label="Notifications (2)"'));
      assert.ok(populatedBarHtml.includes('>2<'));

      const partner = makeSampleProfile({ id: 'partner-1', name: 'Meera Iyer' });
      const conversations: ChatConversation[] = [
        {
          id: 'me__partner-1',
          profileId: 'partner-1',
          unreadCount: 1,
          isOnline: true,
          messages: [
            {
              id: 'intro_msg_1',
              senderId: 'admin_1',
              text: 'PARINAY Concierge Introduction: Shared love of classical music.',
              timestamp: '10:00 AM',
              type: 'intro',
            },
          ],
        },
      ];

      const chatsHtml = renderToStaticMarkup(
        React.createElement(
          LanguageProvider,
          null,
          React.createElement(ChatsScreen, {
            conversations,
            profiles: [partner],
            selectedProfileId: 'partner-1',
            onSelectConversation: () => {},
            onSendMessage: () => {},
            onOpenProfile: () => {},
            onGoMatches: () => {},
          })
        )
      );
      assert.ok(chatsHtml.includes('data-testid="concierge-intro-message"'));
      assert.ok(chatsHtml.includes('PARINAY Concierge Introduction'));
      assert.ok(chatsHtml.includes('Shared love of classical music.'));
    });
  });

  describe('7. R2 Admin Panel 6-Tab Console, Role RBAC & Tab Controls (SSR & Guards)', () => {
    const sampleMembers: AdminMemberRecord[] = [
      makeSampleAdminMember({
        uid: 'member-a',
        name: 'Aarav Member',
        email: 'aarav@parinay.example',
        membershipTier: 'premium',
        photoModerationStatus: 'pending',
        photoUrl: 'https://example.com/aarav.jpg',
      }),
      makeSampleAdminMember({
        uid: 'member-b',
        name: 'Diya Member',
        email: 'diya@parinay.example',
        membershipTier: 'elite',
        photoModerationStatus: 'approved',
        photoUrl: 'https://example.com/diya.jpg',
      }),
    ];

    const sampleMasterItems: MasterDataItem[] = [
      {
        id: 'md_city_udaipur',
        type: 'city',
        value: 'Udaipur',
        isActive: true,
        sortOrder: 10,
        isDeleted: false,
        createdAtMs: 1_700_000_000_000,
        updatedAtMs: 1_700_000_000_000,
      },
    ];

    const sampleIntros: ConciergeIntroductionRecord[] = [
      {
        id: 'intro_1',
        userAId: 'member-a',
        userBId: 'member-b',
        conversationId: 'member-a__member-b',
        note: 'Curated introduction for shared architectural interests.',
        adminId: 'admin-1',
        adminEmail: 'admin@parinay.example',
        createdAtMs: 1_700_000_500_000,
      },
    ];

    const sampleLogs: AdminAuditLogRecord[] = [
      {
        id: 'log_1',
        adminId: 'admin-1',
        adminEmail: 'admin@parinay.example',
        action: 'concierge_introduce',
        targetUid: 'member-a__member-b',
        metadata: { userAId: 'member-a', userBId: 'member-b' },
        createdAtMs: 1_700_000_500_000,
      },
    ];

    const sampleAnalytics: AdminAnalyticsSnapshot = {
      totalMembers: 2,
      activeMembers: 2,
      pendingVerification: 0,
      verifiedMembers: 2,
      suspendedOrBanned: 0,
      pendingPhotoModeration: 1,
      rejectedPhotos: 0,
      tierDistribution: { essential: 0, premium: 1, elite: 1 },
      totalInterests: 4,
      mutualInterests: 2,
      mutualMatchRatePct: 50,
      conciergeIntroductions: 1,
      totalConversations: 2,
      activeConversations24h: 1,
    };

    it('renders AdminPanelScreen across all 6 tabs via initialTab with accurate active tab markers', () => {
      const tabExpectations: Array<{ tab: AdminTab; testId: string }> = [
        { tab: 'members', testId: 'data-testid="admin-search-input"' },
        { tab: 'analytics', testId: 'data-testid="admin-analytics-tab"' },
        { tab: 'photos', testId: 'data-testid="admin-photos-tab"' },
        { tab: 'master_data', testId: 'data-testid="admin-master-data-tab"' },
        { tab: 'concierge', testId: 'data-testid="admin-concierge-tab"' },
        { tab: 'audit_logs', testId: 'data-testid="admin-audit-logs-tab"' },
      ];

      for (const { tab, testId } of tabExpectations) {
        const html = renderToStaticMarkup(
          React.createElement(
            LanguageProvider,
            null,
            React.createElement(AdminPanelScreen, {
              currentUid: 'super-1',
              currentEmail: 'super@parinay.example',
              staffRole: 'superadmin',
              canAccessAdmin: true,
              isFullAdmin: true,
              initialTab: tab,
              onBack: () => {},
              onToast: () => {},
            })
          )
        );
        assert.ok(html.includes('data-testid="admin-panel-screen"'));
        assert.ok(
          html.includes(testId),
          `Expected initialTab="${tab}" to render ${testId}`
        );
        for (const t of tabExpectations) {
          assert.ok(html.includes(`data-testid="admin-tab-${t.tab}"`));
        }
      }
    });

    it('gates Master Data and Concierge controls to full admins while giving moderators read-only notices', () => {
      // Moderator in AdminPanelScreen (initialTab=master_data and initialTab=concierge)
      const modMasterHtml = renderToStaticMarkup(
        React.createElement(
          LanguageProvider,
          null,
          React.createElement(AdminPanelScreen, {
            currentUid: 'mod-1',
            currentEmail: 'mod@parinay.example',
            staffRole: 'moderator',
            canAccessAdmin: true,
            isFullAdmin: false,
            initialTab: 'master_data',
            onBack: () => {},
            onToast: () => {},
          })
        )
      );
      assert.ok(modMasterHtml.includes('data-testid="admin-master-readonly-notice"'));
      assert.equal(modMasterHtml.includes('data-testid="admin-master-seed-btn"'), false);
      assert.equal(modMasterHtml.includes('data-testid="admin-master-add-form"'), false);

      const modConciergeHtml = renderToStaticMarkup(
        React.createElement(
          LanguageProvider,
          null,
          React.createElement(AdminPanelScreen, {
            currentUid: 'mod-1',
            currentEmail: 'mod@parinay.example',
            staffRole: 'moderator',
            canAccessAdmin: true,
            isFullAdmin: false,
            initialTab: 'concierge',
            onBack: () => {},
            onToast: () => {},
          })
        )
      );
      assert.ok(modConciergeHtml.includes('data-testid="admin-concierge-readonly-notice"'));
      assert.equal(modConciergeHtml.includes('data-testid="admin-concierge-submit"'), false);

      // Admin in AdminPanelScreen sees full CRUD / Seed / Introduce controls
      const adminMasterHtml = renderToStaticMarkup(
        React.createElement(
          LanguageProvider,
          null,
          React.createElement(AdminPanelScreen, {
            currentUid: 'admin-1',
            currentEmail: 'admin@parinay.example',
            staffRole: 'admin',
            canAccessAdmin: true,
            isFullAdmin: true,
            initialTab: 'master_data',
            onBack: () => {},
            onToast: () => {},
          })
        )
      );
      assert.equal(adminMasterHtml.includes('data-testid="admin-master-readonly-notice"'), false);
      assert.ok(adminMasterHtml.includes('data-testid="admin-master-seed-btn"'));
      assert.ok(adminMasterHtml.includes('data-testid="admin-master-add-form"'));

      const adminConciergeHtml = renderToStaticMarkup(
        React.createElement(
          LanguageProvider,
          null,
          React.createElement(AdminPanelScreen, {
            currentUid: 'admin-1',
            currentEmail: 'admin@parinay.example',
            staffRole: 'admin',
            canAccessAdmin: true,
            isFullAdmin: true,
            initialTab: 'concierge',
            onBack: () => {},
            onToast: () => {},
          })
        )
      );
      assert.equal(adminConciergeHtml.includes('data-testid="admin-concierge-readonly-notice"'), false);
      assert.ok(adminConciergeHtml.includes('data-testid="admin-concierge-member-a"'));
      assert.ok(adminConciergeHtml.includes('data-testid="admin-concierge-member-b"'));
      assert.ok(adminConciergeHtml.includes('data-testid="admin-concierge-submit"'));
    });

    it('renders all 5 dedicated admin tab components with populated operational data', () => {
      const analyticsHtml = renderToStaticMarkup(
        React.createElement(
          LanguageProvider,
          null,
          React.createElement(AdminAnalyticsTab, {
            members: sampleMembers,
            analytics: sampleAnalytics,
            loading: false,
            error: null,
            onRefresh: () => {},
          })
        )
      );
      assert.ok(analyticsHtml.includes('data-testid="admin-analytics-tab"'));
      assert.ok(analyticsHtml.includes('data-testid="admin-metric-mutual-rate"'));
      assert.ok(analyticsHtml.includes('50%'));

      const photosHtml = renderToStaticMarkup(
        React.createElement(
          LanguageProvider,
          null,
          React.createElement(AdminPhotoModerationTab, {
            members: sampleMembers,
            currentUid: 'mod-1',
            currentEmail: 'mod@parinay.example',
            onToast: () => {},
          })
        )
      );
      assert.ok(photosHtml.includes('data-testid="admin-photo-card-member-a"'));
      assert.ok(photosHtml.includes('data-testid="admin-photo-approve-member-a"'));
      assert.ok(photosHtml.includes('data-testid="admin-photo-reject-member-a"'));

      const masterHtml = renderToStaticMarkup(
        React.createElement(
          LanguageProvider,
          null,
          React.createElement(AdminMasterDataTab, {
            items: sampleMasterItems,
            isFullAdmin: true,
            currentUid: 'admin-1',
            currentEmail: 'admin@parinay.example',
            onToast: () => {},
          })
        )
      );
      assert.ok(masterHtml.includes('data-testid="admin-master-row-md_city_udaipur"'));
      assert.ok(masterHtml.includes('Udaipur'));

      const conciergeHtml = renderToStaticMarkup(
        React.createElement(
          LanguageProvider,
          null,
          React.createElement(AdminConciergeTab, {
            members: sampleMembers,
            introductions: sampleIntros,
            isFullAdmin: true,
            currentUid: 'admin-1',
            currentEmail: 'admin@parinay.example',
            onToast: () => {},
          })
        )
      );
      assert.ok(conciergeHtml.includes('data-testid="admin-concierge-item-intro_1"'));
      assert.ok(conciergeHtml.includes('Aarav Member'));
      assert.ok(conciergeHtml.includes('Diya Member'));

      const logsHtml = renderToStaticMarkup(
        React.createElement(
          LanguageProvider,
          null,
          React.createElement(AdminAuditLogsTab, {
            logs: sampleLogs,
            members: sampleMembers,
          })
        )
      );
      assert.ok(logsHtml.includes('data-testid="admin-audit-row-log_1"'));
      assert.ok(logsHtml.includes('concierge introduce'));
      assert.ok(logsHtml.includes('admin@parinay.example'));
    });

    it('prevents superadmin from changing their own role before any Firestore write', async () => {
      const selfSuperadmin = makeSampleAdminMember({
        uid: 'super-1',
        role: 'superadmin',
      });
      await assert.rejects(
        () =>
          updateAdminMemberRole({
            targetMember: selfSuperadmin,
            role: 'member',
            adminUid: 'super-1',
            adminEmail: 'super@parinay.example',
          }),
        /cannot change your own staff role/i
      );
    });
  });
});
