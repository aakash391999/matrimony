import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { User as FirebaseUser } from 'firebase/auth';
import { INITIAL_ONBOARDING_DRAFT, INITIAL_USER_PROFILE } from './data/mockData';
import {
  buildStarterUserProfileFromGoogle,
  ensureConversationInFirestore,
  loadUserProfileFromFirestore,
  resolveStaffRole,
  saveFamilyIntroInFirestore,
  saveFamilyMemberInFirestore,
  saveUserProfileToFirestore,
  sendChatMessageInFirestore,
  signInWithEmailPassword,
  signInWithGoogle,
  signOutFromFirebase,
  signUpWithEmailPassword,
  subscribeToAuthChanges,
  subscribeToFamilyData,
  subscribeToMyConversations,
  subscribeToMyInterests,
  subscribeToPublicProfiles,
  updateFamilyIntroStatusInFirestore,
  updateFamilyMemberPermissionsInFirestore,
  upsertInterestInFirestore,
} from './firebase';
import {
  buildMasterDataMap,
  subscribeToMasterData,
} from './services/masterDataService';
import {
  deriveLiveNotifications,
  markAllNotificationsReadInFirestore,
  markNotificationReadInFirestore,
  subscribeToNotificationReadIds,
} from './services/notificationsService';
import type {
  AppNotification,
  AppScreen,
  AuthTab,
  ChatConversation,
  FamilyIntroRequest,
  FamilyMember,
  InterestRecord,
  InterestStatus,
  MasterDataItem,
  MembershipTierId,
  OnboardingDraft,
  Profile,
  QuickHeroSearchCriteria,
  SearchFiltersState,
  SubView,
  ToastItem,
  UserProfile,
  UserRole,
} from './types/vowelle';
import {
  buildHashPath,
  calculateProfileCompletion,
  getTierEntitlements,
  parseLocationToRoute,
} from './utils/matchmaking';
import { AdminPanelScreen } from './components/admin/AdminPanelScreen';
import { AiMatchAssistantScreen } from './components/ai/AiMatchAssistantScreen';
import { SignInModal } from './components/auth/SignInModal';
import { ChatsScreen } from './components/chats/ChatsScreen';
import { DiscoverScreen } from './components/discover/DiscoverScreen';
import { FamilyConnectScreen } from './components/family/FamilyConnectScreen';
import { LanguagePickerModal } from './components/i18n/LanguagePickerModal';
import { LandingPage } from './components/landing/LandingPage';
import {
  AuthenticatedTopBar,
  DesktopSidebar,
  MobileBottomNav,
} from './components/layout/Navigation';
import { MatchesScreen } from './components/matches/MatchesScreen';
import { MembershipScreen } from './components/membership/MembershipScreen';
import { OnboardingFlow } from './components/onboarding/OnboardingFlow';
import { MyProfileScreen } from './components/profile/MyProfileScreen';
import { ProfileDetailScreen } from './components/profile/ProfileDetailScreen';
import { SearchScreen } from './components/search/SearchScreen';
import { VowelleRingAtelier3D } from './components/three/VowelleRingAtelier3D';
import { useLanguage } from './i18n/LanguageContext';
import { ToastStack } from './components/ui/Primitives';

export default function App() {
  const { t } = useLanguage();
  const initialRoute = useMemo(
    () => parseLocationToRoute(window.location.pathname, window.location.search),
    []
  );

  const [screen, setScreen] = useState<AppScreen>(initialRoute.screen);
  const [activeTab, setActiveTab] = useState<AuthTab>(initialRoute.tab);
  const [subView, setSubView] = useState<SubView>(initialRoute.subView);
  const [signInOpen, setSignInOpen] = useState(false);
  const [atelierOpen, setAtelierOpen] = useState(false);

  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [staffRole, setStaffRole] = useState<UserRole>('member');
  const [canAccessAdmin, setCanAccessAdmin] = useState(false);
  const [isFullAdmin, setIsFullAdmin] = useState(false);
  const [user, setUser] = useState<UserProfile>(INITIAL_USER_PROFILE);
  const [firestoreProfiles, setFirestoreProfiles] = useState<Profile[]>([]);
  const [profilesLoading, setProfilesLoading] = useState(true);
  const [masterDataItems, setMasterDataItems] = useState<MasterDataItem[]>([]);
  const [onboardingDraft] = useState<OnboardingDraft>(INITIAL_ONBOARDING_DRAFT);
  const [interestMap, setInterestMap] = useState<Record<string, InterestStatus>>({});
  const [interestRecords, setInterestRecords] = useState<InterestRecord[]>([]);
  const [shortlistIds, setShortlistIds] = useState<string[]>([]);
  const [conversations, setConversations] = useState<ChatConversation[]>([]);
  const [selectedChatProfileId, setSelectedChatProfileId] = useState<string | null>(null);
  const [notificationReadIds, setNotificationReadIds] = useState<Set<string>>(() => new Set());
  const [familyMembers, setFamilyMembers] = useState<FamilyMember[]>([]);
  const [familyIntros, setFamilyIntros] = useState<FamilyIntroRequest[]>([]);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [heroSearchFilters, setHeroSearchFilters] =
    useState<Partial<SearchFiltersState> | null>(null);
  const [autoOpenProfileEdit, setAutoOpenProfileEdit] = useState(false);

  const userRef = useRef<UserProfile>(user);
  userRef.current = user;
  const shortlistIdsRef = useRef<string[]>(shortlistIds);
  shortlistIdsRef.current = shortlistIds;

  const addToast = useCallback((message: string, tone: ToastItem['tone'] = 'default') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-2), { id, message, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  const navigate = useCallback(
    (nextScreen: AppScreen, nextTab: AuthTab = activeTab, nextSubView: SubView = { kind: 'none' }) => {
      setScreen(nextScreen);
      setActiveTab(nextTab);
      setSubView(nextSubView);
      const nextPath = buildHashPath(nextScreen, nextTab, nextSubView);
      if (window.location.pathname !== nextPath) {
        window.history.pushState(
          { screen: nextScreen, tab: nextTab, subView: nextSubView },
          '',
          nextPath
        );
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [activeTab]
  );

  // Sync Firebase Auth session on mount
  useEffect(() => {
    let active = true;
    const unsubscribe = subscribeToAuthChanges((fbUser) => {
      setFirebaseUser(fbUser);
      if (!fbUser) {
        setStaffRole('member');
        setCanAccessAdmin(false);
        setIsFullAdmin(false);
        userRef.current = INITIAL_USER_PROFILE;
        setUser(INITIAL_USER_PROFILE);
        shortlistIdsRef.current = [];
        setShortlistIds([]);
        setSelectedChatProfileId(null);
        setHeroSearchFilters(null);
        setAutoOpenProfileEdit(false);
        setInterestMap({});
        setInterestRecords([]);
        setConversations([]);
        setFamilyMembers([]);
        setFamilyIntros([]);
        setNotificationReadIds(new Set());
        setAuthReady(true);
        return;
      }

      void (async () => {
        try {
          const loaded = await loadUserProfileFromFirestore(fbUser.uid);
          if (!active) return;
          if (loaded) {
            userRef.current = loaded.profile;
            setUser(loaded.profile);
            shortlistIdsRef.current = loaded.shortlistIds;
            setShortlistIds(loaded.shortlistIds);
          } else {
            userRef.current = INITIAL_USER_PROFILE;
            setUser(INITIAL_USER_PROFILE);
            shortlistIdsRef.current = [];
            setShortlistIds([]);
          }
          const resolved = await resolveStaffRole(
            fbUser,
            loaded ? { role: loaded.role, accountStatus: loaded.accountStatus } : null
          );
          if (!active) return;
          setStaffRole(resolved.staffRole);
          setCanAccessAdmin(resolved.canAccessAdmin);
          setIsFullAdmin(resolved.isFullAdmin);
        } catch (err) {
          console.error('Failed loading profile from Firestore:', err);
          if (active) {
            const resolved = await resolveStaffRole(fbUser, null);
            if (active) {
              setStaffRole(resolved.staffRole);
              setCanAccessAdmin(resolved.canAccessAdmin);
              setIsFullAdmin(resolved.isFullAdmin);
            }
          }
        } finally {
          if (active) setAuthReady(true);
        }
      })();
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const currentUid = firebaseUser?.uid ?? null;

  const masterDataMap = useMemo(
    () => buildMasterDataMap(masterDataItems),
    [masterDataItems]
  );

  // Subscribe to public masterData taxonomy (available both unauthenticated and authenticated)
  useEffect(() => {
    const unsubMaster = subscribeToMasterData((items) => {
      setMasterDataItems(items);
    });
    return () => unsubMaster();
  }, []);

  // Subscribe to real-time public profiles from Firestore (available unauthenticated for LandingPage)
  useEffect(() => {
    setProfilesLoading(true);
    const unsubProfiles = subscribeToPublicProfiles(currentUid, (profiles) => {
      setFirestoreProfiles(profiles);
      setProfilesLoading(false);
    });
    return () => unsubProfiles();
  }, [currentUid]);

  // Subscribe to user-scoped real-time Firestore collections when signed in
  useEffect(() => {
    if (!currentUid) {
      setInterestMap({});
      setInterestRecords([]);
      setConversations([]);
      setFamilyMembers([]);
      setFamilyIntros([]);
      setNotificationReadIds(new Set());
      return;
    }

    const unsubInterests = subscribeToMyInterests(
      currentUid,
      (map) => {
        setInterestMap(map);
      },
      (records) => {
        setInterestRecords(records);
      }
    );
    const unsubConvs = subscribeToMyConversations(currentUid, (convs) => {
      setConversations(convs);
    });
    const unsubFamily = subscribeToFamilyData(
      currentUid,
      (members) => setFamilyMembers(members),
      (intros) => setFamilyIntros(intros)
    );
    const unsubNotifReads = subscribeToNotificationReadIds(currentUid, (readIds) => {
      setNotificationReadIds(readIds);
    });

    return () => {
      unsubInterests();
      unsubConvs();
      unsubFamily();
      unsubNotifReads();
    };
  }, [currentUid]);

  useEffect(() => {
    const handlePopState = () => {
      const parsed = parseLocationToRoute(window.location.pathname, window.location.search);
      setScreen(parsed.screen);
      setActiveTab(parsed.tab);
      setSubView(parsed.subView);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const persistIfAuthenticated = useCallback(
    async (
      nextProfile: UserProfile,
      nextShortlist: string[],
      options?: { markPhotoPending?: boolean }
    ): Promise<boolean> => {
      if (!firebaseUser) return true;
      try {
        await saveUserProfileToFirestore(firebaseUser.uid, nextProfile, nextShortlist, options);
        return true;
      } catch (err) {
        console.error('Could not persist profile to Firestore:', err);
        addToast(t('toast.savedLocal'), 'burgundy');
        return false;
      }
    },
    [addToast, firebaseUser, t]
  );

  const handleGoogleSignIn = useCallback(
    async (goDirectlyToApp: boolean): Promise<boolean> => {
      const fbUser = await signInWithGoogle();
      setFirebaseUser(fbUser);

      const loaded = await loadUserProfileFromFirestore(fbUser.uid);
      const resolved = await resolveStaffRole(
        fbUser,
        loaded ? { role: loaded.role, accountStatus: loaded.accountStatus } : null
      );
      setStaffRole(resolved.staffRole);
      setCanAccessAdmin(resolved.canAccessAdmin);
      setIsFullAdmin(resolved.isFullAdmin);
      setAuthReady(true);

      if (loaded) {
        userRef.current = loaded.profile;
        setUser(loaded.profile);
        shortlistIdsRef.current = loaded.shortlistIds;
        setShortlistIds(loaded.shortlistIds);
        setSignInOpen(false);
        addToast(t('toast.signedInBack', { name: loaded.profile.name }), 'gold');
        if (subView.kind !== 'admin') {
          navigate('app', 'discover', { kind: 'none' });
        }
        const comp = calculateProfileCompletion(loaded.profile);
        return comp.percentage >= 50;
      }

      // First-time Google user: create minimal starter profile in Firestore immediately
      const starterProfile = buildStarterUserProfileFromGoogle(fbUser);
      userRef.current = starterProfile;
      setUser(starterProfile);
      shortlistIdsRef.current = [];
      setShortlistIds([]);
      await saveUserProfileToFirestore(fbUser.uid, starterProfile, []);
      setSignInOpen(false);
      addToast(
        t('toast.signedInCreate'),
        'gold'
      );

      if (goDirectlyToApp && subView.kind !== 'admin') {
        navigate('app', 'discover', { kind: 'none' });
      }
      return false;
    },
    [addToast, navigate, subView.kind, t]
  );

  const handleEmailSignIn = useCallback(
    async (email: string, password: string) => {
      const fbUser = await signInWithEmailPassword(email, password);
      setFirebaseUser(fbUser);
      const loaded = await loadUserProfileFromFirestore(fbUser.uid);
      const resolved = await resolveStaffRole(
        fbUser,
        loaded ? { role: loaded.role, accountStatus: loaded.accountStatus } : null
      );
      setStaffRole(resolved.staffRole);
      setCanAccessAdmin(resolved.canAccessAdmin);
      setIsFullAdmin(resolved.isFullAdmin);
      setAuthReady(true);

      if (loaded) {
        userRef.current = loaded.profile;
        setUser(loaded.profile);
        shortlistIdsRef.current = loaded.shortlistIds;
        setShortlistIds(loaded.shortlistIds);
        addToast(t('toast.signedInBack', { name: loaded.profile.name }), 'gold');
      } else {
        const starter = buildStarterUserProfileFromGoogle(fbUser);
        userRef.current = starter;
        setUser(starter);
        shortlistIdsRef.current = [];
        setShortlistIds([]);
        await saveUserProfileToFirestore(fbUser.uid, starter, []);
        addToast(t('toast.signedInBack', { name: starter.name }), 'gold');
      }
      setSignInOpen(false);
      if (subView.kind !== 'admin') {
        navigate('app', 'discover', { kind: 'none' });
      }
    },
    [addToast, navigate, subView.kind, t]
  );

  const handleEmailSignUp = useCallback(
    async (email: string, password: string, fullName: string) => {
      const fbUser = await signUpWithEmailPassword(email, password, fullName);
      setFirebaseUser(fbUser);
      const starter = buildStarterUserProfileFromGoogle(fbUser, { name: fullName });
      userRef.current = starter;
      setUser(starter);
      shortlistIdsRef.current = [];
      setShortlistIds([]);
      await saveUserProfileToFirestore(fbUser.uid, starter, []);
      const resolved = await resolveStaffRole(fbUser, { role: 'member', accountStatus: 'pending_verification' });
      setStaffRole(resolved.staffRole);
      setCanAccessAdmin(resolved.canAccessAdmin);
      setIsFullAdmin(resolved.isFullAdmin);
      setAuthReady(true);
      addToast(t('toast.signedInCreate'), 'gold');
    },
    [addToast, t]
  );

  const handleCompleteSimpleOnboarding = useCallback(
    async (quickDetails: {
      fullName: string;
      lookingFor: 'Bride' | 'Groom';
      age: number;
      city: string;
      country: string;
      motherTongue: string;
      religion: string;
    }) => {
      const current = userRef.current;
      const nextProfile: UserProfile = {
        ...current,
        name: quickDetails.fullName || current.name,
        lookingFor: quickDetails.lookingFor,
        age: quickDetails.age,
        city: quickDetails.city,
        country: quickDetails.country,
        motherTongue: quickDetails.motherTongue,
        religion: quickDetails.religion,
      };
      userRef.current = nextProfile;
      setUser(nextProfile);
      await persistIfAuthenticated(nextProfile, shortlistIdsRef.current);
      addToast(
        t('toast.profileReady', { name: nextProfile.name }),
        'gold'
      );
      navigate('app', 'discover', { kind: 'none' });
    },
    [addToast, navigate, persistIfAuthenticated, t]
  );

  const handleHeroQuickSearch = useCallback(
    (criteria: QuickHeroSearchCriteria) => {
      const resolvedReligion =
        criteria.religion !== 'All'
          ? criteria.religion
          : criteria.community !== 'All'
          ? criteria.community
          : 'All';
      setHeroSearchFilters({
        ageMin: criteria.ageMin,
        ageMax: criteria.ageMax,
        city: criteria.city,
        motherTongue: criteria.motherTongue,
        religion: resolvedReligion,
      });
      addToast(
        `Showing curated matches for ${criteria.lookingFor} (${criteria.ageMin}–${criteria.ageMax} yrs).`,
        'gold'
      );
      navigate('app', 'search', { kind: 'none' });
    },
    [addToast, navigate]
  );

  const allProfiles = firestoreProfiles;

  const visibleProfiles = useMemo(
    () => allProfiles.filter((p) => !user.blockedProfileIds.includes(p.id)),
    [allProfiles, user.blockedProfileIds]
  );

  const matchesBadge = useMemo(
    () => Object.values(interestMap).filter((status) => status === 'received').length,
    [interestMap]
  );

  const chatsBadge = useMemo(
    () => conversations.reduce((sum, conv) => sum + conv.unreadCount, 0),
    [conversations]
  );

  const ensureConversation = useCallback(
    async (profileId: string) => {
      if (firebaseUser) {
        await ensureConversationInFirestore(firebaseUser.uid, profileId);
        return;
      }
      setConversations((prev) => {
        if (prev.some((c) => c.profileId === profileId)) return prev;
        const profile = allProfiles.find((p) => p.id === profileId);
        const newConv: ChatConversation = {
          id: `conv-${profileId}`,
          profileId,
          unreadCount: 0,
          isOnline: Boolean(profile?.recentlyActive),
          messages: [
            {
              id: `welcome-${Date.now()}`,
              senderId: profileId,
              text: `Delighted to connect on PARINAY. Thank you for accepting the introduction.`,
              timestamp: 'Just now',
              type: 'intro',
            },
          ],
        };
        return [newConv, ...prev];
      });
    },
    [allProfiles, firebaseUser]
  );

  const handleSelectConversation = useCallback((profileId: string | null) => {
    setSelectedChatProfileId(profileId);
    if (profileId) {
      setConversations((prev) =>
        prev.map((conv) =>
          conv.profileId === profileId ? { ...conv, unreadCount: 0 } : conv
        )
      );
    }
  }, []);

  const handleOpenChat = useCallback(
    async (profileId: string) => {
      handleSelectConversation(profileId);
      navigate('app', 'chats', { kind: 'none' });
      try {
        await ensureConversation(profileId);
      } catch (err) {
        console.error('Failed to open conversation:', err);
        addToast('Unable to open private conversation right now.', 'burgundy');
      }
    },
    [addToast, ensureConversation, handleSelectConversation, navigate]
  );

  const handleToggleInterest = useCallback(
    async (profileId: string) => {
      const profile = allProfiles.find((p) => p.id === profileId);
      const current = interestMap[profileId] ?? 'none';

      if (current === 'none') {
        const weeklyLimit = getTierEntitlements(userRef.current.membershipTier).weeklyInterestsLimit;
        if (weeklyLimit !== null) {
          const activeSentCount = Object.values(interestMap).filter(
            (st) => st === 'sent' || st === 'mutual'
          ).length;
          if (activeSentCount >= weeklyLimit) {
            addToast(
              `Essential plan allows up to ${weeklyLimit} active interests. Upgrade to Premium for unlimited interests.`,
              'burgundy'
            );
            navigate('app', activeTab, { kind: 'membership' });
            return;
          }
        }
        setInterestMap((prev) => ({ ...prev, [profileId]: 'sent' }));
        if (firebaseUser) {
          try {
            await upsertInterestInFirestore(firebaseUser.uid, profileId, 'sent');
          } catch (err) {
            console.error('Failed to send interest:', err);
            setInterestMap((prev) => ({ ...prev, [profileId]: current }));
            addToast('Unable to send interest right now. Please try again.', 'burgundy');
            return;
          }
        }
        addToast(t('toast.interestSent', { name: profile?.name ?? t('common.member') }), 'gold');
      } else if (current === 'received') {
        setInterestMap((prev) => ({ ...prev, [profileId]: 'mutual' }));
        if (firebaseUser) {
          try {
            await upsertInterestInFirestore(firebaseUser.uid, profileId, 'mutual');
            await ensureConversationInFirestore(firebaseUser.uid, profileId);
          } catch (err) {
            console.error('Failed to accept interest:', err);
            setInterestMap((prev) => ({ ...prev, [profileId]: current }));
            addToast('Unable to accept interest right now. Please try again.', 'burgundy');
            return;
          }
        } else {
          void ensureConversation(profileId);
        }
        addToast(t('toast.mutualSuccess', { name: profile?.name ?? t('common.member') }), 'burgundy');
      } else if (current === 'sent') {
        setInterestMap((prev) => ({ ...prev, [profileId]: 'none' }));
        if (firebaseUser) {
          try {
            await upsertInterestInFirestore(firebaseUser.uid, profileId, 'withdrawn');
          } catch (err) {
            console.error('Failed to withdraw interest:', err);
            setInterestMap((prev) => ({ ...prev, [profileId]: current }));
            addToast('Unable to withdraw interest right now. Please try again.', 'burgundy');
            return;
          }
        }
        addToast(t('toast.interestWithdrawn'));
      } else if (current === 'mutual') {
        await handleOpenChat(profileId);
      }
    },
    [addToast, allProfiles, ensureConversation, firebaseUser, handleOpenChat, interestMap, t]
  );

  const handleDeclineInterest = useCallback(
    async (profileId: string) => {
      const previousStatus = interestMap[profileId] ?? 'none';
      setInterestMap((prev) => ({ ...prev, [profileId]: 'declined' }));
      if (firebaseUser) {
        try {
          await upsertInterestInFirestore(firebaseUser.uid, profileId, 'declined');
        } catch (err) {
          console.error('Failed to decline interest:', err);
          setInterestMap((prev) => ({ ...prev, [profileId]: previousStatus }));
          addToast('Unable to decline invitation right now. Please try again.', 'burgundy');
          return;
        }
      }
      addToast(t('toast.interestDeclined'));
    },
    [addToast, firebaseUser, interestMap, t]
  );

  const handleToggleShortlist = useCallback(
    (profileId: string) => {
      const profile = allProfiles.find((p) => p.id === profileId);
      const prevShortlist = shortlistIdsRef.current;
      const exists = prevShortlist.includes(profileId);
      const next = exists
        ? prevShortlist.filter((id) => id !== profileId)
        : [...prevShortlist, profileId];
      shortlistIdsRef.current = next;
      setShortlistIds(next);
      addToast(
        exists
          ? t('toast.shortlistRemoved', { name: profile?.name ?? t('common.member') })
          : t('toast.shortlistAdded', { name: profile?.name ?? t('common.member') })
      );
      void persistIfAuthenticated(userRef.current, next);
    },
    [addToast, allProfiles, persistIfAuthenticated, t]
  );

  const handleSendMessage = useCallback(
    async (
      profileId: string,
      payload: {
        text: string;
        type?: 'text' | 'voice' | 'attachment';
        attachmentName?: string;
        voiceDuration?: string;
      }
    ) => {
      if (firebaseUser) {
        try {
          await sendChatMessageInFirestore(firebaseUser.uid, profileId, payload);
        } catch (err) {
          console.error('Failed to send message:', err);
          addToast('Message could not be sent. Please try again.', 'burgundy');
        }
        return;
      }
      const nowLabel = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
      setConversations((prev) =>
        prev.map((conv) => {
          if (conv.profileId !== profileId) return conv;
          return {
            ...conv,
            unreadCount: 0,
            messages: [
              ...conv.messages,
              {
                id: `msg-${Date.now()}`,
                senderId: 'me',
                text: payload.text,
                timestamp: `Today · ${nowLabel}`,
                type: payload.type ?? 'text',
                attachmentName: payload.attachmentName,
                voiceDuration: payload.voiceDuration,
              },
            ],
          };
        })
      );
    },
    [addToast, firebaseUser]
  );

  const handleBlockProfile = useCallback(
    (profileId: string) => {
      const profile = allProfiles.find((p) => p.id === profileId);
      const prevUser = userRef.current;
      const next: UserProfile = {
        ...prevUser,
        blockedProfileIds: prevUser.blockedProfileIds.includes(profileId)
          ? prevUser.blockedProfileIds
          : [...prevUser.blockedProfileIds, profileId],
      };
      userRef.current = next;
      setUser(next);
      addToast(t('toast.profileBlocked', { name: profile?.name ?? t('common.member') }));
      navigate('app', activeTab, { kind: 'none' });
      void persistIfAuthenticated(next, shortlistIdsRef.current);
    },
    [activeTab, addToast, allProfiles, navigate, persistIfAuthenticated, t]
  );

  const handleUpdateUser = useCallback(
    async (next: UserProfile) => {
      userRef.current = next;
      setUser(next);
      const saved = await persistIfAuthenticated(next, shortlistIdsRef.current);
      if (saved) {
        addToast(t('toast.profileUpdated'), 'gold');
      }
    },
    [addToast, persistIfAuthenticated, t]
  );

  const handleUpdatePhoto = useCallback(
    async (photoUrl: string) => {
      const next: UserProfile = {
        ...userRef.current,
        photoUrl,
        photoModerationStatus: 'pending',
        photoModerationNote: undefined,
      };
      userRef.current = next;
      setUser(next);
      const saved = await persistIfAuthenticated(next, shortlistIdsRef.current, {
        markPhotoPending: true,
      });
      if (saved) {
        addToast(t('toast.profileUpdated'), 'gold');
      }
    },
    [addToast, persistIfAuthenticated, t]
  );

  const handleLogout = useCallback(async () => {
    if (firebaseUser) {
      try {
        await signOutFromFirebase();
      } catch (err) {
        console.error('Sign out error:', err);
      }
    }
    setFirebaseUser(null);
    setStaffRole('member');
    setCanAccessAdmin(false);
    setIsFullAdmin(false);
    userRef.current = INITIAL_USER_PROFILE;
    setUser(INITIAL_USER_PROFILE);
    shortlistIdsRef.current = [];
    setShortlistIds([]);
    setSelectedChatProfileId(null);
    setHeroSearchFilters(null);
    setAutoOpenProfileEdit(false);
    setInterestMap({});
    setInterestRecords([]);
    setConversations([]);
    setFamilyMembers([]);
    setFamilyIntros([]);
    setNotificationReadIds(new Set());
    addToast(t('toast.signedOut'));
    navigate('landing');
  }, [addToast, firebaseUser, navigate, t]);

  const notifications = useMemo<AppNotification[]>(() => {
    if (!currentUid) return [];
    return deriveLiveNotifications({
      uid: currentUid,
      interestRecords,
      conversations,
      familyIntros,
      profiles: visibleProfiles,
      readIds: notificationReadIds,
    });
  }, [conversations, currentUid, familyIntros, interestRecords, notificationReadIds, visibleProfiles]);

  const handleMarkAllRead = useCallback(() => {
    const unreadIds = notifications.filter((n) => !n.read).map((n) => n.id);
    if (unreadIds.length === 0) return;
    setNotificationReadIds((prev) => {
      const next = new Set(prev);
      unreadIds.forEach((id) => next.add(id));
      return next;
    });
    if (currentUid) {
      void markAllNotificationsReadInFirestore(currentUid, unreadIds).catch((err) => {
        console.error('Failed to mark all notifications read:', err);
      });
    }
  }, [currentUid, notifications]);

  const handleSelectNotification = useCallback(
    (notif: AppNotification) => {
      if (!notif.read) {
        setNotificationReadIds((prev) => {
          const next = new Set(prev);
          next.add(notif.id);
          return next;
        });
        if (currentUid) {
          void markNotificationReadInFirestore(currentUid, notif.id).catch((err) => {
            console.error('Failed to mark notification read:', err);
          });
        }
      }
      if (notif.targetTab === 'chats' && notif.targetProfileId) {
        setSelectedChatProfileId(notif.targetProfileId);
        navigate('app', 'chats', { kind: 'none' });
      } else if (notif.targetTab === 'profile' && notif.category === 'family') {
        navigate('app', 'profile', { kind: 'family-connect' });
      } else if (notif.targetProfileId && notif.targetTab !== 'profile') {
        navigate('app', notif.targetTab, {
          kind: 'profile-detail',
          profileId: notif.targetProfileId,
        });
      } else {
        navigate('app', notif.targetTab, { kind: 'none' });
      }
    },
    [currentUid, navigate]
  );

  const detailProfile =
    subView.kind === 'profile-detail'
      ? visibleProfiles.find((p) => p.id === subView.profileId) ?? null
      : null;

  const hideMobileBottomNav =
    subView.kind === 'profile-detail' ||
    (activeTab === 'chats' && subView.kind === 'none' && Boolean(selectedChatProfileId));

  return (
    <>
      <LanguagePickerModal />
      <VowelleRingAtelier3D open={atelierOpen} onClose={() => setAtelierOpen(false)} />
      <SignInModal
        open={signInOpen}
        onClose={() => setSignInOpen(false)}
        onGoogleSignIn={async () => {
          await handleGoogleSignIn(true);
        }}
        onEmailSignIn={handleEmailSignIn}
        onSwitchToOnboarding={() => navigate('onboarding')}
      />

      <ToastStack
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />

      {/* Screen A: Public Landing Page (No mobile bottom nav) */}
      {screen === 'landing' && (
        <>
          <LandingPage
            profiles={visibleProfiles}
            profilesLoading={profilesLoading}
            masterDataMap={masterDataMap}
            onOpenSignIn={() => setSignInOpen(true)}
            onStartOnboarding={() => navigate('onboarding')}
            onEnterDemoApp={(targetProfileId) => {
              if (targetProfileId) {
                navigate('app', 'discover', {
                  kind: 'profile-detail',
                  profileId: targetProfileId,
                });
              } else {
                navigate('app', 'discover', { kind: 'none' });
              }
            }}
            onHeroQuickSearch={handleHeroQuickSearch}
            onOpenMembershipInApp={() => navigate('app', 'profile', { kind: 'membership' })}
            onOpenAtelier3D={() => setAtelierOpen(true)}
            isSignedInWithGoogle={Boolean(firebaseUser)}
            userName={user.name}
          />
        </>
      )}

      {/* Screen B: Simplified Google & Email Registration + Optional Quick Starter */}
      {screen === 'onboarding' && (
        <OnboardingFlow
          initialDraft={onboardingDraft}
          masterDataMap={masterDataMap}
          isSignedInWithGoogle={Boolean(firebaseUser)}
          googleEmail={firebaseUser?.email ?? undefined}
          googleDisplayName={firebaseUser?.displayName ?? undefined}
          onExitToLanding={() => navigate('landing')}
          onGoogleSignIn={() => handleGoogleSignIn(false)}
          onEmailSignUp={handleEmailSignUp}
          onCompleteSimpleOnboarding={handleCompleteSimpleOnboarding}
          onSkipToDiscover={() => {
            navigate('app', 'discover', { kind: 'none' });
          }}
        />
      )}

      {/* Screen C: Authenticated Member Application */}
      {screen === 'app' && (
        <div className="min-h-screen bg-[#FFFDFD] text-[#240A0E]">
          <DesktopSidebar
            activeTab={activeTab}
            subView={subView}
            user={user}
            canAccessAdmin={canAccessAdmin}
            matchesBadge={matchesBadge}
            chatsBadge={chatsBadge}
            onSelectTab={(tab) => {
              if (tab !== 'chats') setSelectedChatProfileId(null);
              navigate('app', tab, { kind: 'none' });
            }}
            onOpenSubView={(view) => navigate('app', activeTab, view)}
            onOpenAtelier3D={() => setAtelierOpen(true)}
            onGoLanding={() => navigate('landing')}
          />

          <div className="lg:pl-64 flex flex-col min-h-screen">
            <AuthenticatedTopBar
              user={user}
              canAccessAdmin={canAccessAdmin}
              notifications={notifications}
              onMarkAllRead={handleMarkAllRead}
              onSelectNotification={handleSelectNotification}
              onOpenProfile={() => navigate('app', 'profile', { kind: 'none' })}
              onOpenAdmin={() => navigate('app', 'profile', { kind: 'admin' })}
              onGoLanding={() => navigate('landing')}
            />

            <main
              className={`flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 ${
                hideMobileBottomNav ? 'pb-8' : 'pb-24 lg:pb-12'
              }`}
            >
              {subView.kind === 'profile-detail' && detailProfile ? (
                <ProfileDetailScreen
                  profile={detailProfile}
                  interestStatus={interestMap[detailProfile.id] ?? 'none'}
                  shortlisted={shortlistIds.includes(detailProfile.id)}
                  onBack={() => navigate('app', activeTab, { kind: 'none' })}
                  onToggleInterest={handleToggleInterest}
                  onToggleShortlist={handleToggleShortlist}
                  onOpenChat={handleOpenChat}
                  onOpenAiAssistant={() =>
                    navigate('app', activeTab, { kind: 'ai-assistant' })
                  }
                  onBlockProfile={handleBlockProfile}
                />
              ) : subView.kind === 'membership' ? (
                <MembershipScreen
                  currentTier={user.membershipTier}
                  userCountry={user.country}
                  isAuthenticated={Boolean(firebaseUser)}
                  onSelectTier={(tier: MembershipTierId) => {
                    const next = { ...userRef.current, membershipTier: tier };
                    userRef.current = next;
                    setUser(next);
                    addToast(t('toast.membershipUpdated', { tier: tier.toUpperCase() }), 'gold');
                  }}
                  onBack={() => navigate('app', activeTab, { kind: 'none' })}
                />
              ) : subView.kind === 'ai-assistant' ? (
                <AiMatchAssistantScreen
                  profiles={visibleProfiles}
                  interestMap={interestMap}
                  membershipTier={user.membershipTier}
                  onBack={() => navigate('app', activeTab, { kind: 'none' })}
                  onOpenProfile={(profileId) =>
                    navigate('app', activeTab, { kind: 'profile-detail', profileId })
                  }
                  onOpenMembership={() => navigate('app', activeTab, { kind: 'membership' })}
                  onSendStarterToChat={(profileId, text) => {
                    const target = visibleProfiles.find((p) => p.id === profileId);
                    void (async () => {
                      if (!firebaseUser) {
                        await ensureConversation(profileId);
                      }
                      await handleSendMessage(profileId, { text, type: 'text' });
                      handleSelectConversation(profileId);
                      addToast(t('toast.starterSent', { name: target?.name ?? t('common.member') }), 'gold');
                      navigate('app', 'chats', { kind: 'none' });
                    })();
                  }}
                />
              ) : subView.kind === 'family-connect' ? (
                <FamilyConnectScreen
                  members={familyMembers}
                  introRequests={familyIntros}
                  profiles={visibleProfiles}
                  membershipTier={user.membershipTier}
                  onBack={() => navigate('app', activeTab, { kind: 'none' })}
                  onOpenMembership={() => navigate('app', activeTab, { kind: 'membership' })}
                  onInviteMember={(member) => {
                    const maxMembers = getTierEntitlements(userRef.current.membershipTier).maxFamilyMembers;
                    if (maxMembers !== null && familyMembers.length >= maxMembers) {
                      addToast(
                        `Your ${userRef.current.membershipTier} plan allows up to ${maxMembers} family member${maxMembers === 1 ? '' : 's'}. Upgrade to add more.`,
                        'burgundy'
                      );
                      navigate('app', activeTab, { kind: 'membership' });
                      return;
                    }
                    const newMember: FamilyMember = {
                      ...member,
                      id: `fam-${Date.now()}`,
                      status: 'Invitation Sent',
                    };
                    setFamilyMembers((prev) => [...prev, newMember]);
                    if (firebaseUser) {
                      void (async () => {
                        try {
                          await saveFamilyMemberInFirestore(firebaseUser.uid, newMember);
                          addToast(t('toast.familyInvited', { name: member.name, relationship: member.relationship }), 'gold');
                        } catch (err) {
                          console.error('Failed to invite family member:', err);
                          setFamilyMembers((prev) => prev.filter((m) => m.id !== newMember.id));
                          addToast('Unable to save family invitation right now.', 'burgundy');
                        }
                      })();
                    } else {
                      addToast(t('toast.familyInvited', { name: member.name, relationship: member.relationship }), 'gold');
                    }
                  }}
                  onUpdatePermission={(memberId, key, value) => {
                    const targetMember = familyMembers.find((m) => m.id === memberId);
                    if (!targetMember) return;
                    const previousPerms = targetMember.permissions;
                    const updatedPerms = { ...previousPerms, [key]: value };
                    setFamilyMembers((prev) =>
                      prev.map((m) => (m.id === memberId ? { ...m, permissions: updatedPerms } : m))
                    );
                    if (firebaseUser) {
                      void (async () => {
                        try {
                          await updateFamilyMemberPermissionsInFirestore(
                            firebaseUser.uid,
                            memberId,
                            updatedPerms
                          );
                        } catch (err) {
                          console.error('Failed to update family permissions:', err);
                          setFamilyMembers((prev) =>
                            prev.map((m) => (m.id === memberId ? { ...m, permissions: previousPerms } : m))
                          );
                          addToast('Unable to update family permissions right now.', 'burgundy');
                        }
                      })();
                    }
                  }}
                  onUpdateIntroStatus={(introId, status) => {
                    const targetIntro = familyIntros.find((item) => item.id === introId);
                    const previousStatus = targetIntro?.status ?? 'Pending';
                    setFamilyIntros((prev) =>
                      prev.map((item) =>
                        item.id === introId ? { ...item, status } : item
                      )
                    );
                    if (firebaseUser) {
                      void (async () => {
                        try {
                          await updateFamilyIntroStatusInFirestore(firebaseUser.uid, introId, status);
                          addToast(t('toast.introUpdated', { status }));
                        } catch (err) {
                          console.error('Failed to update family intro status:', err);
                          setFamilyIntros((prev) =>
                            prev.map((item) =>
                              item.id === introId ? { ...item, status: previousStatus } : item
                            )
                          );
                          addToast('Unable to update family introduction right now.', 'burgundy');
                        }
                      })();
                    } else {
                      addToast(t('toast.introUpdated', { status }));
                    }
                  }}
                  onScheduleIntro={(intro) => {
                    const newIntro: FamilyIntroRequest = {
                      ...intro,
                      id: `intro-${Date.now()}`,
                      status: 'Pending',
                    };
                    setFamilyIntros((prev) => [newIntro, ...prev]);
                    if (firebaseUser) {
                      void (async () => {
                        try {
                          await saveFamilyIntroInFirestore(firebaseUser.uid, newIntro);
                          addToast(t('toast.introScheduled'), 'gold');
                        } catch (err) {
                          console.error('Failed to schedule family introduction:', err);
                          setFamilyIntros((prev) => prev.filter((item) => item.id !== newIntro.id));
                          addToast('Unable to schedule family introduction right now.', 'burgundy');
                        }
                      })();
                    } else {
                      addToast(t('toast.introScheduled'), 'gold');
                    }
                  }}
                />
              ) : subView.kind === 'admin' ? (
                !authReady ? (
                  <div className="max-w-xl mx-auto py-12 px-6 bg-[#FBF9F5] border border-[#F0E2E4] rounded-2xl text-center text-sm text-[#6B4C51]">
                    Verifying staff authorization...
                  </div>
                ) : !canAccessAdmin || !firebaseUser ? (
                  <div
                    data-testid="admin-access-denied"
                    className="max-w-xl mx-auto py-12 px-6 bg-[#FBF9F5] border border-[#F0E2E4] rounded-2xl text-center space-y-4"
                  >
                    <h1 className="font-editorial text-2xl text-[#1E1B18]">
                      {t('admin.accessDeniedTitle')}
                    </h1>
                    <p className="text-sm text-[#6B4C51] leading-relaxed">
                      {t('admin.accessDeniedBody')}
                    </p>
                    {firebaseUser && (
                      <p className="text-xs text-[#6B4C51] bg-white border border-[#F0E2E4] rounded-xl px-3.5 py-2 inline-block">
                        Signed in as <strong>{firebaseUser.email || firebaseUser.uid}</strong> (role:{' '}
                        <code>{staffRole}</code>)
                      </p>
                    )}
                    <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                      <button
                        type="button"
                        onClick={() => setSignInOpen(true)}
                        className="min-h-[44px] px-5 rounded-xl bg-[#8C1C30] text-white text-sm font-medium hover:bg-[#6E1424] transition-colors cursor-pointer"
                      >
                        {firebaseUser ? 'Switch / Sign In Account' : 'Sign In to Admin Console'}
                      </button>
                      <button
                        type="button"
                        onClick={() => navigate('app', 'discover', { kind: 'none' })}
                        className="min-h-[44px] px-5 rounded-xl border border-[#F0E2E4] bg-white text-[#240A0E] text-sm font-medium hover:bg-[#FAF4F4] transition-colors cursor-pointer"
                      >
                        {t('common.back')}
                      </button>
                    </div>
                  </div>
                ) : (
                  <AdminPanelScreen
                    currentUid={firebaseUser.uid}
                    currentEmail={firebaseUser.email}
                    staffRole={staffRole}
                    canAccessAdmin={canAccessAdmin}
                    isFullAdmin={isFullAdmin}
                    onBack={() => navigate('app', 'profile', { kind: 'none' })}
                    onToast={addToast}
                  />
                )
              ) : activeTab === 'discover' ? (
                <DiscoverScreen
                  user={user}
                  profiles={visibleProfiles}
                  interestMap={interestMap}
                  shortlistIds={shortlistIds}
                  onOpenProfile={(profileId) =>
                    navigate('app', 'discover', { kind: 'profile-detail', profileId })
                  }
                  onToggleInterest={handleToggleInterest}
                  onToggleShortlist={handleToggleShortlist}
                  onOpenSubView={(view) => navigate('app', 'discover', view)}
                  onOpenCompleteProfile={() => {
                    setAutoOpenProfileEdit(true);
                    navigate('app', 'profile', { kind: 'none' });
                  }}
                />
              ) : activeTab === 'search' ? (
                <SearchScreen
                  user={user}
                  profiles={visibleProfiles}
                  masterDataMap={masterDataMap}
                  blockedIds={user.blockedProfileIds}
                  interestMap={interestMap}
                  shortlistIds={shortlistIds}
                  initialFilters={heroSearchFilters}
                  onOpenProfile={(profileId) =>
                    navigate('app', 'search', { kind: 'profile-detail', profileId })
                  }
                  onToggleInterest={handleToggleInterest}
                  onToggleShortlist={handleToggleShortlist}
                  onOpenMembership={() => navigate('app', 'search', { kind: 'membership' })}
                />
              ) : activeTab === 'matches' ? (
                <MatchesScreen
                  profiles={visibleProfiles}
                  interestMap={interestMap}
                  shortlistIds={shortlistIds}
                  onOpenProfile={(profileId) =>
                    navigate('app', 'matches', { kind: 'profile-detail', profileId })
                  }
                  onAcceptInterest={handleToggleInterest}
                  onDeclineInterest={handleDeclineInterest}
                  onSendInterest={handleToggleInterest}
                  onToggleShortlist={handleToggleShortlist}
                  onOpenChat={handleOpenChat}
                  onGoDiscover={() => navigate('app', 'discover', { kind: 'none' })}
                />
              ) : activeTab === 'chats' ? (
                <ChatsScreen
                  conversations={conversations}
                  profiles={visibleProfiles}
                  selectedProfileId={selectedChatProfileId}
                  onSelectConversation={handleSelectConversation}
                  onSendMessage={handleSendMessage}
                  onOpenProfile={(profileId) =>
                    navigate('app', 'chats', { kind: 'profile-detail', profileId })
                  }
                  onGoMatches={() => navigate('app', 'matches', { kind: 'none' })}
                />
              ) : (
                <MyProfileScreen
                  user={user}
                  profiles={allProfiles}
                  masterDataMap={masterDataMap}
                  isSignedInWithGoogle={Boolean(firebaseUser)}
                  canAccessAdmin={canAccessAdmin}
                  staffRole={staffRole}
                  autoOpenEdit={autoOpenProfileEdit}
                  onAutoOpenHandled={() => setAutoOpenProfileEdit(false)}
                  onUpdateUser={(next) => {
                    void handleUpdateUser(next);
                  }}
                  onUpdatePhoto={handleUpdatePhoto}
                  onUnblockProfile={(profileId) => {
                    const prevUser = userRef.current;
                    const next: UserProfile = {
                      ...prevUser,
                      blockedProfileIds: prevUser.blockedProfileIds.filter((id) => id !== profileId),
                    };
                    userRef.current = next;
                    setUser(next);
                    const unblocked = allProfiles.find((p) => p.id === profileId);
                    addToast(t('toast.profileUnblocked', { name: unblocked?.name ?? t('common.member') }));
                    void persistIfAuthenticated(next, shortlistIdsRef.current);
                  }}
                  onOpenSubView={(view) => navigate('app', 'profile', view)}
                  onLogout={() => {
                    void handleLogout();
                  }}
                />
              )}
            </main>
          </div>

          {!hideMobileBottomNav && (
            <MobileBottomNav
              activeTab={activeTab}
              onSelectTab={(tab) => {
                if (tab !== 'chats') setSelectedChatProfileId(null);
                navigate('app', tab, { kind: 'none' });
              }}
              matchesBadge={matchesBadge}
              chatsBadge={chatsBadge}
            />
          )}
        </div>
      )}
    </>
  );
}
