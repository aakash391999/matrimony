import React, { useState } from 'react';
import { ArrowLeft, Check, Copy, Info, Lock, MessageSquare, Sparkles } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import type { InterestStatus, MembershipTierId, Profile } from '../../types/vowelle';
import { getTierEntitlements } from '../../utils/matchmaking';
import { EditorialImage, VerificationBadge } from '../ui/Primitives';

interface AiMatchAssistantScreenProps {
  profiles: Profile[];
  interestMap: Record<string, InterestStatus>;
  membershipTier?: MembershipTierId;
  onBack: () => void;
  onOpenProfile: (profileId: string) => void;
  onSendStarterToChat: (profileId: string, starterText: string) => void;
  onOpenMembership?: () => void;
}

export const AiMatchAssistantScreen: React.FC<AiMatchAssistantScreenProps> = ({
  profiles,
  interestMap,
  membershipTier = 'premium',
  onBack,
  onOpenProfile,
  onSendStarterToChat,
  onOpenMembership,
}) => {
  const { t } = useLanguage();
  const hasFullAiInsights = getTierEntitlements(membershipTier).hasFullAiInsights;
  const sortedProfiles = [...profiles].sort(
    (a, b) => b.compatibilityScore - a.compatibilityScore
  );
  const [selectedId, setSelectedId] = useState<string>(sortedProfiles[0]?.id ?? '');
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  const selectedProfile =
    sortedProfiles.find((p) => p.id === selectedId) ?? sortedProfiles[0] ?? null;

  if (!selectedProfile) return null;

  const canMessageDirectly = interestMap[selectedProfile.id] === 'mutual';

  const handleCopy = (text: string, idx: number) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedIndex(idx);
    window.setTimeout(() => setCopiedIndex(null), 1800);
  };

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] px-3 -ml-2 rounded-xl text-sm font-medium text-[#240A0E] hover:bg-[#FAF4F4] inline-flex items-center gap-2 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t('common.back')}</span>
        </button>

        <div className="space-y-1">
          <p className="text-xs tracking-[0.18em] uppercase text-[#D4AF37] font-medium">
            {t('ai.eyebrow')}
          </p>
          <h1 className="font-editorial text-3xl sm:text-4xl text-[#240A0E]">
            {t('ai.title')}
          </h1>
        </div>
      </div>

      {/* Transparent Prototype Notice */}
      <div className="p-4 rounded-2xl bg-[#FAF4F4] border border-[#F0E2E4] flex items-start gap-3 text-xs sm:text-sm text-[#240A0E]/85">
        <Info className="w-4 h-4 text-[#B8001F] shrink-0 mt-0.5" />
        <p className="leading-relaxed">{t('ai.sampleNotice')}</p>
      </div>

      {/* Personalized Recommendations Selector */}
      <div className="space-y-2.5">
        <p className="text-xs font-medium text-[#6B4C51]">{t('ai.selectProfile')}</p>
        <div className="flex items-center gap-3 overflow-x-auto no-scrollbar pb-1">
          {sortedProfiles.map((profile) => {
            const active = profile.id === selectedProfile.id;
            return (
              <button
                key={profile.id}
                type="button"
                onClick={() => setSelectedId(profile.id)}
                className={`min-h-[64px] pl-2.5 pr-4 py-2 rounded-2xl border flex items-center gap-3 shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#240A0E] text-[#FFFDFD] border-[#240A0E]'
                    : 'bg-white text-[#240A0E] border-[#F0E2E4] hover:border-[#D4AF37]'
                }`}
              >
                <div className="w-11 h-11 rounded-full overflow-hidden border border-white/20 shrink-0">
                  <EditorialImage
                    src={profile.gallery[0]?.src}
                    alt={profile.name}
                    monogram={profile.monogram}
                    isPrivate={Boolean(profile.privateGallery && interestMap[profile.id] !== 'mutual')}
                  />
                </div>
                <div className="text-left">
                  <p className="text-sm font-medium whitespace-nowrap">{profile.name}</p>
                  <p
                    className={`text-xs tabular-nums ${
                      active ? 'text-[#D4AF37]' : 'text-[#6B4C51]'
                    }`}
                  >
                    {profile.compatibilityScore}% Demo Alignment · {profile.city}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Compatibility Analysis Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Score Summary & Breakdown */}
        <section className="lg:col-span-5 bg-white border border-[#F0E2E4] rounded-2xl p-6 space-y-6">
          <div className="flex items-start justify-between gap-4 pb-5 border-b border-[#F0E2E4]">
            <div className="flex items-center gap-3.5">
              <div className="w-16 h-20 rounded-xl overflow-hidden border border-[#F0E2E4] bg-[#FAF4F4] shrink-0">
                <EditorialImage
                  src={selectedProfile.gallery[0]?.src}
                  alt={selectedProfile.name}
                  monogram={selectedProfile.monogram}
                  isPrivate={Boolean(selectedProfile.privateGallery && !canMessageDirectly)}
                />
              </div>
              <div>
                <VerificationBadge compact />
                <h2 className="font-editorial text-2xl text-[#240A0E] mt-0.5">
                  {selectedProfile.name}, {selectedProfile.age}
                </h2>
                <p className="text-xs text-[#6B4C51]">
                  {selectedProfile.profession} · {selectedProfile.city}
                </p>
              </div>
            </div>
            <div className="text-right shrink-0">
              <p className="font-editorial text-3xl text-[#B8001F] tabular-nums">
                {selectedProfile.compatibilityScore}%
              </p>
              <p className="text-[11px] text-[#6B4C51]">Demo Score</p>
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="font-editorial text-lg text-[#240A0E]">{t('ai.compatibilityBreakdown')}</h3>
            {hasFullAiInsights ? (
              selectedProfile.compatibilityBreakdown.map((dim) => (
                <div key={dim.label} className="space-y-1.5">
                  <div className="flex items-baseline justify-between text-sm">
                    <span className="font-medium text-[#240A0E]">{dim.label}</span>
                    <span className="text-[#B8001F] font-medium tabular-nums">{dim.score}%</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-[#FAF4F4] overflow-hidden">
                    <div
                      className="h-full bg-[#D4AF37] transition-all duration-300"
                      style={{ width: `${dim.score}%` }}
                    />
                  </div>
                  <p className="text-xs text-[#6B4C51] leading-relaxed">{dim.note}</p>
                </div>
              ))
            ) : (
              <div className="p-4 rounded-xl bg-[#FAF4F4] border border-[#D4AF37]/40 space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#B8001F]">
                  <Lock className="w-3.5 h-3.5 shrink-0" />
                  <span>Full AI Breakdown (Premium Feature)</span>
                </div>
                <p className="text-xs text-[#6B4C51] leading-relaxed">
                  Essential plan shows your summary score ({selectedProfile.compatibilityScore}%). Upgrade to Premium for dimension-by-dimension compatibility & AI conversation starters.
                </p>
                {onOpenMembership && (
                  <button
                    type="button"
                    onClick={onOpenMembership}
                    className="w-full min-h-[40px] rounded-xl bg-[#B8001F] text-white text-xs font-semibold hover:bg-[#8F0018] cursor-pointer"
                  >
                    Upgrade to Premium
                  </button>
                )}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => onOpenProfile(selectedProfile.id)}
            className="w-full min-h-[44px] rounded-xl border border-[#F0E2E4] bg-[#FFFDFD] text-sm font-medium text-[#240A0E] hover:bg-[#FAF4F4] cursor-pointer"
          >
            {t('ai.viewFullDossier')}
          </button>
        </section>

        {/* Right: Narrative Alignment & Conversation Starters */}
        <div className="lg:col-span-7 space-y-6">
          <section className="bg-white border border-[#F0E2E4] rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#D4AF37]" />
              <h3 className="font-editorial text-2xl text-[#240A0E]">Why This Profile Matches</h3>
            </div>
            <ul className="space-y-2.5 text-sm text-[#240A0E]/85 leading-relaxed">
              {selectedProfile.whyMatches.map((reason) => (
                <li key={reason} className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5" />
                  <span>{reason}</span>
                </li>
              ))}
            </ul>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-[#F0E2E4]">
              <div>
                <p className="text-xs font-medium text-[#6B4C51] mb-1">{t('ai.sharedValues')}</p>
                <p className="text-sm text-[#240A0E]">
                  {selectedProfile.sharedInterests.join('  ·  ')}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-[#6B4C51] mb-1">Lifestyle Compatibility</p>
                <p className="text-sm text-[#240A0E]">
                  {selectedProfile.diet} · {selectedProfile.smoking} · {selectedProfile.drinking}
                </p>
              </div>
            </div>

            <div className="pt-4 border-t border-[#F0E2E4]">
              <p className="text-xs font-medium text-[#6B4C51] mb-1">Aligned Future Goals</p>
              <p className="text-sm text-[#240A0E]/85 leading-relaxed">
                {selectedProfile.futureGoals}
              </p>
            </div>
          </section>

          {/* Conversation Suggestions */}
          <section className="bg-white border border-[#F0E2E4] rounded-2xl p-6 space-y-4">
            <div>
              <h3 className="font-editorial text-2xl text-[#240A0E]">{t('ai.conversationStarters')}</h3>
              <p className="text-xs text-[#6B4C51] mt-1">
                Thoughtful opening questions tailored to {selectedProfile.name.split(' ')[0]}’s
                story.
              </p>
            </div>

            <div className="space-y-3">
              {selectedProfile.conversationSuggestions.map((prompt, idx) => (
                <div
                  key={prompt}
                  className="p-4 rounded-xl bg-[#FFFDFD] border border-[#F0E2E4] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <p className="text-sm text-[#240A0E] leading-relaxed">“{prompt}”</p>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleCopy(prompt, idx)}
                      className="min-h-[40px] px-3 rounded-lg border border-[#F0E2E4] bg-white text-xs font-medium text-[#240A0E] inline-flex items-center gap-1.5 hover:bg-[#FAF4F4] cursor-pointer whitespace-nowrap"
                    >
                      {copiedIndex === idx ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-[#B8001F]" />
                          <span>{t('ai.copied')}</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>{t('ai.copy')}</span>
                        </>
                      )}
                    </button>

                    {canMessageDirectly && (
                      <button
                        type="button"
                        onClick={() => onSendStarterToChat(selectedProfile.id, prompt)}
                        className="min-h-[40px] px-3.5 rounded-lg bg-[#B8001F] text-white text-xs font-medium inline-flex items-center gap-1.5 hover:bg-[#8F0018] cursor-pointer whitespace-nowrap"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>{t('ai.sendInChat')}</span>
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
