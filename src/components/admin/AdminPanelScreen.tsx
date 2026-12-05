import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BadgeCheck,
  BarChart3,
  Camera,
  ClipboardList,
  Crown,
  Database,
  Filter,
  HeartHandshake,
  Lock,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  UserCheck,
  UserCog,
  Users,
  X,
} from 'lucide-react';
import {
  fetchAdminMembers,
  subscribeToAdminMembers,
  updateAdminMemberStatus,
  updateAdminMemberTier,
  updateAdminMemberVerification,
} from '../../firebase';
import { useLanguage } from '../../i18n/LanguageContext';
import {
  fetchAdminAnalytics,
  subscribeToAdminAuditLogs,
  subscribeToConciergeIntroductions,
  updateAdminMemberRole,
} from '../../services/adminService';
import { subscribeToMasterData } from '../../services/masterDataService';
import type {
  AccountStatus,
  AdminAnalyticsSnapshot,
  AdminAuditLogRecord,
  AdminMemberRecord,
  AdminTab,
  ConciergeIntroductionRecord,
  MasterDataItem,
  MembershipTierId,
  ToastItem,
  UserRole,
  VerificationStatus,
} from '../../types/vowelle';
import { ConfirmationDialog, EditorialImage, FormField, Modal } from '../ui/Primitives';
import { AdminAnalyticsTab } from './AdminAnalyticsTab';
import { AdminAuditLogsTab } from './AdminAuditLogsTab';
import { AdminConciergeTab } from './AdminConciergeTab';
import { AdminMasterDataTab } from './AdminMasterDataTab';
import { AdminPhotoModerationTab } from './AdminPhotoModerationTab';

interface AdminPanelScreenProps {
  currentUid: string | null;
  currentEmail: string | null;
  staffRole: UserRole;
  canAccessAdmin: boolean;
  isFullAdmin: boolean;
  onBack: () => void;
  onToast: (message: string, tone?: ToastItem['tone']) => void;
  initialTab?: AdminTab;
}

const PRESET_VERIFICATION_BADGES = [
  'Google Verified Account',
  'Government ID Verified',
  'Academic & Career Verified',
  'Video Liveness Verified',
  'Concierge Vetted',
];

const ASSIGNABLE_ROLES: UserRole[] = [
  'member',
  'moderator',
  'concierge',
  'admin',
  'superadmin',
];

function formatDateTime(ms?: number): string {
  if (!ms) return '—';
  try {
    return new Date(ms).toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return '—';
  }
}

function toDateInputValue(iso: string | null): string {
  if (!iso) return '';
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return d.toISOString().slice(0, 10);
  } catch {
    return '';
  }
}

function accountStatusStyle(status: AccountStatus): string {
  switch (status) {
    case 'active':
      return 'bg-[#EBF7F0] text-[#1F7A52] border-[#BCE3CE]';
    case 'pending_verification':
      return 'bg-[#FDF6E7] text-[#8C6B14] border-[#E5C55C]/60';
    case 'suspended':
      return 'bg-[#FFF3E6] text-[#B45309] border-[#F6C89F]';
    case 'banned':
      return 'bg-[#FDECEC] text-[#B8001F] border-[#F5B8C2]';
  }
}

function verificationStatusStyle(status: VerificationStatus): string {
  switch (status) {
    case 'verified':
      return 'bg-[#EBF7F0] text-[#1F7A52] border-[#BCE3CE]';
    case 'pending':
      return 'bg-[#FDF6E7] text-[#8C6B14] border-[#E5C55C]/60';
    case 'rejected':
      return 'bg-[#FDECEC] text-[#B8001F] border-[#F5B8C2]';
    case 'unverified':
      return 'bg-[#F5F2EE] text-[#6B4C51] border-[#E4DCD5]';
  }
}

function tierBadgeStyle(tier: MembershipTierId): string {
  switch (tier) {
    case 'elite':
      return 'bg-[#1E1B18] text-[#E5C55C] border-[#C5A059]';
    case 'premium':
      return 'bg-[#8C1C30] text-[#FFFDFD] border-[#8C1C30]';
    case 'essential':
      return 'bg-[#FBF9F5] text-[#1E1B18] border-[#E5DCD3]';
  }
}

function formatLabel(value: string): string {
  return value.replace(/_/g, ' ');
}

export const AdminPanelScreen: React.FC<AdminPanelScreenProps> = ({
  currentUid,
  currentEmail,
  staffRole,
  canAccessAdmin,
  isFullAdmin,
  onBack,
  onToast,
  initialTab = 'members',
}) => {
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState<AdminTab>(initialTab);
  const [members, setMembers] = useState<AdminMemberRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Additional Admin Subscriptions (Analytics, Master Data, Concierge, Audit Logs)
  const [masterDataItems, setMasterDataItems] = useState<MasterDataItem[]>([]);
  const [auditLogs, setAuditLogs] = useState<AdminAuditLogRecord[]>([]);
  const [conciergeIntros, setConciergeIntros] = useState<ConciergeIntroductionRecord[]>([]);
  const [analytics, setAnalytics] = useState<AdminAnalyticsSnapshot | null>(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);
  const [analyticsError, setAnalyticsError] = useState<string | null>(null);

  // Search & multi-filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [accountStatusFilter, setAccountStatusFilter] = useState<'all' | AccountStatus>('all');
  const [verificationFilter, setVerificationFilter] = useState<'all' | VerificationStatus>('all');
  const [tierFilter, setTierFilter] = useState<'all' | MembershipTierId>('all');
  const [roleFilter, setRoleFilter] = useState<'all' | UserRole>('all');

  // Selected member & modal form state
  const [selectedUid, setSelectedUid] = useState<string | null>(null);
  const [verifStatusDraft, setVerifStatusDraft] = useState<VerificationStatus>('pending');
  const [verifBadgesDraft, setVerifBadgesDraft] = useState<string[]>([]);
  const [customBadgeInput, setCustomBadgeInput] = useState('');
  const [verifNoteDraft, setVerifNoteDraft] = useState('');

  const [statusDraft, setStatusDraft] = useState<'active' | 'suspended' | 'banned'>('active');
  const [statusReasonDraft, setStatusReasonDraft] = useState('');
  const [statusConfirmOpen, setStatusConfirmOpen] = useState(false);

  const [tierDraft, setTierDraft] = useState<MembershipTierId>('essential');
  const [validUntilDraft, setValidUntilDraft] = useState('');
  const [clearValidUntil, setClearValidUntil] = useState(false);
  const [explicitlyClearedValidUntil, setExplicitlyClearedValidUntil] = useState(false);

  const [roleDraft, setRoleDraft] = useState<UserRole>('member');

  const [savingSection, setSavingSection] = useState<
    'verification' | 'status' | 'tier' | 'role' | null
  >(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const selectedMember = useMemo(
    () => members.find((m) => m.uid === selectedUid) ?? null,
    [members, selectedUid]
  );

  useEffect(() => {
    if (!canAccessAdmin || !currentUid) {
      setMembers([]);
      setMasterDataItems([]);
      setAuditLogs([]);
      setConciergeIntros([]);
      setAnalytics(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setLoadError(null);
    const unsubMembers = subscribeToAdminMembers(
      (list) => {
        setMembers(list);
        setLoading(false);
        setLoadError(null);
      },
      (err) => {
        setLoading(false);
        setLoadError(err.message || 'Unable to load member directory from Firestore.');
      }
    );

    const unsubMasterData = subscribeToMasterData((items) => {
      setMasterDataItems(items);
    });

    const unsubAuditLogs = subscribeToAdminAuditLogs((logs) => {
      setAuditLogs(logs);
    });

    const unsubConcierge = subscribeToConciergeIntroductions((items) => {
      setConciergeIntros(items);
    });

    return () => {
      unsubMembers();
      unsubMasterData();
      unsubAuditLogs();
      unsubConcierge();
    };
  }, [canAccessAdmin, currentUid]);

  const refreshAnalytics = useCallback(
    async (memberList: AdminMemberRecord[] = members) => {
      if (!canAccessAdmin || !currentUid) return;
      setAnalyticsLoading(true);
      setAnalyticsError(null);
      try {
        const snapshot = await fetchAdminAnalytics(memberList);
        setAnalytics(snapshot);
      } catch (err) {
        setAnalyticsError(
          err instanceof Error ? err.message : 'Unable to compute platform analytics.'
        );
      } finally {
        setAnalyticsLoading(false);
      }
    },
    [canAccessAdmin, currentUid, members]
  );

  useEffect(() => {
    if (canAccessAdmin && currentUid && activeTab === 'analytics' && !analytics && !analyticsLoading) {
      void refreshAnalytics(members);
    }
  }, [activeTab, analytics, analyticsLoading, canAccessAdmin, currentUid, members, refreshAnalytics]);

  // Sync draft state when opening a member modal
  const openManageMember = (member: AdminMemberRecord) => {
    setSelectedUid(member.uid);
    setVerifStatusDraft(member.verificationStatus);
    setVerifBadgesDraft(member.verifications);
    setCustomBadgeInput('');
    setVerifNoteDraft(member.verificationNote);

    setStatusDraft(
      member.accountStatus === 'suspended' || member.accountStatus === 'banned'
        ? member.accountStatus
        : 'active'
    );
    setStatusReasonDraft('');
    setStatusConfirmOpen(false);

    setTierDraft(member.membershipTier);
    setValidUntilDraft(toDateInputValue(member.validUntil));
    setClearValidUntil(false);
    setExplicitlyClearedValidUntil(false);

    setRoleDraft(member.role);
    setActionError(null);
  };

  const handleManualRefresh = async () => {
    if (!canAccessAdmin || !currentUid) return;
    setRefreshing(true);
    setLoadError(null);
    try {
      const list = await fetchAdminMembers();
      setMembers(list);
      if (activeTab === 'analytics') {
        await refreshAnalytics(list);
      }
      onToast(t('admin.refreshed'), 'gold');
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Unable to refresh member records.');
    } finally {
      setRefreshing(false);
    }
  };

  const kpis = useMemo(() => {
    let pendingVerification = 0;
    let verified = 0;
    let restricted = 0;
    let essential = 0;
    let premium = 0;
    let elite = 0;
    let pendingPhotos = 0;

    for (const m of members) {
      if (m.verificationStatus === 'pending' || m.accountStatus === 'pending_verification') {
        pendingVerification += 1;
      }
      if (m.verificationStatus === 'verified') {
        verified += 1;
      }
      if (m.accountStatus === 'suspended' || m.accountStatus === 'banned') {
        restricted += 1;
      }
      if (m.photoUrl.trim().length > 0 && m.photoModerationStatus === 'pending') {
        pendingPhotos += 1;
      }
      if (m.membershipTier === 'elite') elite += 1;
      else if (m.membershipTier === 'premium') premium += 1;
      else essential += 1;
    }

    return {
      total: members.length,
      pendingVerification,
      verified,
      restricted,
      essential,
      premium,
      elite,
      pendingPhotos,
    };
  }, [members]);

  const filteredMembers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return members.filter((m) => {
      if (accountStatusFilter !== 'all' && m.accountStatus !== accountStatusFilter) return false;
      if (verificationFilter !== 'all' && m.verificationStatus !== verificationFilter) return false;
      if (tierFilter !== 'all' && m.membershipTier !== tierFilter) return false;
      if (roleFilter !== 'all' && m.role !== roleFilter) return false;

      if (q.length > 0) {
        const haystack = [m.name, m.email, m.uid, m.city, m.country, m.phone]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [members, searchQuery, accountStatusFilter, verificationFilter, tierFilter, roleFilter]);

  const hasActiveFilters =
    searchQuery.trim().length > 0 ||
    accountStatusFilter !== 'all' ||
    verificationFilter !== 'all' ||
    tierFilter !== 'all' ||
    roleFilter !== 'all';

  const resetFilters = () => {
    setSearchQuery('');
    setAccountStatusFilter('all');
    setVerificationFilter('all');
    setTierFilter('all');
    setRoleFilter('all');
  };

  const toggleBadge = (badge: string) => {
    setVerifBadgesDraft((prev) =>
      prev.includes(badge)
        ? prev.filter((item) => item !== badge)
        : [...prev, badge].slice(0, 10)
    );
  };

  const addCustomBadge = () => {
    const trimmed = customBadgeInput.trim().slice(0, 80);
    if (!trimmed) return;
    if (!verifBadgesDraft.includes(trimmed)) {
      setVerifBadgesDraft((prev) => [...prev, trimmed].slice(0, 10));
    }
    setCustomBadgeInput('');
  };

  const handleSaveVerification = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMember || !currentUid) return;
    setSavingSection('verification');
    setActionError(null);
    try {
      await updateAdminMemberVerification({
        targetMember: selectedMember,
        verificationStatus: verifStatusDraft,
        verifications: verifBadgesDraft,
        verificationNote: verifNoteDraft,
        adminUid: currentUid,
        adminEmail: currentEmail,
      });
      onToast(
        `Updated verification for ${selectedMember.name} (${formatLabel(verifStatusDraft)}).`,
        'gold'
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to update verification state.';
      setActionError(msg);
      onToast(msg, 'burgundy');
    } finally {
      setSavingSection(null);
    }
  };

  const applyStatusUpdate = async () => {
    if (!selectedMember || !currentUid) return;
    if (selectedMember.uid === currentUid && (statusDraft === 'suspended' || statusDraft === 'banned')) {
      setActionError('You cannot suspend or ban your own staff account.');
      return;
    }
    setSavingSection('status');
    setActionError(null);
    try {
      await updateAdminMemberStatus({
        targetMember: selectedMember,
        accountStatus: statusDraft,
        reason: statusReasonDraft,
        adminUid: currentUid,
        adminEmail: currentEmail,
      });
      setStatusConfirmOpen(false);
      onToast(
        `Account status for ${selectedMember.name} set to ${formatLabel(statusDraft)}.`,
        statusDraft === 'active' ? 'gold' : 'burgundy'
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to update account status.';
      setActionError(msg);
      onToast(msg, 'burgundy');
    } finally {
      setSavingSection(null);
    }
  };

  const handleSaveStatusSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMember) return;
    if (selectedMember.uid === currentUid && (statusDraft === 'suspended' || statusDraft === 'banned')) {
      setActionError('You cannot suspend or ban your own staff account.');
      return;
    }
    if (statusDraft === 'suspended' || statusDraft === 'banned') {
      setStatusConfirmOpen(true);
    } else {
      void applyStatusUpdate();
    }
  };

  const handleSaveTier = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMember || !currentUid || !isFullAdmin) return;
    setSavingSection('tier');
    setActionError(null);
    try {
      const validUntilArg =
        tierDraft === 'essential' || clearValidUntil
          ? null
          : validUntilDraft
          ? new Date(`${validUntilDraft}T23:59:59.000Z`)
          : undefined;
      await updateAdminMemberTier({
        targetMember: selectedMember,
        membershipTier: tierDraft,
        validUntil: validUntilArg,
        adminUid: currentUid,
        adminEmail: currentEmail,
      });
      setClearValidUntil(false);
      setExplicitlyClearedValidUntil(false);
      onToast(`Membership tier for ${selectedMember.name} updated to ${tierDraft.toUpperCase()}.`, 'gold');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to update membership tier.';
      setActionError(msg);
      onToast(msg, 'burgundy');
    } finally {
      setSavingSection(null);
    }
  };

  const handleSaveRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMember || !currentUid) return;
    if (staffRole !== 'superadmin' || selectedMember.uid === currentUid) return;
    setSavingSection('role');
    setActionError(null);
    try {
      await updateAdminMemberRole({
        targetMember: selectedMember,
        role: roleDraft,
        adminUid: currentUid,
        adminEmail: currentEmail,
      });
      onToast(
        `Assigned role "${roleDraft}" to ${selectedMember.name}.`,
        'gold'
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to update staff role.';
      setActionError(msg);
      onToast(msg, 'burgundy');
    } finally {
      setSavingSection(null);
    }
  };

  // Unauthorized / Unauthenticated Defense-in-Depth Guard
  if (!canAccessAdmin || !currentUid) {
    return (
      <div
        data-testid="admin-access-denied"
        className="max-w-xl mx-auto py-12 px-6 bg-[#FBF9F5] border border-[#F0E2E4] rounded-2xl text-center space-y-4"
      >
        <div className="w-14 h-14 mx-auto rounded-full bg-white border border-[#F0E2E4] flex items-center justify-center text-[#8C1C30]">
          <Lock className="w-6 h-6" />
        </div>
        <h1 className="font-editorial text-2xl text-[#1E1B18]">{t('admin.accessDeniedTitle')}</h1>
        <p className="text-sm text-[#6B4C51] leading-relaxed">{t('admin.accessDeniedBody')}</p>
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] px-5 rounded-xl bg-[#8C1C30] text-[#FFFDFD] text-sm font-medium inline-flex items-center gap-2 hover:bg-[#6E1424] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t('common.back')}</span>
        </button>
      </div>
    );
  }

  const isSelfSelected = selectedMember?.uid === currentUid;
  const canEditMemberRole = staffRole === 'superadmin' && !isSelfSelected;
  const activeMasterDataCount = masterDataItems.filter((i) => !i.isDeleted).length;

  const tabs: Array<{
    id: AdminTab;
    label: string;
    icon: React.ReactNode;
    badge?: number;
  }> = [
    {
      id: 'members',
      label: t('admin.tab.members'),
      icon: <Users className="w-4 h-4" />,
      badge: members.length,
    },
    {
      id: 'analytics',
      label: t('admin.tab.analytics'),
      icon: <BarChart3 className="w-4 h-4" />,
    },
    {
      id: 'photos',
      label: t('admin.tab.photos'),
      icon: <Camera className="w-4 h-4" />,
      badge: kpis.pendingPhotos > 0 ? kpis.pendingPhotos : undefined,
    },
    {
      id: 'master_data',
      label: t('admin.tab.master_data'),
      icon: <Database className="w-4 h-4" />,
      badge: activeMasterDataCount > 0 ? activeMasterDataCount : undefined,
    },
    {
      id: 'concierge',
      label: t('admin.tab.concierge'),
      icon: <HeartHandshake className="w-4 h-4" />,
      badge: conciergeIntros.length > 0 ? conciergeIntros.length : undefined,
    },
    {
      id: 'audit_logs',
      label: t('admin.tab.audit_logs'),
      icon: <ClipboardList className="w-4 h-4" />,
      badge: auditLogs.length > 0 ? auditLogs.length : undefined,
    },
  ];

  return (
    <div data-testid="admin-panel-screen" className="space-y-6">
      {/* Editorial Operations Header */}
      <section className="rounded-2xl bg-[#FBF9F5] border border-[#E8DED4] p-5 sm:p-7 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={onBack}
                className="min-h-[36px] px-3 rounded-lg border border-[#E8DED4] bg-white text-xs font-medium text-[#1E1B18] hover:border-[#C5A059] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>{t('common.back')}</span>
              </button>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#1E1B18] text-[#E5C55C] text-[11px] font-medium tracking-wide uppercase">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>{staffRole}</span>
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs text-[#1F7A52] font-medium">
                <span className="w-2 h-2 rounded-full bg-[#1F7A52]" />
                <span>Firestore Live Sync</span>
              </span>
            </div>
            <h1 className="font-editorial text-2xl sm:text-3xl text-[#8C1C30]">
              {t('admin.title')}
            </h1>
            <p className="text-sm text-[#6B4C51]">{t('admin.subtitle')}</p>
          </div>

          <button
            type="button"
            onClick={() => void handleManualRefresh()}
            disabled={refreshing}
            className="self-start sm:self-auto min-h-[44px] px-4 rounded-xl border border-[#C5A059]/60 bg-white text-sm font-medium text-[#1E1B18] hover:bg-[#FAF4F4] inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`w-4 h-4 text-[#8C1C30] ${refreshing ? 'animate-spin' : ''}`} />
            <span>{refreshing ? 'Refreshing...' : t('admin.refresh')}</span>
          </button>
        </div>

        {/* 6-Tab Navigation Strip */}
        <nav
          aria-label="Admin console sections"
          className="flex items-center gap-2 overflow-x-auto pb-1 pt-1 border-t border-[#E8DED4]"
        >
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                data-testid={`admin-tab-${tab.id}`}
                aria-current={active ? 'page' : undefined}
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-[40px] px-3.5 rounded-xl text-xs sm:text-sm font-medium inline-flex items-center gap-2 whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#8C1C30] text-white border-[#8C1C30] shadow-xs'
                    : 'bg-white text-[#1E1B18] border-[#E8DED4] hover:border-[#C5A059]'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
                {tab.badge !== undefined && (
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-semibold tabular-nums ${
                      active ? 'bg-white/20 text-white' : 'bg-[#FBF9F5] text-[#6B4C51]'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </section>

      {activeTab === 'analytics' && (
        <AdminAnalyticsTab
          members={members}
          analytics={analytics}
          loading={analyticsLoading}
          error={analyticsError}
          onRefresh={() => void refreshAnalytics()}
        />
      )}

      {activeTab === 'photos' && (
        <AdminPhotoModerationTab
          members={members}
          currentUid={currentUid}
          currentEmail={currentEmail}
          onToast={onToast}
        />
      )}

      {activeTab === 'master_data' && (
        <AdminMasterDataTab
          items={masterDataItems}
          isFullAdmin={isFullAdmin}
          currentUid={currentUid}
          currentEmail={currentEmail}
          onToast={onToast}
        />
      )}

      {activeTab === 'concierge' && (
        <AdminConciergeTab
          members={members}
          introductions={conciergeIntros}
          isFullAdmin={isFullAdmin}
          currentUid={currentUid}
          currentEmail={currentEmail}
          onToast={onToast}
        />
      )}

      {activeTab === 'audit_logs' && (
        <AdminAuditLogsTab logs={auditLogs} members={members} />
      )}

      {activeTab === 'members' && (
        <>
          {/* KPI Summary Cards */}
          <section aria-label="Member operations summary" className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
            <div className="bg-white border border-[#E8DED4] rounded-2xl p-4 space-y-1">
              <div className="flex items-center justify-between text-xs text-[#6B4C51]">
                <span>{t('admin.kpiTotal')}</span>
                <Users className="w-4 h-4 text-[#8C1C30]" />
              </div>
              <p className="font-editorial text-2xl text-[#1E1B18] tabular-nums">{kpis.total}</p>
              <p className="text-[11px] text-[#6B4C51]">Registered /users</p>
            </div>

            <div className="bg-white border border-[#E8DED4] rounded-2xl p-4 space-y-1">
              <div className="flex items-center justify-between text-xs text-[#6B4C51]">
                <span>{t('admin.kpiPending')}</span>
                <Sparkles className="w-4 h-4 text-[#C5A059]" />
              </div>
              <p className="font-editorial text-2xl text-[#8C6B14] tabular-nums">
                {kpis.pendingVerification}
              </p>
              <p className="text-[11px] text-[#6B4C51]">Awaiting trust review</p>
            </div>

            <div className="bg-white border border-[#E8DED4] rounded-2xl p-4 space-y-1">
              <div className="flex items-center justify-between text-xs text-[#6B4C51]">
                <span>{t('admin.kpiVerified')}</span>
                <UserCheck className="w-4 h-4 text-[#1F7A52]" />
              </div>
              <p className="font-editorial text-2xl text-[#1F7A52] tabular-nums">{kpis.verified}</p>
              <p className="text-[11px] text-[#6B4C51]">Identity vetted</p>
            </div>

            <div className="bg-white border border-[#E8DED4] rounded-2xl p-4 space-y-1">
              <div className="flex items-center justify-between text-xs text-[#6B4C51]">
                <span>{t('admin.kpiRestricted')}</span>
                <ShieldAlert className="w-4 h-4 text-[#B8001F]" />
              </div>
              <p className="font-editorial text-2xl text-[#B8001F] tabular-nums">{kpis.restricted}</p>
              <p className="text-[11px] text-[#6B4C51]">Suspended or banned</p>
            </div>

            <div className="col-span-2 lg:col-span-1 bg-[#1E1B18] text-[#FBF9F5] border border-[#C5A059]/60 rounded-2xl p-4 space-y-1.5">
              <div className="flex items-center justify-between text-xs text-[#E5C55C]">
                <span>{t('admin.kpiTiers')}</span>
                <Crown className="w-4 h-4 text-[#E5C55C]" />
              </div>
              <div className="flex items-baseline justify-between gap-2 text-xs tabular-nums pt-0.5">
                <span>
                  <strong className="font-editorial text-lg text-white">{kpis.essential}</strong> Ess
                </span>
                <span>
                  <strong className="font-editorial text-lg text-white">{kpis.premium}</strong> Prem
                </span>
                <span>
                  <strong className="font-editorial text-lg text-[#E5C55C]">{kpis.elite}</strong> Elite
                </span>
              </div>
              <p className="text-[11px] text-[#FBF9F5]/70">Live tier distribution</p>
            </div>
          </section>

          {/* Search & Filter Toolbar */}
          <section className="bg-white border border-[#E8DED4] rounded-2xl p-4 sm:p-5 space-y-3.5">
            <div className="flex flex-col lg:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#6B4C51] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  data-testid="admin-search-input"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t('admin.searchPlaceholder')}
                  aria-label={t('admin.searchPlaceholder')}
                  className="w-full min-h-[44px] pl-10 pr-4 rounded-xl border border-[#E8DED4] bg-[#FBF9F5] text-sm text-[#1E1B18] placeholder:text-[#6B4C51]/70 focus:outline-none focus:border-[#8C1C30]"
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <select
                  aria-label="Filter by account status"
                  value={accountStatusFilter}
                  onChange={(e) => setAccountStatusFilter(e.target.value as 'all' | AccountStatus)}
                  className="min-h-[44px] px-3 rounded-xl border border-[#E8DED4] bg-[#FBF9F5] text-xs sm:text-sm text-[#1E1B18]"
                >
                  <option value="all">Status: All</option>
                  <option value="active">Active</option>
                  <option value="pending_verification">Pending Verification</option>
                  <option value="suspended">Suspended</option>
                  <option value="banned">Banned</option>
                </select>

                <select
                  aria-label="Filter by verification status"
                  value={verificationFilter}
                  onChange={(e) => setVerificationFilter(e.target.value as 'all' | VerificationStatus)}
                  className="min-h-[44px] px-3 rounded-xl border border-[#E8DED4] bg-[#FBF9F5] text-xs sm:text-sm text-[#1E1B18]"
                >
                  <option value="all">Verification: All</option>
                  <option value="pending">Pending</option>
                  <option value="verified">Verified</option>
                  <option value="unverified">Unverified</option>
                  <option value="rejected">Rejected</option>
                </select>

                <select
                  aria-label="Filter by membership tier"
                  value={tierFilter}
                  onChange={(e) => setTierFilter(e.target.value as 'all' | MembershipTierId)}
                  className="min-h-[44px] px-3 rounded-xl border border-[#E8DED4] bg-[#FBF9F5] text-xs sm:text-sm text-[#1E1B18]"
                >
                  <option value="all">Tier: All</option>
                  <option value="essential">Essential</option>
                  <option value="premium">Premium</option>
                  <option value="elite">Elite</option>
                </select>

                <select
                  aria-label="Filter by role"
                  value={roleFilter}
                  onChange={(e) => setRoleFilter(e.target.value as 'all' | UserRole)}
                  className="min-h-[44px] px-3 rounded-xl border border-[#E8DED4] bg-[#FBF9F5] text-xs sm:text-sm text-[#1E1B18]"
                >
                  <option value="all">Role: All</option>
                  <option value="member">Member</option>
                  <option value="moderator">Moderator</option>
                  <option value="concierge">Concierge</option>
                  <option value="admin">Admin</option>
                  <option value="superadmin">Superadmin</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#6B4C51]">
              <span className="inline-flex items-center gap-1.5">
                <Filter className="w-3.5 h-3.5 text-[#C5A059]" />
                <span>
                  Showing <strong className="text-[#1E1B18] tabular-nums">{filteredMembers.length}</strong> of{' '}
                  <strong className="text-[#1E1B18] tabular-nums">{members.length}</strong> members
                </span>
              </span>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="font-medium text-[#8C1C30] hover:underline cursor-pointer"
                >
                  Reset all filters
                </button>
              )}
            </div>
          </section>

          {loadError && (
            <div
              role="alert"
              className="p-4 rounded-2xl bg-[#FDECEC] border border-[#F5B8C2] text-sm text-[#8C1C30] flex items-start gap-3"
            >
              <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Firestore Query Notice</p>
                <p className="text-xs mt-0.5 leading-relaxed">{loadError}</p>
              </div>
            </div>
          )}

          {/* Member Directory */}
          {loading ? (
            <div className="bg-white border border-[#E8DED4] rounded-2xl p-8 text-center text-sm text-[#6B4C51]">
              Loading member records from Firestore...
            </div>
          ) : filteredMembers.length === 0 ? (
            <div className="bg-white border border-[#E8DED4] rounded-2xl p-10 text-center space-y-3">
              <p className="font-editorial text-xl text-[#1E1B18]">No matching members found</p>
              <p className="text-sm text-[#6B4C51]">
                {hasActiveFilters
                  ? 'Adjust your search terms or filter dropdowns to see more member dossiers.'
                  : 'No member documents exist in /users yet.'}
              </p>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="min-h-[40px] px-4 rounded-xl bg-[#8C1C30] text-white text-xs font-medium cursor-pointer"
                >
                  Clear Filters
                </button>
              )}
            </div>
          ) : (
            <section className="bg-white border border-[#E8DED4] rounded-2xl overflow-hidden">
              {/* Desktop Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#E8DED4] bg-[#FBF9F5] text-[11px] uppercase tracking-wider text-[#6B4C51]">
                      <th className="py-3.5 px-4 font-semibold">Member</th>
                      <th className="py-3.5 px-3 font-semibold">Location</th>
                      <th className="py-3.5 px-3 font-semibold">Role</th>
                      <th className="py-3.5 px-3 font-semibold">Account</th>
                      <th className="py-3.5 px-3 font-semibold">Verification</th>
                      <th className="py-3.5 px-3 font-semibold">Tier</th>
                      <th className="py-3.5 px-3 font-semibold">Updated</th>
                      <th className="py-3.5 px-4 text-right font-semibold">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F0E2E4] text-sm">
                    {filteredMembers.map((member) => (
                      <tr
                        key={member.uid}
                        data-testid={`admin-member-row-${member.uid}`}
                        className="hover:bg-[#FBF9F5]/80 transition-colors"
                      >
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3 min-w-[200px]">
                            <div className="w-10 h-10 rounded-full overflow-hidden border border-[#C5A059]/60 bg-[#FAF4F4] shrink-0">
                              <EditorialImage
                                src={member.photoUrl}
                                alt={member.name}
                                monogram={member.name.slice(0, 2).toUpperCase()}
                                compact
                              />
                            </div>
                            <div className="min-w-0">
                              <p className="font-medium text-[#1E1B18] truncate">
                                {member.name}
                                {member.uid === currentUid && (
                                  <span className="ml-1.5 text-[10px] font-semibold uppercase tracking-wide text-[#8C1C30]">
                                    (You)
                                  </span>
                                )}
                              </p>
                              <p className="text-xs text-[#6B4C51] truncate">{member.email || member.uid}</p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-3 text-xs text-[#6B4C51]">
                          {member.city ? `${member.city}, ${member.country}` : member.country || '—'}
                        </td>
                        <td className="py-3.5 px-3">
                          <span className="inline-flex px-2 py-0.5 rounded-md bg-[#FBF9F5] border border-[#E8DED4] text-[11px] font-medium text-[#1E1B18] capitalize">
                            {member.role}
                          </span>
                        </td>
                        <td className="py-3.5 px-3">
                          <span
                            className={`inline-flex px-2.5 py-0.5 rounded-full border text-[11px] font-medium capitalize ${accountStatusStyle(
                              member.accountStatus
                            )}`}
                          >
                            {formatLabel(member.accountStatus)}
                          </span>
                        </td>
                        <td className="py-3.5 px-3">
                          <div className="space-y-1">
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-[11px] font-medium capitalize ${verificationStatusStyle(
                                member.verificationStatus
                              )}`}
                            >
                              {member.isVerified && <BadgeCheck className="w-3 h-3" />}
                              <span>{formatLabel(member.verificationStatus)}</span>
                            </span>
                            <p className="text-[11px] text-[#6B4C51]">
                              {member.verifications.length} badge{member.verifications.length === 1 ? '' : 's'}
                            </p>
                          </div>
                        </td>
                        <td className="py-3.5 px-3">
                          <span
                            className={`inline-flex px-2.5 py-0.5 rounded-full border text-[11px] font-semibold capitalize ${tierBadgeStyle(
                              member.membershipTier
                            )}`}
                          >
                            {member.membershipTier}
                          </span>
                        </td>
                        <td className="py-3.5 px-3 text-xs text-[#6B4C51] tabular-nums whitespace-nowrap">
                          {formatDateTime(member.updatedAtMs || member.createdAtMs)}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => openManageMember(member)}
                            data-testid={`admin-manage-${member.uid}`}
                            className="min-h-[36px] px-3.5 rounded-xl bg-[#8C1C30] text-white text-xs font-medium hover:bg-[#6E1424] transition-colors cursor-pointer"
                          >
                            Manage
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile Cards */}
              <div className="md:hidden divide-y divide-[#F0E2E4]">
                {filteredMembers.map((member) => (
                  <div key={member.uid} className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-11 h-11 rounded-full overflow-hidden border border-[#C5A059]/60 bg-[#FAF4F4] shrink-0">
                          <EditorialImage
                            src={member.photoUrl}
                            alt={member.name}
                            monogram={member.name.slice(0, 2).toUpperCase()}
                            compact
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium text-sm text-[#1E1B18] truncate">{member.name}</p>
                          <p className="text-xs text-[#6B4C51] truncate">{member.email || member.uid}</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => openManageMember(member)}
                        className="min-h-[36px] px-3 rounded-xl bg-[#8C1C30] text-white text-xs font-medium shrink-0 cursor-pointer"
                      >
                        Manage
                      </button>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      <span
                        className={`inline-flex px-2 py-0.5 rounded-full border text-[11px] font-medium capitalize ${accountStatusStyle(
                          member.accountStatus
                        )}`}
                      >
                        {formatLabel(member.accountStatus)}
                      </span>
                      <span
                        className={`inline-flex px-2 py-0.5 rounded-full border text-[11px] font-medium capitalize ${verificationStatusStyle(
                          member.verificationStatus
                        )}`}
                      >
                        {formatLabel(member.verificationStatus)}
                      </span>
                      <span
                        className={`inline-flex px-2 py-0.5 rounded-full border text-[11px] font-semibold capitalize ${tierBadgeStyle(
                          member.membershipTier
                        )}`}
                      >
                        {member.membershipTier}
                      </span>
                      <span className="inline-flex px-2 py-0.5 rounded-full border border-[#E8DED4] bg-[#FBF9F5] text-[11px] text-[#1E1B18] capitalize">
                        {member.role}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </>
      )}

      {/* Member Moderation & Tier Management Modal */}
      <Modal
        open={Boolean(selectedMember)}
        onClose={() => {
          setSelectedUid(null);
          setStatusConfirmOpen(false);
        }}
        title={selectedMember ? `Manage · ${selectedMember.name}` : 'Manage Member'}
        subtitle={
          selectedMember
            ? `${selectedMember.email || selectedMember.uid} · UID: ${selectedMember.uid}`
            : undefined
        }
        maxWidthClass="max-w-2xl"
      >
        {selectedMember && (
          <div className="space-y-6">
            {/* Member Summary Strip */}
            <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-[#FBF9F5] border border-[#E8DED4] text-xs">
              <div className="space-y-0.5">
                <p className="font-medium text-[#1E1B18]">
                  {selectedMember.city ? `${selectedMember.city}, ${selectedMember.country}` : selectedMember.country} ·{' '}
                  {selectedMember.age} yrs · {selectedMember.profession || 'Member'}
                </p>
                <p className="text-[#6B4C51]">
                  Role: <strong className="capitalize text-[#1E1B18]">{selectedMember.role}</strong> · Phone:{' '}
                  {selectedMember.phone || 'Not provided'}
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <span
                  className={`px-2.5 py-0.5 rounded-full border text-[11px] font-medium capitalize ${accountStatusStyle(
                    selectedMember.accountStatus
                  )}`}
                >
                  {formatLabel(selectedMember.accountStatus)}
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-full border text-[11px] font-semibold capitalize ${tierBadgeStyle(
                    selectedMember.membershipTier
                  )}`}
                >
                  {selectedMember.membershipTier}
                </span>
              </div>
            </div>

            {actionError && (
              <div
                role="alert"
                className="p-3 rounded-xl bg-[#FDECEC] border border-[#F5B8C2] text-xs text-[#8C1C30]"
              >
                {actionError}
              </div>
            )}

            {/* 1. Verification Management */}
            <form
              onSubmit={(e) => void handleSaveVerification(e)}
              className="p-4 rounded-2xl border border-[#E8DED4] bg-white space-y-4"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <BadgeCheck className="w-4 h-4 text-[#1F7A52]" />
                  <h3 className="font-editorial text-lg text-[#8C1C30]">Verification Review</h3>
                </div>
                <span className="text-[11px] text-[#6B4C51]">
                  Setting Verified promotes pending accounts to Active
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <FormField id="admin-verif-status" label="Verification Status">
                  <select
                    id="admin-verif-status"
                    value={verifStatusDraft}
                    onChange={(e) => setVerifStatusDraft(e.target.value as VerificationStatus)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-[#E8DED4] bg-[#FBF9F5] text-sm text-[#1E1B18]"
                  >
                    <option value="pending">Pending</option>
                    <option value="verified">Verified</option>
                    <option value="rejected">Rejected</option>
                    <option value="unverified">Unverified</option>
                  </select>
                </FormField>

                <FormField id="admin-custom-badge" label="Add Custom Verification Badge">
                  <div className="flex gap-2">
                    <input
                      id="admin-custom-badge"
                      type="text"
                      value={customBadgeInput}
                      onChange={(e) => setCustomBadgeInput(e.target.value)}
                      placeholder="e.g., Passport Verified"
                      className="flex-1 min-h-[44px] px-3 rounded-xl border border-[#E8DED4] bg-[#FBF9F5] text-sm text-[#1E1B18]"
                    />
                    <button
                      type="button"
                      onClick={addCustomBadge}
                      className="min-h-[44px] px-3 rounded-xl border border-[#E8DED4] bg-white text-xs font-medium text-[#1E1B18] hover:border-[#C5A059] cursor-pointer"
                    >
                      Add
                    </button>
                  </div>
                </FormField>
              </div>

              <div className="space-y-2">
                <span className="block text-xs font-medium text-[#1E1B18]">
                  Trust Badges ({verifBadgesDraft.length}/10)
                </span>
                <div className="flex flex-wrap gap-2">
                  {Array.from(new Set([...PRESET_VERIFICATION_BADGES, ...verifBadgesDraft])).map(
                    (badge) => {
                      const active = verifBadgesDraft.includes(badge);
                      return (
                        <button
                          key={badge}
                          type="button"
                          onClick={() => toggleBadge(badge)}
                          aria-pressed={active}
                          className={`min-h-[34px] px-3 rounded-full text-xs font-medium border inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#1F7A52] text-white border-[#1F7A52]'
                              : 'bg-[#FBF9F5] text-[#6B4C51] border-[#E8DED4] hover:border-[#C5A059]'
                          }`}
                        >
                          <span>{badge}</span>
                          {active && <X className="w-3 h-3" />}
                        </button>
                      );
                    }
                  )}
                </div>
              </div>

              <FormField
                id="admin-verif-note"
                label="Verification / Rejection Note"
                hint="Stored privately on /users (never exposed in /publicProfiles)."
              >
                <textarea
                  id="admin-verif-note"
                  rows={2}
                  maxLength={500}
                  value={verifNoteDraft}
                  onChange={(e) => setVerifNoteDraft(e.target.value)}
                  placeholder="Optional internal note or rejection reason..."
                  className="w-full p-3 rounded-xl border border-[#E8DED4] bg-[#FBF9F5] text-sm text-[#1E1B18]"
                />
              </FormField>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={savingSection !== null}
                  className="min-h-[42px] px-5 rounded-xl bg-[#8C1C30] text-white text-xs sm:text-sm font-semibold hover:bg-[#6E1424] disabled:opacity-60 cursor-pointer"
                >
                  {savingSection === 'verification' ? 'Saving Verification...' : 'Save Verification'}
                </button>
              </div>
            </form>

            {/* 2. Profile / Account Status Management */}
            <form
              onSubmit={handleSaveStatusSubmit}
              className="p-4 rounded-2xl border border-[#E8DED4] bg-white space-y-4"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-[#8C1C30]" />
                  <h3 className="font-editorial text-lg text-[#8C1C30]">Profile & Account Status</h3>
                </div>
                <span className="text-[11px] text-[#6B4C51]">
                  Suspended/banned members are hidden from discovery
                </span>
              </div>

              {isSelfSelected && (
                <div className="p-3 rounded-xl bg-[#FDF6E7] border border-[#E5C55C]/60 text-xs text-[#8C6B14]">
                  Self-protection active: you cannot suspend or ban your own staff account.
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <FormField id="admin-account-status" label="Account Status">
                  <select
                    id="admin-account-status"
                    value={statusDraft}
                    onChange={(e) =>
                      setStatusDraft(e.target.value as 'active' | 'suspended' | 'banned')
                    }
                    className="w-full min-h-[44px] px-3 rounded-xl border border-[#E8DED4] bg-[#FBF9F5] text-sm text-[#1E1B18]"
                  >
                    <option value="active">Active</option>
                    <option value="suspended" disabled={isSelfSelected}>
                      Suspended
                    </option>
                    <option value="banned" disabled={isSelfSelected}>
                      Banned
                    </option>
                  </select>
                </FormField>

                <FormField id="admin-status-reason" label="Audit Reason (Optional)">
                  <input
                    id="admin-status-reason"
                    type="text"
                    maxLength={500}
                    value={statusReasonDraft}
                    onChange={(e) => setStatusReasonDraft(e.target.value)}
                    placeholder="Reason recorded in /adminAuditLogs"
                    className="w-full min-h-[44px] px-3 rounded-xl border border-[#E8DED4] bg-[#FBF9F5] text-sm text-[#1E1B18]"
                  />
                </FormField>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={
                    savingSection !== null ||
                    (isSelfSelected && (statusDraft === 'suspended' || statusDraft === 'banned'))
                  }
                  className={`min-h-[42px] px-5 rounded-xl text-white text-xs sm:text-sm font-semibold disabled:opacity-60 cursor-pointer ${
                    statusDraft === 'active'
                      ? 'bg-[#1E1B18] hover:bg-[#332E29]'
                      : 'bg-[#B8001F] hover:bg-[#8F0018]'
                  }`}
                >
                  {savingSection === 'status' ? 'Updating Status...' : 'Update Account Status'}
                </button>
              </div>
            </form>

            {/* 3. Membership Tier Management */}
            <form
              onSubmit={(e) => void handleSaveTier(e)}
              className="p-4 rounded-2xl border border-[#E8DED4] bg-white space-y-4"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Crown className="w-4 h-4 text-[#C5A059]" />
                  <h3 className="font-editorial text-lg text-[#8C1C30]">Membership Tier</h3>
                </div>
                {!isFullAdmin && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#F5F2EE] border border-[#E4DCD5] text-[11px] font-medium text-[#6B4C51]">
                    <Lock className="w-3 h-3" />
                    <span>Read-only for moderator</span>
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <FormField id="admin-tier-select" label="Membership Tier">
                  <select
                    id="admin-tier-select"
                    disabled={!isFullAdmin}
                    value={tierDraft}
                    onChange={(e) => {
                      const nextTier = e.target.value as MembershipTierId;
                      setTierDraft(nextTier);
                      if (nextTier === 'essential') {
                        setValidUntilDraft('');
                        setClearValidUntil(true);
                      } else if (!explicitlyClearedValidUntil) {
                        setClearValidUntil(false);
                        setValidUntilDraft((prev) => prev || toDateInputValue(selectedMember.validUntil));
                      }
                    }}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-[#E8DED4] bg-[#FBF9F5] text-sm text-[#1E1B18] disabled:opacity-60"
                  >
                    <option value="essential">Essential</option>
                    <option value="premium">Premium</option>
                    <option value="elite">Elite</option>
                  </select>
                </FormField>

                <FormField
                  id="admin-valid-until"
                  label="Valid Until (Optional)"
                  hint={
                    selectedMember.validUntil
                      ? `Current expiry: ${toDateInputValue(selectedMember.validUntil)}`
                      : 'No expiration set'
                  }
                >
                  <div className="flex gap-2">
                    <input
                      id="admin-valid-until"
                      type="date"
                      disabled={!isFullAdmin || tierDraft === 'essential'}
                      value={validUntilDraft}
                      onChange={(e) => {
                        setValidUntilDraft(e.target.value);
                        setClearValidUntil(false);
                        setExplicitlyClearedValidUntil(false);
                      }}
                      className="flex-1 min-h-[44px] px-3 rounded-xl border border-[#E8DED4] bg-[#FBF9F5] text-sm text-[#1E1B18] disabled:opacity-60"
                    />
                    {isFullAdmin && tierDraft !== 'essential' && (validUntilDraft || selectedMember.validUntil) && (
                      <button
                        type="button"
                        onClick={() => {
                          setValidUntilDraft('');
                          setClearValidUntil(true);
                          setExplicitlyClearedValidUntil(true);
                        }}
                        className="min-h-[44px] px-3 rounded-xl border border-[#E8DED4] bg-white text-xs font-medium text-[#6B4C51] hover:text-[#1E1B18] cursor-pointer"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                </FormField>
              </div>

              {isFullAdmin && (
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={savingSection !== null}
                    className="min-h-[42px] px-5 rounded-xl bg-[#1E1B18] text-[#E5C55C] border border-[#C5A059] text-xs sm:text-sm font-semibold hover:bg-[#332E29] disabled:opacity-60 cursor-pointer"
                  >
                    {savingSection === 'tier' ? 'Updating Membership...' : 'Save Membership Tier'}
                  </button>
                </div>
              )}
            </form>

            {/* 4. Superadmin Staff Role Assignment */}
            <form
              onSubmit={(e) => void handleSaveRole(e)}
              data-testid="admin-role-section"
              className="p-4 rounded-2xl border border-[#E8DED4] bg-white space-y-4"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <UserCog className="w-4 h-4 text-[#8C1C30]" />
                  <h3 className="font-editorial text-lg text-[#8C1C30]">
                    {t('admin.role.sectionTitle')}
                  </h3>
                </div>
                {staffRole !== 'superadmin' && (
                  <span
                    data-testid="admin-role-superadmin-badge"
                    className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#F5F2EE] border border-[#E4DCD5] text-[11px] font-medium text-[#6B4C51]"
                  >
                    <Lock className="w-3 h-3" />
                    <span>{t('admin.role.superadminOnly')}</span>
                  </span>
                )}
              </div>

              {staffRole === 'superadmin' && isSelfSelected && (
                <div
                  data-testid="admin-role-self-notice"
                  className="p-3 rounded-xl bg-[#FDF6E7] border border-[#E5C55C]/60 text-xs text-[#8C6B14]"
                >
                  {t('admin.role.selfNotice')}
                </div>
              )}

              {staffRole !== 'superadmin' && (
                <div className="p-3 rounded-xl bg-[#FBF9F5] border border-[#E8DED4] text-xs text-[#6B4C51]">
                  Role elevation and staff permission changes are restricted strictly to <strong>superadmin</strong> accounts.
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 items-end">
                <FormField id="admin-role-select" label="Platform Role">
                  <select
                    id="admin-role-select"
                    data-testid="admin-role-select"
                    disabled={!canEditMemberRole}
                    value={roleDraft}
                    onChange={(e) => setRoleDraft(e.target.value as UserRole)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-[#E8DED4] bg-[#FBF9F5] text-sm text-[#1E1B18] capitalize disabled:opacity-60"
                  >
                    {ASSIGNABLE_ROLES.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </FormField>

                {canEditMemberRole && (
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      data-testid="admin-role-submit"
                      disabled={savingSection !== null || roleDraft === selectedMember.role}
                      className="min-h-[44px] px-5 rounded-xl bg-[#8C1C30] text-white text-xs sm:text-sm font-semibold hover:bg-[#6E1424] disabled:opacity-60 cursor-pointer"
                    >
                      {savingSection === 'role' ? 'Updating Role...' : t('admin.role.save')}
                    </button>
                  </div>
                )}
              </div>
            </form>
          </div>
        )}
      </Modal>

      {/* Confirmation Dialog for Suspension / Ban */}
      <ConfirmationDialog
        open={statusConfirmOpen && Boolean(selectedMember)}
        title={
          statusDraft === 'banned'
            ? `Ban ${selectedMember?.name ?? 'member'}?`
            : `Suspend ${selectedMember?.name ?? 'member'}?`
        }
        description={
          statusDraft === 'banned'
            ? 'Banning this account immediately hides their public discovery profile and records a moderation audit entry.'
            : 'Suspending this account hides their public discovery profile until an admin or moderator restores active status.'
        }
        confirmLabel={statusDraft === 'banned' ? 'Confirm Ban' : 'Confirm Suspension'}
        tone="burgundy"
        onConfirm={() => void applyStatusUpdate()}
        onCancel={() => setStatusConfirmOpen(false)}
      />
    </div>
  );
};
