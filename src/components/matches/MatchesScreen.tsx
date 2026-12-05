import React, { useState } from 'react';
import { Bookmark, Heart, Inbox, Send, Sparkles } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import type { InterestStatus, MatchTab, Profile } from '../../types/vowelle';
import { MatchCard } from '../cards/ProfileCard';
import { EmptyState, NotificationBadge } from '../ui/Primitives';

interface MatchesScreenProps {
  profiles: Profile[];
  interestMap: Record<string, InterestStatus>;
  shortlistIds: string[];
  onOpenProfile: (profileId: string) => void;
  onAcceptInterest: (profileId: string) => void;
  onDeclineInterest: (profileId: string) => void;
  onSendInterest: (profileId: string) => void;
  onToggleShortlist: (profileId: string) => void;
  onOpenChat: (profileId: string) => void;
  onGoDiscover: () => void;
}

export const MatchesScreen: React.FC<MatchesScreenProps> = ({
  profiles,
  interestMap,
  shortlistIds,
  onOpenProfile,
  onAcceptInterest,
  onDeclineInterest,
  onSendInterest,
  onToggleShortlist,
  onOpenChat,
  onGoDiscover,
}) => {
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState<MatchTab>('received');

  const recommended = profiles.filter((p) => (interestMap[p.id] ?? 'none') === 'none');
  const received = profiles.filter((p) => interestMap[p.id] === 'received');
  const sent = profiles.filter((p) => interestMap[p.id] === 'sent');
  const mutual = profiles.filter((p) => interestMap[p.id] === 'mutual');
  const shortlisted = profiles.filter((p) => shortlistIds.includes(p.id));

  const tabs: Array<{ id: MatchTab; label: string; count: number; highlight?: boolean }> = [
    { id: 'recommended', label: t('matches.tabRecommended'), count: recommended.length },
    { id: 'received', label: t('matches.tabReceived'), count: received.length, highlight: received.length > 0 },
    { id: 'sent', label: t('matches.tabSent'), count: sent.length },
    { id: 'mutual', label: t('matches.tabMutual'), count: mutual.length },
    { id: 'shortlisted', label: t('matches.tabShortlisted'), count: shortlisted.length },
  ];

  const activeList =
    activeTab === 'recommended'
      ? recommended
      : activeTab === 'received'
      ? received
      : activeTab === 'sent'
      ? sent
      : activeTab === 'mutual'
      ? mutual
      : shortlisted;

  const emptyMeta: Record<MatchTab, { icon: React.ReactNode; title: string; description: string }> = {
    recommended: {
      icon: <Sparkles className="w-5 h-5" />,
      title: t('matches.emptyRecTitle'),
      description: t('matches.emptyRecDesc'),
    },
    received: {
      icon: <Inbox className="w-5 h-5" />,
      title: t('matches.emptyRecvTitle'),
      description: t('matches.emptyRecvDesc'),
    },
    sent: {
      icon: <Send className="w-5 h-5" />,
      title: t('matches.emptySentTitle'),
      description: t('matches.emptySentDesc'),
    },
    mutual: {
      icon: <Heart className="w-5 h-5" />,
      title: t('matches.emptyMutualTitle'),
      description: t('matches.emptyMutualDesc'),
    },
    shortlisted: {
      icon: <Bookmark className="w-5 h-5" />,
      title: t('matches.emptyShortTitle'),
      description: t('matches.emptyShortDesc'),
    },
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <p className="text-xs tracking-[0.16em] uppercase text-[#D4AF37] font-medium">
          {t('matches.eyebrow')}
        </p>
        <h1 className="font-editorial text-3xl sm:text-4xl text-[#240A0E]">{t('matches.title')}</h1>
      </div>

      {/* 5 Horizontal Tabs */}
      <div
        role="tablist"
        aria-label="Matches categories"
        className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1"
      >
        {tabs.map((tab) => {
          const isSelected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setActiveTab(tab.id)}
              className={`min-h-[44px] px-4 rounded-xl text-xs sm:text-sm font-medium inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                isSelected
                  ? 'bg-[#240A0E] text-white'
                  : 'bg-white text-[#6B4C51] border border-[#F0E2E4] hover:text-[#240A0E]'
              }`}
            >
              <span>{tab.label}</span>
              {tab.highlight && !isSelected ? (
                <NotificationBadge count={tab.count} />
              ) : (
                <span
                  className={`text-xs tabular-nums ${
                    isSelected ? 'text-[#D4AF37]' : 'text-[#6B4C51]'
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Matches List */}
      {activeList.length === 0 ? (
        <EmptyState
          icon={emptyMeta[activeTab].icon}
          title={emptyMeta[activeTab].title}
          description={emptyMeta[activeTab].description}
          actionLabel={t('matches.emptyAction')}
          onAction={onGoDiscover}
        />
      ) : (
        <div className="space-y-4">
          {activeList.map((profile) => (
            <MatchCard
              key={profile.id}
              profile={profile}
              status={interestMap[profile.id] ?? 'none'}
              shortlisted={shortlistIds.includes(profile.id)}
              onOpenProfile={onOpenProfile}
              onAccept={onAcceptInterest}
              onDecline={onDeclineInterest}
              onSendInterest={onSendInterest}
              onOpenChat={onOpenChat}
              onToggleShortlist={onToggleShortlist}
            />
          ))}
        </div>
      )}
    </div>
  );
};
