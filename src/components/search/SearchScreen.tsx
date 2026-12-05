import React, { useEffect, useMemo, useState } from 'react';
import { ArrowUpDown, Lock, RotateCcw, Search, SlidersHorizontal, Sparkles, X } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import {
  createEmptyMasterDataMap,
  mergeMasterDataWithProfiles,
} from '../../services/masterDataService';
import type {
  InterestStatus,
  MasterDataMap,
  Profile,
  SearchFiltersState,
  UserProfile,
} from '../../types/vowelle';
import {
  calculateSearchCompatibility,
  countActiveFilters,
  DEFAULT_SEARCH_FILTERS,
  filterProfiles,
  formatHeightDisplay,
  getTierEntitlements,
} from '../../utils/matchmaking';
import { ProfileCard } from '../cards/ProfileCard';
import { BottomSheet, EmptyState } from '../ui/Primitives';

type SearchSortOption = 'compatibility' | 'recent' | 'newest';

interface SearchScreenProps {
  user: UserProfile;
  profiles: Profile[];
  masterDataMap?: MasterDataMap;
  blockedIds: string[];
  interestMap: Record<string, InterestStatus>;
  shortlistIds: string[];
  initialFilters?: Partial<SearchFiltersState> | null;
  onOpenProfile: (profileId: string) => void;
  onToggleInterest: (profileId: string) => void;
  onToggleShortlist: (profileId: string) => void;
  onOpenMembership?: () => void;
}

function buildFilterOptions(
  values: string[],
  ...selectedValues: Array<string | undefined>
): string[] {
  const result: string[] = ['All'];
  const seen = new Set<string>(['all']);
  for (const val of [...values, ...selectedValues]) {
    const clean = (val ?? '').trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      result.push(clean);
    }
  }
  return result;
}

export const SearchScreen: React.FC<SearchScreenProps> = ({
  user,
  profiles,
  masterDataMap,
  blockedIds,
  interestMap,
  shortlistIds,
  initialFilters,
  onOpenProfile,
  onToggleInterest,
  onToggleShortlist,
  onOpenMembership,
}) => {
  const { t } = useLanguage();
  const hasAdvancedFilters = getTierEntitlements(user.membershipTier).hasAdvancedSearchFilters;
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState<SearchSortOption>('compatibility');
  const [filters, setFilters] = useState<SearchFiltersState>(() => ({
    ...DEFAULT_SEARCH_FILTERS,
    ...(initialFilters ?? {}),
  }));
  const [draftFilters, setDraftFilters] = useState<SearchFiltersState>(() => ({
    ...DEFAULT_SEARCH_FILTERS,
    ...(initialFilters ?? {}),
  }));
  const [sheetOpen, setSheetOpen] = useState(false);

  const mergedMaster = useMemo(
    () => mergeMasterDataWithProfiles(masterDataMap ?? createEmptyMasterDataMap(), profiles),
    [masterDataMap, profiles]
  );

  const countries = useMemo(
    () => buildFilterOptions(mergedMaster.country, filters.country, draftFilters.country),
    [mergedMaster.country, filters.country, draftFilters.country]
  );
  const cities = useMemo(
    () => buildFilterOptions(mergedMaster.city, filters.city, draftFilters.city),
    [mergedMaster.city, filters.city, draftFilters.city]
  );
  const religions = useMemo(
    () => buildFilterOptions(mergedMaster.religion, filters.religion, draftFilters.religion),
    [mergedMaster.religion, filters.religion, draftFilters.religion]
  );
  const educations = useMemo(
    () => buildFilterOptions(mergedMaster.education, filters.education, draftFilters.education),
    [mergedMaster.education, filters.education, draftFilters.education]
  );
  const professions = useMemo(
    () => buildFilterOptions(mergedMaster.profession, filters.profession, draftFilters.profession),
    [mergedMaster.profession, filters.profession, draftFilters.profession]
  );
  const maritalStatuses = useMemo(
    () =>
      buildFilterOptions(
        mergedMaster.marital_status,
        filters.maritalStatus,
        draftFilters.maritalStatus
      ),
    [mergedMaster.marital_status, filters.maritalStatus, draftFilters.maritalStatus]
  );
  const motherTongues = useMemo(
    () =>
      buildFilterOptions(
        mergedMaster.mother_tongue,
        filters.motherTongue,
        draftFilters.motherTongue
      ),
    [mergedMaster.mother_tongue, filters.motherTongue, draftFilters.motherTongue]
  );
  const lifestyles = useMemo(
    () =>
      buildFilterOptions(
        [...mergedMaster.diet, ...mergedMaster.lifestyle_tag],
        filters.lifestyle,
        draftFilters.lifestyle
      ),
    [mergedMaster.diet, mergedMaster.lifestyle_tag, filters.lifestyle, draftFilters.lifestyle]
  );

  useEffect(() => {
    if (initialFilters) {
      const merged = { ...DEFAULT_SEARCH_FILTERS, ...initialFilters };
      setFilters(merged);
      setDraftFilters(merged);
    }
  }, [initialFilters]);

  const activeCount = useMemo(() => countActiveFilters(filters), [filters]);
  const scoredResults = useMemo(() => {
    const filtered = filterProfiles(profiles, filters, query, blockedIds);
    const enriched = filtered.map((profile) => ({
      profile,
      compatibility: calculateSearchCompatibility(profile, user, filters),
    }));

    if (sortBy === 'compatibility') {
      enriched.sort((a, b) => b.compatibility.percentage - a.compatibility.percentage);
    } else if (sortBy === 'recent') {
      enriched.sort(
        (a, b) =>
          Number(b.profile.recentlyActive) - Number(a.profile.recentlyActive) ||
          b.compatibility.percentage - a.compatibility.percentage
      );
    } else if (sortBy === 'newest') {
      enriched.sort(
        (a, b) =>
          Number(b.profile.isNew) - Number(a.profile.isNew) ||
          b.compatibility.percentage - a.compatibility.percentage
      );
    }

    return enriched;
  }, [profiles, filters, query, blockedIds, user, sortBy]);

  const draftResultCount = useMemo(
    () => filterProfiles(profiles, draftFilters, query, blockedIds).length,
    [profiles, draftFilters, query, blockedIds]
  );

  const openMobileFilters = () => {
    setDraftFilters(filters);
    setSheetOpen(true);
  };

  const applyDraftFilters = () => {
    setFilters(draftFilters);
    setSheetOpen(false);
  };

  const resetAllFilters = () => {
    setFilters(DEFAULT_SEARCH_FILTERS);
    setDraftFilters(DEFAULT_SEARCH_FILTERS);
    setQuery('');
  };

  const renderFilterFields = (
    current: SearchFiltersState,
    onChange: (next: SearchFiltersState) => void,
    prefix: string
  ) => (
    <div className="space-y-5">
      {/* Age Range */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="font-medium text-[#240A0E]">{t('search.ageRange')}</span>
          <span className="text-[#B8001F] font-semibold tabular-nums">
            {current.ageMin} – {current.ageMax} {t('hero.yrs')}
          </span>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor={`${prefix}-age-min`} className="block text-[11px] text-[#6B4C51] mb-1">
              {t('search.minAge')}
            </label>
            <input
              id={`${prefix}-age-min`}
              type="number"
              min={18}
              max={current.ageMax}
              value={current.ageMin}
              onChange={(e) =>
                onChange({ ...current, ageMin: Math.max(18, Number(e.target.value) || 21) })
              }
              className="w-full min-h-[44px] px-3 rounded-lg border border-[#F0E2E4] bg-white text-sm tabular-nums"
            />
          </div>
          <div>
            <label htmlFor={`${prefix}-age-max`} className="block text-[11px] text-[#6B4C51] mb-1">
              {t('search.maxAge')}
            </label>
            <input
              id={`${prefix}-age-max`}
              type="number"
              min={current.ageMin}
              max={75}
              value={current.ageMax}
              onChange={(e) =>
                onChange({
                  ...current,
                  ageMax: Math.max(current.ageMin, Number(e.target.value) || 45),
                })
              }
              className="w-full min-h-[44px] px-3 rounded-lg border border-[#F0E2E4] bg-white text-sm tabular-nums"
            />
          </div>
        </div>
      </div>

      {/* Premium 11-Point Advanced Filters */}
      {!hasAdvancedFilters && (
        <div className="p-3.5 rounded-xl bg-[#FAF4F4] border border-[#D4AF37]/40 space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#B8001F]">
            <Lock className="w-3.5 h-3.5 shrink-0" />
            <span>Premium 11-Point Filters</span>
          </div>
          <p className="text-[11px] text-[#6B4C51] leading-relaxed">
            Essential plan includes Standard search (Query, Age). Upgrade to Premium to unlock Height, Heritage, Mother Tongue, Education, and Lifestyle filters.
          </p>
          {onOpenMembership && (
            <button
              type="button"
              onClick={onOpenMembership}
              className="w-full min-h-[36px] rounded-lg bg-[#B8001F] text-white text-xs font-semibold hover:bg-[#8F0018] cursor-pointer"
            >
              Unlock All 11 Criteria
            </button>
          )}
        </div>
      )}

      <div className={!hasAdvancedFilters ? 'opacity-50 pointer-events-none select-none space-y-5' : 'space-y-5'}>
      {/* Height Range */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="font-medium text-[#240A0E]">{t('search.heightRange')}</span>
          <span className="text-[#B8001F] font-semibold tabular-nums">
            {formatHeightDisplay(current.heightMinCm).split(' ')[0]} –{' '}
            {formatHeightDisplay(current.heightMaxCm).split(' ')[0]}
          </span>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor={`${prefix}-h-min`} className="block text-[11px] text-[#6B4C51] mb-1">
              {t('search.minCm')}
            </label>
            <input
              id={`${prefix}-h-min`}
              type="number"
              min={140}
              max={current.heightMaxCm}
              value={current.heightMinCm}
              onChange={(e) =>
                onChange({
                  ...current,
                  heightMinCm: Math.max(140, Number(e.target.value) || 152),
                })
              }
              className="w-full min-h-[44px] px-3 rounded-lg border border-[#F0E2E4] bg-white text-sm tabular-nums"
            />
          </div>
          <div>
            <label htmlFor={`${prefix}-h-max`} className="block text-[11px] text-[#6B4C51] mb-1">
              {t('search.maxCm')}
            </label>
            <input
              id={`${prefix}-h-max`}
              type="number"
              min={current.heightMinCm}
              max={215}
              value={current.heightMaxCm}
              onChange={(e) =>
                onChange({
                  ...current,
                  heightMaxCm: Math.max(current.heightMinCm, Number(e.target.value) || 198),
                })
              }
              className="w-full min-h-[44px] px-3 rounded-lg border border-[#F0E2E4] bg-white text-sm tabular-nums"
            />
          </div>
        </div>
      </div>

      {/* Religion, Country & City */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3.5">
        <div>
          <label
            htmlFor={`${prefix}-religion`}
            className="block text-xs font-medium text-[#240A0E] mb-1.5"
          >
            {t('search.religionHeritage')}
          </label>
          <select
            id={`${prefix}-religion`}
            value={current.religion ?? 'All'}
            onChange={(e) => onChange({ ...current, religion: e.target.value })}
            className="w-full min-h-[44px] px-3 rounded-lg border border-[#F0E2E4] bg-white text-sm"
          >
            {religions.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor={`${prefix}-country`}
            className="block text-xs font-medium text-[#240A0E] mb-1.5"
          >
            {t('search.country')}
          </label>
          <select
            id={`${prefix}-country`}
            value={current.country}
            onChange={(e) => onChange({ ...current, country: e.target.value })}
            className="w-full min-h-[44px] px-3 rounded-lg border border-[#F0E2E4] bg-white text-sm"
          >
            {countries.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor={`${prefix}-city`} className="block text-xs font-medium text-[#240A0E] mb-1.5">
            {t('search.city')}
          </label>
          <select
            id={`${prefix}-city`}
            value={current.city}
            onChange={(e) => onChange({ ...current, city: e.target.value })}
            className="w-full min-h-[44px] px-3 rounded-lg border border-[#F0E2E4] bg-white text-sm"
          >
            {cities.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Education & Profession */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3.5">
        <div>
          <label htmlFor={`${prefix}-edu`} className="block text-xs font-medium text-[#240A0E] mb-1.5">
            {t('search.education')}
          </label>
          <select
            id={`${prefix}-edu`}
            value={current.education}
            onChange={(e) => onChange({ ...current, education: e.target.value })}
            className="w-full min-h-[44px] px-3 rounded-lg border border-[#F0E2E4] bg-white text-sm"
          >
            {educations.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor={`${prefix}-prof`} className="block text-xs font-medium text-[#240A0E] mb-1.5">
            {t('search.profession')}
          </label>
          <select
            id={`${prefix}-prof`}
            value={current.profession}
            onChange={(e) => onChange({ ...current, profession: e.target.value })}
            className="w-full min-h-[44px] px-3 rounded-lg border border-[#F0E2E4] bg-white text-sm"
          >
            {professions.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Marital Status, Mother Tongue, Lifestyle */}
      <div className="space-y-3.5">
        <div>
          <label
            htmlFor={`${prefix}-marital`}
            className="block text-xs font-medium text-[#240A0E] mb-1.5"
          >
            {t('search.maritalStatus')}
          </label>
          <select
            id={`${prefix}-marital`}
            value={current.maritalStatus}
            onChange={(e) => onChange({ ...current, maritalStatus: e.target.value })}
            className="w-full min-h-[44px] px-3 rounded-lg border border-[#F0E2E4] bg-white text-sm"
          >
            {maritalStatuses.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor={`${prefix}-tongue`}
            className="block text-xs font-medium text-[#240A0E] mb-1.5"
          >
            {t('search.motherTongue')}
          </label>
          <select
            id={`${prefix}-tongue`}
            value={current.motherTongue}
            onChange={(e) => onChange({ ...current, motherTongue: e.target.value })}
            className="w-full min-h-[44px] px-3 rounded-lg border border-[#F0E2E4] bg-white text-sm"
          >
            {motherTongues.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor={`${prefix}-lifestyle`}
            className="block text-xs font-medium text-[#240A0E] mb-1.5"
          >
            {t('search.lifestyle')}
          </label>
          <select
            id={`${prefix}-lifestyle`}
            value={current.lifestyle}
            onChange={(e) => onChange({ ...current, lifestyle: e.target.value })}
            className="w-full min-h-[44px] px-3 rounded-lg border border-[#F0E2E4] bg-white text-sm"
          >
            {lifestyles.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Toggles */}
      <div className="space-y-2.5 pt-2 border-t border-[#F0E2E4]">
        <label className="flex items-center justify-between gap-3 min-h-[44px] cursor-pointer">
          <span className="text-sm text-[#240A0E]">{t('search.verifiedOnly')}</span>
          <input
            type="checkbox"
            checked={current.verifiedOnly}
            onChange={(e) => onChange({ ...current, verifiedOnly: e.target.checked })}
            className="w-5 h-5 accent-[#B8001F] rounded cursor-pointer"
          />
        </label>

        <label className="flex items-center justify-between gap-3 min-h-[44px] cursor-pointer">
          <span className="text-sm text-[#240A0E]">{t('search.recentlyActiveOnly')}</span>
          <input
            type="checkbox"
            checked={current.recentlyActiveOnly}
            onChange={(e) => onChange({ ...current, recentlyActiveOnly: e.target.checked })}
            className="w-5 h-5 accent-[#B8001F] rounded cursor-pointer"
          />
        </label>
      </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <p className="text-xs tracking-[0.16em] uppercase text-[#D4AF37] font-semibold">
          {t('search.eyebrow')}
        </p>
        <h1 className="font-editorial text-3xl sm:text-4xl text-[#B8001F]">{t('search.title')}</h1>
      </div>

      {/* Search Bar + Filter Trigger */}
      <div className="flex items-center gap-2.5">
        <div className="relative flex-1">
          <Search
            className="w-4 h-4 text-[#6B4C51] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <label htmlFor="global-profile-search" className="sr-only">
            Search profiles by name, city, profession, university, or interest
          </label>
          <input
            id="global-profile-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('search.placeholder')}
            className="w-full min-h-[48px] pl-11 pr-10 rounded-xl bg-white border border-[#F0E2E4] text-sm text-[#240A0E] placeholder:text-[#6B4C51]/70"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search query"
              className="absolute right-2 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] flex items-center justify-center text-[#6B4C51] hover:text-[#240A0E] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={openMobileFilters}
          className="lg:hidden min-h-[48px] px-4 rounded-xl bg-white border border-[#F0E2E4] text-sm font-medium text-[#240A0E] inline-flex items-center gap-2 hover:border-[#D4AF37] cursor-pointer whitespace-nowrap shrink-0"
        >
          <SlidersHorizontal className="w-4 h-4 text-[#B8001F]" />
          <span>{t('search.filters')}{activeCount > 0 ? ` (${activeCount})` : ''}</span>
        </button>
      </div>

      {/* Results Header + Live Compatibility Basis */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#6B4C51]">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <span className="tabular-nums font-medium text-[#240A0E]">
            {scoredResults.length === 1
              ? t('search.resultsCountSingle')
              : t('search.resultsCount', { count: scoredResults.length })}
          </span>
          <span
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#FAF4F4] border border-[#F0E2E4] text-[11px] text-[#4D2229]"
            title="Live compatibility scores are calculated from your age, location, and shared lifestyle interests"
          >
            <Sparkles className="w-3 h-3 text-[#D4AF37] shrink-0" aria-hidden="true" />
            <span>
              Scored for Age {user.age} · {user.city} · {user.lifestyle.length} interests
            </span>
          </span>
        </div>

        <div className="flex items-center gap-3">
          <div className="inline-flex items-center gap-1.5">
            <ArrowUpDown className="w-3.5 h-3.5 text-[#B8001F]" aria-hidden="true" />
            <label htmlFor="search-sort" className="sr-only">
              Sort search results
            </label>
            <select
              id="search-sort"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SearchSortOption)}
              className="min-h-[36px] px-2.5 rounded-lg border border-[#F0E2E4] bg-white text-xs font-medium text-[#240A0E] cursor-pointer"
            >
              <option value="compatibility">{t('search.sortBestMatch')}</option>
              <option value="recent">{t('search.sortRecentlyActive')}</option>
              <option value="newest">{t('search.sortNewest')}</option>
            </select>
          </div>

          {(activeCount > 0 || query) && (
            <button
              type="button"
              onClick={resetAllFilters}
              className="inline-flex items-center gap-1.5 text-[#B8001F] font-semibold hover:underline cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{t('search.resetAll')}</span>
            </button>
          )}
        </div>
      </div>

      {/* Desktop Split Layout: Filters Left + Results Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <aside
          aria-label="Search filters"
          className="hidden lg:block lg:col-span-4 xl:col-span-3 bg-white border border-[#F0E2E4] rounded-2xl p-5 sticky top-20"
        >
          <div className="flex items-center justify-between pb-4 mb-4 border-b border-[#F0E2E4]">
            <h2 className="font-editorial text-lg text-[#B8001F]">{t('search.filters')}</h2>
            {activeCount > 0 && (
              <button
                type="button"
                onClick={resetAllFilters}
                className="text-xs font-semibold text-[#B8001F] hover:underline cursor-pointer"
              >
                {t('search.resetAll')}
              </button>
            )}
          </div>
          {renderFilterFields(filters, setFilters, 'desktop')}
        </aside>

        <div className="lg:col-span-8 xl:col-span-9">
          {scoredResults.length === 0 ? (
            <EmptyState
              icon={<Search className="w-5 h-5" />}
              title={t('search.emptyTitle')}
              description={t('search.emptyDesc')}
              actionLabel={t('search.emptyAction')}
              onAction={resetAllFilters}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {scoredResults.map(({ profile, compatibility }) => (
                <ProfileCard
                  key={profile.id}
                  profile={profile}
                  viewMode="card"
                  interestStatus={interestMap[profile.id] ?? 'none'}
                  shortlisted={shortlistIds.includes(profile.id)}
                  compatibilityResult={compatibility}
                  onOpenProfile={onOpenProfile}
                  onToggleInterest={onToggleInterest}
                  onToggleShortlist={onToggleShortlist}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Mobile Full-Screen Filter Bottom Sheet */}
      <BottomSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title={t('search.filters')}
        footer={
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setDraftFilters(DEFAULT_SEARCH_FILTERS)}
              className="min-h-[46px] rounded-xl border border-[#F0E2E4] bg-white text-sm font-medium text-[#240A0E] hover:bg-[#FFFDFD] cursor-pointer"
            >
              {t('search.resetAll')}
            </button>
            <button
              type="button"
              onClick={applyDraftFilters}
              className="min-h-[46px] rounded-xl bg-[#B8001F] text-white text-sm font-medium hover:bg-[#8F0018] cursor-pointer"
            >
              {t('search.applyFilters', { count: draftResultCount })}
            </button>
          </div>
        }
      >
        {renderFilterFields(draftFilters, setDraftFilters, 'mobile')}
      </BottomSheet>
    </div>
  );
};
