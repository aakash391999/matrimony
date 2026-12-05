import React, { useState } from 'react';
import { Lock, LayoutGrid, List, Sparkles, Users } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import type {
  DiscoverCategory,
  InterestStatus,
  Profile,
  ProfileViewMode,
  SubView,
  UserProfile,
} from '../../types/vowelle';
import { calculateProfileCompletion, getTierEntitlements } from '../../utils/matchmaking';
import { ProfileCard } from '../cards/ProfileCard';
import { EmptyState, ProfileCompletionCard } from '../ui/Primitives';

interface DiscoverScreenProps {
  user: UserProfile;
  profiles: Profile[];
  interestMap: Record<string, InterestStatus>;
  shortlistIds: string[];
  onOpenProfile: (profileId: string) => void;
  onToggleInterest: (profileId: string) => void;
  onToggleShortlist: (profileId: string) => void;
  onOpenSubView: (view: SubView) => void;
  onOpenCompleteProfile: () => void;
}

const DISCOVER_CATEGORIES: Array<{ id: DiscoverCategory; label: string }> = [
  { id: 'daily', label: 'Daily Recommendations' },
  { id: 'new', label: 'New Profiles' },
  { id: 'featured', label: 'Featured Matches' },
  { id: 'active', label: 'Recently Active' },
];

export const DiscoverScreen: React.FC<DiscoverScreenProps> = ({
  user,
  profiles,
  interestMap,
  shortlistIds,
  onOpenProfile,
  onToggleInterest,
  onToggleShortlist,
  onOpenSubView,
  onOpenCompleteProfile,
}) => {
  const { t } = useLanguage();
  const [category, setCategory] = useState<DiscoverCategory>('daily');
  const [viewMode, setViewMode] = useState<ProfileViewMode>('card');

  const discoverCategories: Array<{ id: DiscoverCategory; label: string }> = [
    { id: 'daily', label: t('discover.catDaily') },
    { id: 'new', label: t('discover.catNew') },
    { id: 'featured', label: t('discover.catFeatured') },
    { id: 'active', label: t('discover.catActive') },
  ];

  const completion = calculateProfileCompletion(user);
  const entitlements = getTierEntitlements(user.membershipTier);

  const filteredProfiles = profiles.filter((p) => {
    if (category === 'new') return p.isNew;
    if (category === 'featured') return p.isFeatured;
    if (category === 'active') return p.recentlyActive;
    return true;
  });

  const dailyLimit =
    category === 'daily' ? entitlements.dailyRecommendationsLimit : null;
  const visibleProfiles =
    dailyLimit !== null ? filteredProfiles.slice(0, dailyLimit) : filteredProfiles;
  const hiddenByTierCount =
    dailyLimit !== null ? Math.max(0, filteredProfiles.length - dailyLimit) : 0;

  const firstName = (user.name || t('common.member')).split(' ')[0];

  return (
    <div className="space-y-6">
      {/* Greeting & Editorial Title */}
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs tracking-[0.16em] uppercase text-[#D4AF37] font-semibold">
            {t('discover.welcome', { name: firstName })}
          </p>
          <h1 className="font-editorial text-3xl sm:text-4xl text-[#B8001F] leading-tight">
            {t('discover.title')}
          </h1>
        </div>

        <div
          role="group"
          aria-label="Profile layout view"
          className="inline-flex items-center self-start sm:self-auto p-1 rounded-xl bg-white border border-[#F0E2E4]"
        >
          <button
            type="button"
            onClick={() => setViewMode('card')}
            aria-pressed={viewMode === 'card'}
            className={`min-h-[40px] px-3.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
              viewMode === 'card'
                ? 'bg-[#B8001F] text-white'
                : 'text-[#6B4C51] hover:text-[#240A0E]'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>{t('discover.cards')}</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('list')}
            aria-pressed={viewMode === 'list'}
            className={`min-h-[40px] px-3.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
              viewMode === 'list'
                ? 'bg-[#B8001F] text-white'
                : 'text-[#6B4C51] hover:text-[#240A0E]'
            }`}
          >
            <List className="w-3.5 h-3.5" />
            <span>{t('discover.list')}</span>
          </button>
        </div>
      </section>

      {/* Post-Registration Progressive Profile Completion Banner */}
      {completion.percentage < 100 && (
        <ProfileCompletionCard
          percentage={completion.percentage}
          missingItems={completion.missingItems}
          onEditClick={onOpenCompleteProfile}
          highlightBanner
        />
      )}

      {/* Editorial Quick Suite Banner */}
      <section className="grid grid-cols-2 gap-2.5 sm:gap-3.5">
        <button
          type="button"
          onClick={() => onOpenSubView({ kind: 'ai-assistant' })}
          className="text-left p-3 sm:p-4 rounded-2xl bg-white border border-[#F0E2E4] hover:border-[#D4AF37] transition-colors flex items-center justify-between gap-2.5 sm:gap-4 cursor-pointer"
        >
          <div className="space-y-0.5 min-w-0">
            <p className="text-xs font-semibold text-[#B8001F] whitespace-nowrap">{t('discover.aiTitle')}</p>
            <p className="text-xs sm:text-sm font-medium text-[#240A0E] truncate">
              {t('discover.aiSubtitle')}
            </p>
          </div>
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#FFFDFD] border border-[#F0E2E4] flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4 text-[#D4AF37]" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => onOpenSubView({ kind: 'family-connect' })}
          className="text-left p-3 sm:p-4 rounded-2xl bg-white border border-[#F0E2E4] hover:border-[#D4AF37] transition-colors flex items-center justify-between gap-2.5 sm:gap-4 cursor-pointer"
        >
          <div className="space-y-0.5 min-w-0">
            <p className="text-xs font-semibold text-[#B8001F] whitespace-nowrap">{t('discover.familyTitle')}</p>
            <p className="text-xs sm:text-sm font-medium text-[#240A0E] truncate">
              {t('discover.familySubtitle')}
            </p>
          </div>
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#FFFDFD] border border-[#F0E2E4] flex items-center justify-center shrink-0">
            <Users className="w-4 h-4 text-[#D4AF37]" />
          </div>
        </button>
      </section>

      {/* Category Switcher */}
      <div
        role="tablist"
        aria-label="Discover profile categories"
        className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1"
      >
        {discoverCategories.map((tab) => {
          const active = category === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setCategory(tab.id)}
              className={`min-h-[44px] px-4 rounded-xl text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                active
                  ? 'bg-[#B8001F] text-white'
                  : 'bg-white text-[#6B4C51] border border-[#F0E2E4] hover:text-[#B8001F]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Feed */}
      {visibleProfiles.length === 0 ? (
        <EmptyState
          icon={<Sparkles className="w-5 h-5" />}
          title={t('discover.emptyTitle')}
          description={t('discover.emptyDesc')}
          actionLabel={t('discover.emptyAction')}
          onAction={() => setCategory('daily')}
        />
      ) : viewMode === 'list' ? (
        <div className="space-y-4">
          {visibleProfiles.map((profile) => (
            <ProfileCard
              key={profile.id}
              profile={profile}
              viewMode="list"
              interestStatus={interestMap[profile.id] ?? 'none'}
              shortlisted={shortlistIds.includes(profile.id)}
              onOpenProfile={onOpenProfile}
              onToggleInterest={onToggleInterest}
              onToggleShortlist={onToggleShortlist}
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {visibleProfiles.map((profile) => (
            <ProfileCard
              key={profile.id}
              profile={profile}
              viewMode="card"
              interestStatus={interestMap[profile.id] ?? 'none'}
              shortlisted={shortlistIds.includes(profile.id)}
              onOpenProfile={onOpenProfile}
              onToggleInterest={onToggleInterest}
              onToggleShortlist={onToggleShortlist}
            />
          ))}
        </div>
      )}

      {hiddenByTierCount > 0 && (
        <div className="p-5 rounded-2xl bg-white border border-[#D4AF37]/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-full bg-[#FAF4F4] flex items-center justify-center shrink-0">
              <Lock className="w-4 h-4 text-[#B8001F]" />
            </div>
            <div>
              <p className="text-sm font-semibold text-[#240A0E]">
                {hiddenByTierCount} more curated dossiers available today
              </p>
              <p className="text-xs text-[#6B4C51] mt-0.5">
                Essential plan includes up to 5 daily recommendations. Upgrade to Premium for unlimited daily dossiers.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onOpenSubView({ kind: 'membership' })}
            className="min-h-[42px] px-4 rounded-xl bg-[#B8001F] text-white text-xs font-semibold hover:bg-[#8F0018] cursor-pointer shrink-0"
          >
            Upgrade to Premium
          </button>
        </div>
      )}
    </div>
  );
};
