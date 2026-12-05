import React from 'react';
import {
  ArrowLeft,
  Ban,
  BookOpen,
  Briefcase,
  Heart,
  Home,
  MapPin,
  MessageSquare,
  Sparkles,
  Users,
} from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import type { InterestStatus, Profile } from '../../types/vowelle';
import { formatHeightDisplay } from '../../utils/matchmaking';
import {
  CompatibilityBadge,
  InterestButton,
  PhotoGallery,
  ShortlistButton,
  VerificationBadge,
} from '../ui/Primitives';

interface ProfileDetailScreenProps {
  profile: Profile;
  interestStatus: InterestStatus;
  shortlisted: boolean;
  onBack: () => void;
  onToggleInterest: (profileId: string) => void;
  onToggleShortlist: (profileId: string) => void;
  onOpenChat: (profileId: string) => void;
  onOpenAiAssistant: () => void;
  onBlockProfile: (profileId: string) => void;
}

export const ProfileDetailScreen: React.FC<ProfileDetailScreenProps> = ({
  profile,
  interestStatus,
  shortlisted,
  onBack,
  onToggleInterest,
  onToggleShortlist,
  onOpenChat,
  onOpenAiAssistant,
  onBlockProfile,
}) => {
  const { t } = useLanguage();
  const canMessage = interestStatus === 'mutual';

  return (
    <div className="pb-24 lg:pb-12">
      {/* Top Action Row */}
      <div className="flex items-center justify-between gap-3 mb-5">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] px-3.5 -ml-2 rounded-xl text-sm font-medium text-[#240A0E] hover:bg-[#FAF4F4] inline-flex items-center gap-2 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t('common.back')}</span>
        </button>

        <div className="flex items-center gap-2">
          <ShortlistButton
            shortlisted={shortlisted}
            profileName={profile.name}
            showLabel
            onClick={() => onToggleShortlist(profile.id)}
          />
          <button
            type="button"
            onClick={() => onBlockProfile(profile.id)}
            aria-label={`Block ${profile.name}`}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg border border-[#F0E2E4] bg-white text-[#6B4C51] hover:text-[#B8001F] cursor-pointer"
          >
            <Ban className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Desktop 2-Column Hero Dossier */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5 -mx-4 sm:mx-0">
          <PhotoGallery
            items={profile.gallery}
            profileName={profile.name}
            monogram={profile.monogram}
            unlocked={canMessage}
            privateGallery={profile.privateGallery}
          />
        </div>

        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white border border-[#F0E2E4] rounded-2xl p-6 sm:p-7 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              {profile.verified && <VerificationBadge label={profile.verificationLevel} />}
              <CompatibilityBadge score={profile.compatibilityScore} showDemoNote />
            </div>

            <div>
              <h1 className="font-editorial text-3xl sm:text-4xl text-[#240A0E]">
                {profile.name}, <span className="tabular-nums">{profile.age}</span>
              </h1>
              <p className="text-sm text-[#6B4C51] mt-1.5 inline-flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-[#D4AF37]" />
                <span>
                  {profile.city}, {profile.country} · {t('detail.managedBy', { role: profile.managedBy })}
                </span>
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-4 border-t border-[#F0E2E4] text-sm">
              <div>
                <p className="text-xs text-[#6B4C51]">{t('detail.height')}</p>
                <p className="font-medium text-[#240A0E] mt-0.5 tabular-nums">
                  {formatHeightDisplay(profile.heightCm)}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#6B4C51]">{t('detail.maritalStatus')}</p>
                <p className="font-medium text-[#240A0E] mt-0.5">{profile.maritalStatus}</p>
              </div>
              <div>
                <p className="text-xs text-[#6B4C51]">{t('detail.motherTongue')}</p>
                <p className="font-medium text-[#240A0E] mt-0.5">{profile.motherTongue}</p>
              </div>
              <div>
                <p className="text-xs text-[#6B4C51]">{t('detail.heritage')}</p>
                <p className="font-medium text-[#240A0E] mt-0.5">{profile.religionOrHeritage}</p>
              </div>
              <div>
                <p className="text-xs text-[#6B4C51]">{t('detail.languages')}</p>
                <p className="font-medium text-[#240A0E] mt-0.5">{profile.languages.join(', ')}</p>
              </div>
              <div>
                <p className="text-xs text-[#6B4C51]">{t('detail.activity')}</p>
                <p className="font-medium text-[#240A0E] mt-0.5">{profile.lastActiveLabel}</p>
              </div>
            </div>

            {/* Desktop Primary Actions */}
            <div className="hidden lg:flex items-center gap-3 pt-4 border-t border-[#F0E2E4]">
              <InterestButton
                status={interestStatus}
                profileName={profile.name}
                onClick={() => onToggleInterest(profile.id)}
              />
              {canMessage ? (
                <button
                  type="button"
                  onClick={() => onOpenChat(profile.id)}
                  className="min-h-[44px] px-5 rounded-lg border border-[#F0E2E4] bg-[#FFFDFD] text-sm font-medium text-[#240A0E] hover:bg-[#FAF4F4] inline-flex items-center gap-2 cursor-pointer"
                >
                  <MessageSquare className="w-4 h-4 text-[#B8001F]" />
                  <span>{t('detail.messageName', { name: profile.name.split(' ')[0] })}</span>
                </button>
              ) : (
                <span className="text-xs text-[#6B4C51]">
                  {t('detail.unlocksMutual')}
                </span>
              )}
            </div>
          </div>

          {/* About Section */}
          <section className="bg-white border border-[#F0E2E4] rounded-2xl p-6 sm:p-7 space-y-3">
            <h2 className="font-editorial text-2xl text-[#240A0E]">{t('detail.aboutName', { name: profile.name.split(' ')[0] })}</h2>
            <p className="text-sm sm:text-base text-[#240A0E]/85 leading-relaxed">
              {profile.aboutFull}
            </p>
          </section>
        </div>
      </div>

      {/* Detailed Sections Below */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
        {/* Education & Career */}
        <section className="bg-white border border-[#F0E2E4] rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <Briefcase className="w-4 h-4 text-[#D4AF37]" />
            <h2 className="font-editorial text-xl text-[#240A0E]">{t('detail.educationCareer')}</h2>
          </div>
          <dl className="space-y-3 text-sm">
            <div>
              <dt className="text-xs text-[#6B4C51]">{t('detail.profession')}</dt>
              <dd className="font-medium text-[#240A0E] mt-0.5">
                {profile.profession} · {profile.company}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#6B4C51]">{t('detail.education')}</dt>
              <dd className="font-medium text-[#240A0E] mt-0.5">
                {profile.education} · {profile.institution}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#6B4C51]">{t('detail.futureGoals')}</dt>
              <dd className="text-[#240A0E]/80 mt-0.5 leading-relaxed">{profile.futureGoals}</dd>
            </div>
          </dl>
        </section>

        {/* Family Details */}
        <section className="bg-white border border-[#F0E2E4] rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <Home className="w-4 h-4 text-[#D4AF37]" />
            <h2 className="font-editorial text-xl text-[#240A0E]">{t('detail.familyDetails')}</h2>
          </div>
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-sm">
            <div>
              <dt className="text-xs text-[#6B4C51]">{t('detail.familyOrigin')}</dt>
              <dd className="font-medium text-[#240A0E] mt-0.5">{profile.familyDetails.familyOrigin}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#6B4C51]">{t('detail.values')}</dt>
              <dd className="font-medium text-[#240A0E] mt-0.5">{profile.familyDetails.familyValues}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#6B4C51]">{t('detail.father')}</dt>
              <dd className="text-[#240A0E]/85 mt-0.5">{profile.familyDetails.fatherOccupation}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#6B4C51]">{t('detail.mother')}</dt>
              <dd className="text-[#240A0E]/85 mt-0.5">{profile.familyDetails.motherOccupation}</dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-xs text-[#6B4C51]">{t('detail.siblings')}</dt>
              <dd className="text-[#240A0E]/85 mt-0.5">{profile.familyDetails.siblings}</dd>
            </div>
          </dl>
        </section>

        {/* Lifestyle */}
        <section className="bg-white border border-[#F0E2E4] rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <BookOpen className="w-4 h-4 text-[#D4AF37]" />
            <h2 className="font-editorial text-xl text-[#240A0E]">{t('detail.lifestyleInterests')}</h2>
          </div>
          <div className="grid grid-cols-3 gap-3 text-sm pb-3 border-b border-[#F0E2E4]">
            <div>
              <p className="text-xs text-[#6B4C51]">{t('detail.dietary')}</p>
              <p className="font-medium text-[#240A0E] mt-0.5">{profile.diet}</p>
            </div>
            <div>
              <p className="text-xs text-[#6B4C51]">{t('detail.smoking')}</p>
              <p className="font-medium text-[#240A0E] mt-0.5">{profile.smoking}</p>
            </div>
            <div>
              <p className="text-xs text-[#6B4C51]">{t('detail.social')}</p>
              <p className="font-medium text-[#240A0E] mt-0.5">{profile.drinking}</p>
            </div>
          </div>
          <div>
            <p className="text-xs text-[#6B4C51] mb-1.5">{t('detail.lifestyleInterests')}</p>
            <p className="text-sm text-[#240A0E] leading-relaxed">
              {profile.lifestyleInterests.join('  ·  ')}
            </p>
          </div>
        </section>

        {/* Partner Preferences */}
        <section className="bg-white border border-[#F0E2E4] rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <Heart className="w-4 h-4 text-[#D4AF37]" />
            <h2 className="font-editorial text-xl text-[#240A0E]">{t('detail.partnerExpectations')}</h2>
          </div>
          <dl className="space-y-3 text-sm">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <dt className="text-xs text-[#6B4C51]">{t('search.ageRange')}</dt>
                <dd className="font-medium text-[#240A0E] mt-0.5">
                  {profile.partnerPreferences.ageRange}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#6B4C51]">{t('detail.education')}</dt>
                <dd className="font-medium text-[#240A0E] mt-0.5">
                  {profile.partnerPreferences.educationPreference}
                </dd>
              </div>
            </div>
            <div>
              <dt className="text-xs text-[#6B4C51]">{t('profileCard.location')}</dt>
              <dd className="font-medium text-[#240A0E] mt-0.5">
                {profile.partnerPreferences.locationPreference}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#6B4C51]">{t('detail.values')}</dt>
              <dd className="text-[#240A0E]/80 mt-0.5 leading-relaxed">
                {profile.partnerPreferences.values}
              </dd>
            </div>
          </dl>
        </section>
      </div>

      {/* Compatibility Insights */}
      <section className="mt-6 bg-white border border-[#F0E2E4] rounded-2xl p-6 sm:p-7 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#D4AF37]" />
              <h2 className="font-editorial text-2xl text-[#240A0E]">{t('detail.aiCompatBreakdown')}</h2>
            </div>
            <p className="text-xs text-[#6B4C51] mt-1">
              {t('detail.sampleNote')}
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenAiAssistant}
            className="self-start sm:self-auto min-h-[44px] px-4 rounded-lg border border-[#F0E2E4] text-xs font-medium text-[#B8001F] hover:bg-[#FFFDFD] cursor-pointer whitespace-nowrap"
          >
            {t('detail.openAiAssistant')}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {profile.compatibilityBreakdown.map((dim) => (
            <div key={dim.label} className="space-y-1.5">
              <div className="flex items-baseline justify-between text-sm">
                <span className="font-medium text-[#240A0E]">{dim.label}</span>
                <span className="font-editorial text-[#B8001F] tabular-nums">{dim.score}%</span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-[#FAF4F4] overflow-hidden">
                <div className="h-full bg-[#D4AF37]" style={{ width: `${dim.score}%` }} />
              </div>
              <p className="text-xs text-[#6B4C51]">{dim.note}</p>
            </div>
          ))}
        </div>

        <div className="pt-4 border-t border-[#F0E2E4] flex items-center gap-2 text-xs text-[#6B4C51]">
          <Users className="w-4 h-4 text-[#D4AF37] shrink-0" />
          <span>Shared interests: {profile.sharedInterests.join(' · ')}</span>
        </div>
      </section>

      {/* Mobile Sticky Bottom Action Bar */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#F0E2E4] px-4 py-3 pb-safe">
        <div className="flex items-center gap-2.5 max-w-xl mx-auto">
          <div className="flex-1">
            <InterestButton
              status={interestStatus}
              profileName={profile.name}
              fullWidth
              onClick={() => onToggleInterest(profile.id)}
            />
          </div>
          {canMessage && (
            <button
              type="button"
              onClick={() => onOpenChat(profile.id)}
              className="flex-1 min-h-[44px] px-4 rounded-lg border border-[#F0E2E4] bg-[#FFFDFD] text-sm font-medium text-[#240A0E] inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <MessageSquare className="w-4 h-4 text-[#B8001F]" />
              <span>{t('profileCard.message')}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
