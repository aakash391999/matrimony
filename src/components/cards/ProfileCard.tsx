import React from 'react';
import { Check, MapPin, MessageSquare, Sparkles, X } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import type {
  InterestStatus,
  Profile,
  ProfileViewMode,
  SearchCompatibilityResult,
} from '../../types/vowelle';
import { formatHeightDisplay } from '../../utils/matchmaking';
import {
  CompatibilityBadge,
  EditorialImage,
  InterestButton,
  ShortlistButton,
  VerificationBadge,
} from '../ui/Primitives';

interface ProfileCardProps {
  profile: Profile;
  viewMode: ProfileViewMode;
  interestStatus: InterestStatus;
  shortlisted: boolean;
  compatibilityResult?: SearchCompatibilityResult;
  onOpenProfile: (profileId: string) => void;
  onToggleInterest: (profileId: string) => void;
  onToggleShortlist: (profileId: string) => void;
}

const CompatibilityRingIndicator: React.FC<{ result: SearchCompatibilityResult }> = ({ result }) => {
  const { t } = useLanguage();
  const radius = 16;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (result.percentage / 100) * circumference;
  const strokeColor =
    result.percentage >= 90 ? '#E5C55C' : result.percentage >= 80 ? '#D4AF37' : '#F3A7B4';

  return (
    <div
      aria-label={`${result.percentage}% compatibility — ${result.tier} Match`}
      className="inline-flex items-center gap-2 rounded-full bg-[#240A0E]/88 border border-[#D4AF37]/55 pl-1.5 pr-3 py-1 text-[#FFFDFD] shadow-sm"
    >
      <div className="relative w-9 h-9 flex items-center justify-center shrink-0">
        <svg className="w-9 h-9 -rotate-90" viewBox="0 0 40 40" aria-hidden="true">
          <circle
            cx="20"
            cy="20"
            r={radius}
            fill="none"
            stroke="rgba(255,253,253,0.18)"
            strokeWidth="3"
          />
          <circle
            cx="20"
            cy="20"
            r={radius}
            fill="none"
            stroke={strokeColor}
            strokeWidth="3"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
          />
        </svg>
        <span className="absolute text-[10px] font-bold tabular-nums text-[#FFFDFD]">
          {result.percentage}%
        </span>
      </div>
      <div className="leading-tight text-left pr-0.5">
        <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#E5C55C]">
          {result.tier}
        </p>
        <p className="text-[10px] text-white/80">{t('profileCard.compatibility')}</p>
      </div>
    </div>
  );
};

const CompatibilityFactorStrip: React.FC<{ result: SearchCompatibilityResult }> = ({ result }) => {
  const { t } = useLanguage();
  const rows = [
    { key: 'age', label: t('profileCard.age'), factor: result.factors.age },
    { key: 'location', label: t('profileCard.location'), factor: result.factors.location },
    { key: 'interests', label: t('profileCard.interests'), factor: result.factors.interests },
  ];

  return (
    <div
      aria-label="Compatibility score breakdown"
      className="rounded-xl bg-[#FAF4F4]/85 border border-[#F0E2E4] p-3 space-y-2"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-[#B8001F]">
          <Sparkles className="w-3 h-3 text-[#D4AF37]" aria-hidden="true" />
          <span>{t('profileCard.compatibilityBreakdown')}</span>
        </span>
        <span className="text-xs font-bold text-[#240A0E] tabular-nums">
          {t('primitives.matchPct', { pct: result.percentage })}
        </span>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {rows.map(({ key, label, factor }) => (
          <div key={key} className="min-w-0 space-y-1">
            <div className="flex items-baseline justify-between gap-1 text-[11px]">
              <span className="text-[#6B4C51] font-medium truncate">{label}</span>
              <span className="text-[#240A0E] font-semibold tabular-nums shrink-0">
                {factor.score}%
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-white border border-[#F0E2E4]/80 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  factor.score >= 88
                    ? 'bg-gradient-to-r from-[#B8001F] to-[#D4AF37]'
                    : factor.score >= 75
                    ? 'bg-[#D4AF37]'
                    : 'bg-[#B8001F]/65'
                }`}
                style={{ width: `${factor.score}%` }}
              />
            </div>
            <p className="text-[10px] text-[#6B4C51] truncate" title={factor.detail}>
              {factor.detail}
            </p>
          </div>
        ))}
      </div>

      {result.factors.interests.shared.length > 0 && (
        <p className="text-[11px] text-[#4D2229] pt-1 border-t border-[#F0E2E4]/90 truncate">
          <span className="font-semibold text-[#B8001F]">{t('profileCard.shared')}</span>{' '}
          {result.factors.interests.shared.slice(0, 3).join(' · ')}
        </p>
      )}
    </div>
  );
};

export const ProfileCard: React.FC<ProfileCardProps> = ({
  profile,
  viewMode,
  interestStatus,
  shortlisted,
  compatibilityResult,
  onOpenProfile,
  onToggleInterest,
  onToggleShortlist,
}) => {
  const { t } = useLanguage();
  const primaryPhoto = profile.gallery[0]?.src;
  const heightShort = formatHeightDisplay(profile.heightCm).split(' ')[0];
  const displayScore = compatibilityResult?.percentage ?? profile.compatibilityScore;

  if (viewMode === 'list') {
    return (
      <article className="bg-white border border-[#F0E2E4] rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row gap-4 sm:gap-5 hover:border-[#D4AF37]/50 transition-colors">
        <button
          type="button"
          onClick={() => onOpenProfile(profile.id)}
          aria-label={`View full profile of ${profile.name}`}
          className="relative w-full sm:w-36 aspect-[4/3] sm:aspect-[3/4] rounded-xl overflow-hidden shrink-0 bg-[#FAF4F4] cursor-pointer text-left"
        >
          <EditorialImage
            src={primaryPhoto}
            alt={profile.name}
            monogram={profile.monogram}
            subtitle={profile.privateGallery ? t('profileCard.privateGallery') : undefined}
            isPrivate={Boolean(profile.privateGallery && interestStatus !== 'mutual')}
          />
        </button>

        <div className="flex-1 min-w-0 flex flex-col justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
              <div className="flex items-center gap-2.5 text-xs text-[#6B4C51]">
                {profile.verified && <VerificationBadge compact />}
                <span aria-hidden="true">·</span>
                <CompatibilityBadge score={displayScore} />
              </div>
              <span className="text-xs text-[#6B4C51]">{profile.lastActiveLabel}</span>
            </div>

            <button
              type="button"
              onClick={() => onOpenProfile(profile.id)}
              className="text-left group cursor-pointer"
            >
              <h3 className="font-editorial text-xl text-[#240A0E] group-hover:text-[#B8001F] transition-colors">
                {profile.name}, <span className="tabular-nums">{profile.age}</span>
              </h3>
            </button>

            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#6B4C51] mt-1">
              <span>{heightShort}</span>
              <span aria-hidden="true">·</span>
              <span>
                {profile.city}, {profile.country}
              </span>
              <span aria-hidden="true">·</span>
              <span>{profile.profession}</span>
              <span aria-hidden="true">·</span>
              <span>{profile.education}</span>
            </div>

            <p className="text-sm text-[#240A0E]/80 mt-2.5 line-clamp-2 leading-relaxed">
              {profile.shortBio}
            </p>
          </div>

          <div className="flex items-center gap-2.5 pt-1">
            <InterestButton
              status={interestStatus}
              profileName={profile.name}
              size="sm"
              onClick={(e) => {
                e.stopPropagation();
                onToggleInterest(profile.id);
              }}
            />
            <ShortlistButton
              shortlisted={shortlisted}
              profileName={profile.name}
              onClick={(e) => {
                e.stopPropagation();
                onToggleShortlist(profile.id);
              }}
            />
            <button
              type="button"
              onClick={() => onOpenProfile(profile.id)}
              className="ml-auto min-h-[44px] px-3 text-xs font-medium text-[#B8001F] hover:underline whitespace-nowrap cursor-pointer"
            >
              {t('profileCard.viewDossier')}
            </button>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className="bg-white border border-[#F0E2E4] rounded-2xl overflow-hidden flex flex-col hover:border-[#D4AF37]/50 transition-colors">
      <button
        type="button"
        onClick={() => onOpenProfile(profile.id)}
        aria-label={`View full profile of ${profile.name}`}
        className="relative aspect-[4/5] w-full bg-[#FAF4F4] overflow-hidden text-left group cursor-pointer"
      >
        <EditorialImage
          src={primaryPhoto}
          alt={profile.name}
          monogram={profile.monogram}
          subtitle={profile.privateGallery ? t('profileCard.privateGalleryMutual') : undefined}
          isPrivate={Boolean(profile.privateGallery && interestStatus !== 'mutual')}
          className="group-hover:scale-[1.02] transition-transform duration-300"
        />
        {compatibilityResult && (
          <div className="absolute top-3.5 right-3.5 z-10">
            <CompatibilityRingIndicator result={compatibilityResult} />
          </div>
        )}
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#240A0E]/90 via-[#240A0E]/50 to-transparent pt-12 p-4 sm:p-5 text-white">
          <div className="flex items-center justify-between gap-2 text-xs text-white/85 mb-1">
            <span className="inline-flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-[#D4AF37]" aria-hidden="true" />
              {profile.city}, {profile.country}
            </span>
            {!compatibilityResult && (
              <span className="tabular-nums font-medium">{t('primitives.matchPct', { pct: displayScore })}</span>
            )}
          </div>
          <h3 className="font-editorial text-2xl leading-tight">
            {profile.name}, <span className="tabular-nums">{profile.age}</span>
          </h3>
        </div>
      </button>

      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-4">
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            {profile.verified ? (
              <VerificationBadge label={profile.verificationLevel} />
            ) : (
              <span className="text-[#6B4C51]">{t('profileCard.standardMember')}</span>
            )}
            <span className="text-[#6B4C51]">{profile.lastActiveLabel}</span>
          </div>

          <div className="text-xs text-[#6B4C51] leading-relaxed">
            <span className="text-[#240A0E] font-medium">{profile.profession}</span>
            <span aria-hidden="true"> · </span>
            <span>{profile.education}</span>
            <span aria-hidden="true"> · </span>
            <span>{heightShort}</span>
          </div>

          {compatibilityResult && <CompatibilityFactorStrip result={compatibilityResult} />}

          <p className="text-sm text-[#240A0E]/80 leading-relaxed line-clamp-3">
            {profile.shortBio}
          </p>
        </div>

        <div className="flex items-center gap-2.5 pt-2 border-t border-[#F0E2E4]">
          <div className="flex-1">
            <InterestButton
              status={interestStatus}
              profileName={profile.name}
              fullWidth
              onClick={(e) => {
                e.stopPropagation();
                onToggleInterest(profile.id);
              }}
            />
          </div>
          <ShortlistButton
            shortlisted={shortlisted}
            profileName={profile.name}
            onClick={(e) => {
              e.stopPropagation();
              onToggleShortlist(profile.id);
            }}
          />
        </div>
      </div>
    </article>
  );
};

interface MatchCardProps {
  profile: Profile;
  status: InterestStatus;
  shortlisted: boolean;
  onOpenProfile: (profileId: string) => void;
  onAccept?: (profileId: string) => void;
  onDecline?: (profileId: string) => void;
  onSendInterest?: (profileId: string) => void;
  onOpenChat?: (profileId: string) => void;
  onToggleShortlist: (profileId: string) => void;
}

export const MatchCard: React.FC<MatchCardProps> = ({
  profile,
  status,
  shortlisted,
  onOpenProfile,
  onAccept,
  onDecline,
  onSendInterest,
  onOpenChat,
  onToggleShortlist,
}) => {
  const { t } = useLanguage();
  const primaryPhoto = profile.gallery[0]?.src;

  return (
    <article className="bg-white border border-[#F0E2E4] rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center gap-4">
      <button
        type="button"
        onClick={() => onOpenProfile(profile.id)}
        aria-label={`Inspect dossier of ${profile.name}`}
        className="w-20 h-24 sm:w-24 sm:h-28 rounded-xl overflow-hidden bg-[#FAF4F4] shrink-0 cursor-pointer"
      >
        <EditorialImage
          src={primaryPhoto}
          alt={profile.name}
          monogram={profile.monogram}
          isPrivate={Boolean(profile.privateGallery && status !== 'mutual')}
        />
      </button>

      <div className="flex-1 min-w-0 space-y-1.5">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
          {profile.verified && <VerificationBadge compact />}
          <span aria-hidden="true" className="text-[#6B4C51]">·</span>
          <CompatibilityBadge score={profile.compatibilityScore} />
        </div>
        <button
          type="button"
          onClick={() => onOpenProfile(profile.id)}
          className="text-left cursor-pointer group"
        >
          <h3 className="font-editorial text-xl text-[#240A0E] group-hover:text-[#B8001F] transition-colors">
            {profile.name}, <span className="tabular-nums">{profile.age}</span>
          </h3>
        </button>
        <p className="text-xs text-[#6B4C51]">
          {profile.profession} · {profile.city}, {profile.country}
        </p>
        <p className="text-xs text-[#240A0E]/75 line-clamp-2 leading-relaxed">{profile.shortBio}</p>
      </div>

      <div className="w-full sm:w-auto flex flex-wrap sm:flex-nowrap items-center gap-2 pt-2 sm:pt-0 border-t sm:border-t-0 border-[#F0E2E4]">
        {status === 'received' && onAccept && onDecline && (
          <>
            <button
              type="button"
              onClick={() => onAccept(profile.id)}
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 rounded-lg bg-[#B8001F] text-white text-xs font-medium hover:bg-[#8F0018] cursor-pointer whitespace-nowrap"
            >
              <Check className="w-4 h-4" />
              {t('common.accept')}
            </button>
            <button
              type="button"
              onClick={() => onDecline(profile.id)}
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3.5 rounded-lg border border-[#F0E2E4] bg-white text-[#6B4C51] text-xs font-medium hover:text-[#240A0E] cursor-pointer whitespace-nowrap"
            >
              <X className="w-4 h-4" />
              {t('common.decline')}
            </button>
          </>
        )}

        {status === 'mutual' && onOpenChat && (
          <button
            type="button"
            onClick={() => onOpenChat(profile.id)}
            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-lg bg-[#240A0E] text-white text-xs font-medium hover:bg-[#3D1119] cursor-pointer whitespace-nowrap"
          >
            <MessageSquare className="w-4 h-4" />
            {t('profileCard.message')}
          </button>
        )}

        {(status === 'none' || status === 'sent') && onSendInterest && (
          <InterestButton
            status={status}
            profileName={profile.name}
            size="sm"
            onClick={() => onSendInterest(profile.id)}
          />
        )}

        <ShortlistButton
          shortlisted={shortlisted}
          profileName={profile.name}
          onClick={() => onToggleShortlist(profile.id)}
        />
      </div>
    </article>
  );
};
