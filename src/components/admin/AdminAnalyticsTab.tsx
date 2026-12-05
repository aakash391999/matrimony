import React, { useMemo } from 'react';
import {
  BarChart3,
  Camera,
  Crown,
  HeartHandshake,
  MessageSquare,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  UserCheck,
  Users,
} from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import { computeAnalyticsFromSnapshots } from '../../services/adminService';
import type { AdminAnalyticsSnapshot, AdminMemberRecord } from '../../types/vowelle';

interface AdminAnalyticsTabProps {
  members: AdminMemberRecord[];
  analytics: AdminAnalyticsSnapshot | null;
  loading: boolean;
  error: string | null;
  onRefresh: () => void;
}

export const AdminAnalyticsTab: React.FC<AdminAnalyticsTabProps> = ({
  members,
  analytics,
  loading,
  error,
  onRefresh,
}) => {
  const { t } = useLanguage();

  const snapshot = useMemo<AdminAnalyticsSnapshot>(() => {
    if (analytics) return analytics;
    return computeAnalyticsFromSnapshots({
      members,
      interests: [],
      conversations: [],
    });
  }, [analytics, members]);

  const totalTierMembers = Math.max(
    1,
    snapshot.tierDistribution.essential +
      snapshot.tierDistribution.premium +
      snapshot.tierDistribution.elite
  );

  const tierRows: Array<{
    id: 'essential' | 'premium' | 'elite';
    label: string;
    count: number;
    barClass: string;
    badgeClass: string;
  }> = [
    {
      id: 'essential',
      label: 'Essential',
      count: snapshot.tierDistribution.essential,
      barClass: 'bg-[#6B4C51]',
      badgeClass: 'bg-[#FBF9F5] text-[#1E1B18] border-[#E5DCD3]',
    },
    {
      id: 'premium',
      label: 'Premium',
      count: snapshot.tierDistribution.premium,
      barClass: 'bg-[#8C1C30]',
      badgeClass: 'bg-[#8C1C30] text-[#FFFDFD] border-[#8C1C30]',
    },
    {
      id: 'elite',
      label: 'Elite',
      count: snapshot.tierDistribution.elite,
      barClass: 'bg-[#C5A059]',
      badgeClass: 'bg-[#1E1B18] text-[#E5C55C] border-[#C5A059]',
    },
  ];

  return (
    <div data-testid="admin-analytics-tab" className="space-y-6">
      <div className="bg-white border border-[#E8DED4] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-[#8C1C30]" />
            <h2 className="font-editorial text-xl text-[#8C1C30]">
              {t('admin.analytics.title')}
            </h2>
          </div>
          <p className="text-xs text-[#6B4C51]">{t('admin.analytics.subtitle')}</p>
        </div>

        <button
          type="button"
          data-testid="admin-analytics-refresh"
          onClick={onRefresh}
          disabled={loading}
          className="self-start sm:self-auto min-h-[42px] px-4 rounded-xl border border-[#C5A059]/60 bg-[#FBF9F5] text-xs sm:text-sm font-medium text-[#1E1B18] hover:bg-[#FAF4F4] inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
        >
          <RefreshCw className={`w-4 h-4 text-[#8C1C30] ${loading ? 'animate-spin' : ''}`} />
          <span>{loading ? 'Loading metrics...' : t('admin.analytics.refresh')}</span>
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="p-4 rounded-2xl bg-[#FDECEC] border border-[#F5B8C2] text-xs text-[#8C1C30]"
        >
          {error}
        </div>
      )}

      {/* Member & Trust Metrics */}
      <section aria-label="Member and moderation metrics" className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
        <div
          data-testid="admin-metric-total-members"
          className="bg-white border border-[#E8DED4] rounded-2xl p-4 space-y-1"
        >
          <div className="flex items-center justify-between text-xs text-[#6B4C51]">
            <span>Total Members</span>
            <Users className="w-4 h-4 text-[#8C1C30]" />
          </div>
          <p className="font-editorial text-2xl text-[#1E1B18] tabular-nums">
            {snapshot.totalMembers}
          </p>
          <p className="text-[11px] text-[#6B4C51]">
            {snapshot.activeMembers} active accounts
          </p>
        </div>

        <div
          data-testid="admin-metric-verified-members"
          className="bg-white border border-[#E8DED4] rounded-2xl p-4 space-y-1"
        >
          <div className="flex items-center justify-between text-xs text-[#6B4C51]">
            <span>Verified</span>
            <UserCheck className="w-4 h-4 text-[#1F7A52]" />
          </div>
          <p className="font-editorial text-2xl text-[#1F7A52] tabular-nums">
            {snapshot.verifiedMembers}
          </p>
          <p className="text-[11px] text-[#6B4C51]">
            {snapshot.pendingVerification} pending review
          </p>
        </div>

        <div
          data-testid="admin-metric-restricted-members"
          className="bg-white border border-[#E8DED4] rounded-2xl p-4 space-y-1"
        >
          <div className="flex items-center justify-between text-xs text-[#6B4C51]">
            <span>Suspended / Banned</span>
            <ShieldAlert className="w-4 h-4 text-[#B8001F]" />
          </div>
          <p className="font-editorial text-2xl text-[#B8001F] tabular-nums">
            {snapshot.suspendedOrBanned}
          </p>
          <p className="text-[11px] text-[#6B4C51]">Hidden from discovery</p>
        </div>

        <div
          data-testid="admin-metric-photo-queue"
          className="bg-white border border-[#E8DED4] rounded-2xl p-4 space-y-1"
        >
          <div className="flex items-center justify-between text-xs text-[#6B4C51]">
            <span>Photo Queue</span>
            <Camera className="w-4 h-4 text-[#C5A059]" />
          </div>
          <p className="font-editorial text-2xl text-[#8C6B14] tabular-nums">
            {snapshot.pendingPhotoModeration}
          </p>
          <p className="text-[11px] text-[#6B4C51]">
            {snapshot.rejectedPhotos} rejected portraits
          </p>
        </div>

        <div
          data-testid="admin-metric-mutual-rate"
          className="col-span-2 lg:col-span-1 bg-[#1E1B18] text-[#FBF9F5] border border-[#C5A059]/60 rounded-2xl p-4 space-y-1"
        >
          <div className="flex items-center justify-between text-xs text-[#E5C55C]">
            <span>Mutual Match Rate</span>
            <Sparkles className="w-4 h-4 text-[#E5C55C]" />
          </div>
          <p className="font-editorial text-2xl text-white tabular-nums">
            {snapshot.mutualMatchRatePct}%
          </p>
          <p className="text-[11px] text-[#FBF9F5]/75">
            {snapshot.mutualInterests} of {snapshot.totalInterests} interests
          </p>
        </div>
      </section>

      {/* Engagement + Tier Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Matchmaking & Correspondence Funnel */}
        <section className="bg-white border border-[#E8DED4] rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-2">
            <HeartHandshake className="w-4 h-4 text-[#8C1C30]" />
            <h3 className="font-editorial text-lg text-[#1E1B18]">
              Matchmaking & Correspondence
            </h3>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="p-3.5 rounded-xl bg-[#FBF9F5] border border-[#E8DED4]">
              <p className="text-xs text-[#6B4C51]">Total Interests</p>
              <p className="font-editorial text-2xl text-[#1E1B18] tabular-nums mt-0.5">
                {snapshot.totalInterests}
              </p>
              <p className="text-[11px] text-[#6B4C51] mt-0.5">Excludes withdrawn</p>
            </div>
            <div className="p-3.5 rounded-xl bg-[#FBF9F5] border border-[#E8DED4]">
              <p className="text-xs text-[#6B4C51]">Mutual Matches</p>
              <p className="font-editorial text-2xl text-[#1F7A52] tabular-nums mt-0.5">
                {snapshot.mutualInterests}
              </p>
              <p className="text-[11px] text-[#6B4C51] mt-0.5">
                {snapshot.mutualMatchRatePct}% mutual conversion
              </p>
            </div>
            <div className="p-3.5 rounded-xl bg-[#FBF9F5] border border-[#E8DED4]">
              <p className="text-xs text-[#6B4C51]">Concierge Introductions</p>
              <p className="font-editorial text-2xl text-[#8C1C30] tabular-nums mt-0.5">
                {snapshot.conciergeIntroductions}
              </p>
              <p className="text-[11px] text-[#6B4C51] mt-0.5">Staff-facilitated pairs</p>
            </div>
            <div className="p-3.5 rounded-xl bg-[#FBF9F5] border border-[#E8DED4]">
              <div className="flex items-center justify-between">
                <p className="text-xs text-[#6B4C51]">Conversations</p>
                <MessageSquare className="w-3.5 h-3.5 text-[#C5A059]" />
              </div>
              <p className="font-editorial text-2xl text-[#1E1B18] tabular-nums mt-0.5">
                {snapshot.totalConversations}
              </p>
              <p className="text-[11px] text-[#1F7A52] mt-0.5">
                {snapshot.activeConversations24h} active in last 24h
              </p>
            </div>
          </div>
        </section>

        {/* Tier Distribution */}
        <section className="bg-white border border-[#E8DED4] rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Crown className="w-4 h-4 text-[#C5A059]" />
              <h3 className="font-editorial text-lg text-[#1E1B18]">
                Membership Tier Distribution
              </h3>
            </div>
            <span className="text-xs text-[#6B4C51] tabular-nums">
              {snapshot.totalMembers} total
            </span>
          </div>

          <div className="space-y-3.5">
            {tierRows.map((row) => {
              const pct = Math.round((row.count / totalTierMembers) * 100);
              return (
                <div key={row.id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span
                      className={`inline-flex px-2.5 py-0.5 rounded-full border text-[11px] font-semibold ${row.badgeClass}`}
                    >
                      {row.label}
                    </span>
                    <span className="text-[#1E1B18] font-medium tabular-nums">
                      {row.count} ({snapshot.totalMembers > 0 ? pct : 0}%)
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-[#F5F2EE] overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${row.barClass}`}
                      style={{ width: `${snapshot.totalMembers > 0 ? pct : 0}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};
