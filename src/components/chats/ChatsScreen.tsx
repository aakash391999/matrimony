import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  MessagesSquare,
  Mic,
  Paperclip,
  Send,
  ShieldCheck,
  Sparkles,
  Video,
} from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import type { ChatConversation, Profile } from '../../types/vowelle';
import { EditorialImage, EmptyState, Modal, NotificationBadge } from '../ui/Primitives';

interface ChatsScreenProps {
  conversations: ChatConversation[];
  profiles: Profile[];
  selectedProfileId: string | null;
  onSelectConversation: (profileId: string | null) => void;
  onSendMessage: (
    profileId: string,
    payload: {
      text: string;
      type?: 'text' | 'voice' | 'attachment';
      attachmentName?: string;
      voiceDuration?: string;
    }
  ) => void;
  onOpenProfile: (profileId: string) => void;
  onGoMatches: () => void;
}

export const ChatsScreen: React.FC<ChatsScreenProps> = ({
  conversations,
  profiles,
  selectedProfileId,
  onSelectConversation,
  onSendMessage,
  onOpenProfile,
  onGoMatches,
}) => {
  const { t } = useLanguage();
  const [draftText, setDraftText] = useState('');
  const [mediaModal, setMediaModal] = useState<'attachment' | 'voice' | 'video' | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const visibleConversations = conversations.filter((conv) =>
    profiles.some((p) => p.id === conv.profileId)
  );
  const activeConversation =
    visibleConversations.find((c) => c.profileId === selectedProfileId) ??
    conversations.find((c) => c.profileId === selectedProfileId) ??
    null;
  const activeProfile = activeConversation
    ? profiles.find((p) => p.id === activeConversation.profileId) ?? null
    : null;

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeConversation?.messages.length]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeConversation || !activeProfile || !draftText.trim()) return;
    onSendMessage(activeConversation.profileId, { text: draftText.trim(), type: 'text' });
    setDraftText('');
  };

  if (visibleConversations.length === 0) {
    const hasHiddenConversations = conversations.length > 0;
    return (
      <div className="space-y-6">
        <div className="space-y-1">
          <p className="text-xs tracking-[0.16em] uppercase text-[#D4AF37] font-medium">
            {t('chats.eyebrow')}
          </p>
          <h1 className="font-editorial text-3xl sm:text-4xl text-[#240A0E]">{t('chats.title')}</h1>
        </div>
        <EmptyState
          icon={<MessagesSquare className="w-5 h-5" />}
          title={hasHiddenConversations ? 'No available conversations' : t('chats.emptyTitle')}
          description={
            hasHiddenConversations
              ? 'Conversations with blocked or unavailable member profiles are hidden.'
              : t('chats.emptyDesc')
          }
          actionLabel={t('chats.emptyAction')}
          onAction={onGoMatches}
        />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header hidden on mobile when inside full-screen chat thread */}
      <div className={activeConversation ? 'hidden lg:block space-y-1' : 'space-y-1'}>
        <p className="text-xs tracking-[0.16em] uppercase text-[#D4AF37] font-medium">
          {t('chats.eyebrow')}
        </p>
        <h1 className="font-editorial text-3xl sm:text-4xl text-[#240A0E]">{t('chats.title')}</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Conversation List */}
        <section
          aria-label="Conversation list"
          className={`${
            activeConversation ? 'hidden lg:flex' : 'flex'
          } lg:col-span-5 xl:col-span-4 flex-col bg-white border border-[#F0E2E4] rounded-2xl overflow-hidden`}
        >
          <div className="px-4 py-3 border-b border-[#F0E2E4] bg-[#FFFDFD]/70 text-xs text-[#6B4C51]">
            {t('chats.mutualHeader', {
              count: visibleConversations.length,
              label: visibleConversations.length === 1 ? t('chats.connection') : t('chats.connections'),
            })}
          </div>

          <div className="divide-y divide-[#F0E2E4]">
            {visibleConversations.map((conv) => {
              const profile = profiles.find((p) => p.id === conv.profileId);
              if (!profile) return null;
              const lastMsg = conv.messages[conv.messages.length - 1];
              const isSelected = selectedProfileId === conv.profileId;

              return (
                <button
                  key={conv.id}
                  type="button"
                  onClick={() => onSelectConversation(conv.profileId)}
                  className={`w-full text-left p-4 flex items-center gap-3.5 transition-colors cursor-pointer ${
                    isSelected ? 'bg-[#FFFDFD]' : 'bg-white hover:bg-[#FFFDFD]/60'
                  }`}
                >
                  <div className="relative w-12 h-12 rounded-full overflow-hidden border border-[#F0E2E4] shrink-0">
                    <EditorialImage
                      src={profile.gallery[0]?.src}
                      alt={profile.name}
                      monogram={profile.monogram}
                    />
                    {conv.isOnline && (
                      <span
                        title="Online"
                        className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-[#D4AF37] border-2 border-white"
                      />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="text-sm font-semibold text-[#240A0E] truncate">
                        {profile.name}
                      </p>
                      <span className="text-[11px] text-[#6B4C51] shrink-0">
                        {lastMsg?.timestamp.split('·').pop()?.trim() ?? ''}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 mt-0.5">
                      <p className="text-xs text-[#6B4C51] truncate">
                        {lastMsg?.text ?? conv.conciergeNote ?? t('chats.startPrompt')}
                      </p>
                      {conv.unreadCount > 0 && <NotificationBadge count={conv.unreadCount} />}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Chat Thread (Full-screen overlay on mobile, right panel on desktop) */}
        <section
          aria-label="Active conversation"
          className={`${
            activeConversation
              ? 'fixed inset-0 z-50 lg:static lg:z-auto flex'
              : 'hidden lg:flex'
          } lg:col-span-7 xl:col-span-8 flex-col bg-white lg:border border-[#F0E2E4] lg:rounded-2xl overflow-hidden lg:min-h-[580px] lg:max-h-[72vh]`}
        >
          {activeConversation && activeProfile ? (
            <>
              {/* Chat Header */}
              <div className="px-3 sm:px-5 h-16 border-b border-[#F0E2E4] bg-[#FFFDFD] flex items-center justify-between gap-3 shrink-0">
                <div className="flex items-center gap-2.5 min-w-0">
                  <button
                    type="button"
                    onClick={() => onSelectConversation(null)}
                    aria-label="Back to conversations"
                    className="lg:hidden min-h-[44px] min-w-[44px] -ml-1 flex items-center justify-center rounded-full text-[#240A0E] hover:bg-[#FAF4F4] cursor-pointer"
                  >
                    <ArrowLeft className="w-5 h-5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onOpenProfile(activeProfile.id)}
                    className="flex items-center gap-3 min-w-0 text-left cursor-pointer"
                  >
                    <div className="w-10 h-10 rounded-full overflow-hidden border border-[#F0E2E4] shrink-0">
                      <EditorialImage
                        src={activeProfile.gallery[0]?.src}
                        alt={activeProfile.name}
                        monogram={activeProfile.monogram}
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#240A0E] truncate">
                        {activeProfile.name}
                      </p>
                      <p className="text-xs text-[#6B4C51] truncate">
                        {activeConversation.isOnline ? t('chats.onlineNow') : activeProfile.lastActiveLabel}{' '}
                        · {activeProfile.city}
                      </p>
                    </div>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setMediaModal('video')}
                  aria-label={`Schedule video call with ${activeProfile.name}`}
                  className="min-h-[44px] min-w-[44px] px-3 rounded-xl border border-[#F0E2E4] bg-white text-[#240A0E] hover:border-[#D4AF37] inline-flex items-center justify-center gap-2 text-xs font-medium cursor-pointer shrink-0"
                >
                  <Video className="w-4 h-4 text-[#B8001F]" />
                  <span className="hidden sm:inline">{t('chats.videoCall')}</span>
                </button>
              </div>

              {/* Messages Feed */}
              <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 space-y-4 bg-[#FFFDFD]/40">
                <div className="text-center py-2">
                  <p className="inline-flex items-center gap-1.5 text-[11px] text-[#6B4C51]">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#D4AF37]" />
                    {t('chats.demoDisclaimer')}
                  </p>
                </div>

                {activeConversation.messages.map((msg) => {
                  const isMe = msg.senderId === 'me';
                  const isConciergeIntro =
                    msg.type === 'intro' ||
                    (msg.senderId !== 'me' && msg.senderId !== activeProfile.id);

                  if (isConciergeIntro) {
                    return (
                      <div
                        key={msg.id}
                        data-testid="concierge-intro-message"
                        className="flex flex-col items-center my-2"
                      >
                        <div className="max-w-[90%] sm:max-w-[80%] px-4 py-3.5 rounded-2xl bg-[#FAF4F4] border border-[#D4AF37]/45 text-center space-y-1 shadow-xs">
                          <p className="inline-flex items-center justify-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#B8001F]">
                            <Sparkles className="w-3.5 h-3.5 text-[#D4AF37]" aria-hidden="true" />
                            <span>PARINAY Concierge Introduction</span>
                          </p>
                          <p className="text-sm text-[#240A0E] leading-relaxed">{msg.text}</p>
                        </div>
                        <span className="text-[10px] text-[#6B4C51] mt-1">{msg.timestamp}</span>
                      </div>
                    );
                  }

                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                    >
                      <div
                        className={`max-w-[82%] sm:max-w-[72%] px-4 py-3 rounded-2xl text-sm leading-relaxed ${
                          isMe
                            ? 'bg-[#240A0E] text-[#FFFDFD] rounded-br-sm'
                            : 'bg-white text-[#240A0E] border border-[#F0E2E4] rounded-bl-sm'
                        }`}
                      >
                        {msg.type === 'voice' && (
                          <p className="text-xs font-medium text-[#D4AF37] mb-1">
                            {t('chats.voiceNote')} · {msg.voiceDuration ?? '0:24'}
                          </p>
                        )}
                        {msg.type === 'attachment' && (
                          <p className="text-xs font-medium text-[#D4AF37] mb-1">
                            {t('chats.sharedFile')} · {msg.attachmentName}
                          </p>
                        )}
                        <p>{msg.text}</p>
                      </div>
                      <span className="text-[10px] text-[#6B4C51] mt-1 px-1">{msg.timestamp}</span>
                    </div>
                  );
                })}
                <div ref={messagesEndRef} />
              </div>

              {/* Input Composer */}
              <form
                onSubmit={handleSubmit}
                className="p-3 sm:p-4 border-t border-[#F0E2E4] bg-white flex items-center gap-2 pb-safe"
              >
                <button
                  type="button"
                  onClick={() => setMediaModal('attachment')}
                  aria-label="Share attachment"
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#6B4C51] hover:text-[#240A0E] hover:bg-[#FFFDFD] cursor-pointer shrink-0"
                >
                  <Paperclip className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={() => setMediaModal('voice')}
                  aria-label="Send voice note"
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#6B4C51] hover:text-[#240A0E] hover:bg-[#FFFDFD] cursor-pointer shrink-0"
                >
                  <Mic className="w-5 h-5" />
                </button>

                <label htmlFor="chat-message-input" className="sr-only">
                  Write a message to {activeProfile.name}
                </label>
                <input
                  id="chat-message-input"
                  type="text"
                  value={draftText}
                  onChange={(e) => setDraftText(e.target.value)}
                  placeholder={t('chats.composerPlaceholder', { name: activeProfile.name.split(' ')[0] })}
                  className="flex-1 min-w-0 min-h-[44px] px-4 rounded-xl bg-[#FFFDFD] border border-[#F0E2E4] text-sm text-[#240A0E] placeholder:text-[#6B4C51]/70"
                />

                <button
                  type="submit"
                  disabled={!draftText.trim()}
                  aria-label="Send message"
                  className="min-h-[44px] min-w-[44px] px-4 rounded-xl bg-[#B8001F] text-white inline-flex items-center justify-center gap-1.5 text-sm font-medium hover:bg-[#8F0018] disabled:opacity-40 transition-colors cursor-pointer shrink-0"
                >
                  <Send className="w-4 h-4" />
                  <span className="hidden sm:inline">{t('chats.send')}</span>
                </button>
              </form>
            </>
          ) : activeConversation ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-8 space-y-4">
              <MessagesSquare className="w-8 h-8 text-[#D4AF37]" />
              <div className="space-y-1">
                <h2 className="font-editorial text-xl text-[#240A0E]">Profile Unavailable</h2>
                <p className="text-sm text-[#6B4C51] max-w-sm">
                  This member profile is currently unavailable or blocked.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onSelectConversation(null)}
                className="min-h-[44px] px-5 rounded-xl border border-[#F0E2E4] bg-white text-sm font-medium text-[#240A0E] hover:bg-[#FAF4F4] cursor-pointer"
              >
                Back to Conversations
              </button>
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
              <MessagesSquare className="w-8 h-8 text-[#D4AF37] mb-3" />
              <h2 className="font-editorial text-xl text-[#240A0E]">{t('chats.title')}</h2>
              <p className="text-sm text-[#6B4C51] mt-1 max-w-sm">
                {t('chats.selectPrompt')}
              </p>
            </div>
          )}
        </section>
      </div>

      {/* Attachment / Voice / Video Prototype Modals */}
      <Modal
        open={mediaModal === 'attachment'}
        onClose={() => setMediaModal(null)}
        title={t('chats.attachTitle')}
        maxWidthClass="max-w-md"
      >
        <div className="space-y-3">
          <p className="text-sm text-[#6B4C51]">
            {t('chats.attachDesc')}
          </p>
          {[
            { name: t('chats.attachSample'), text: 'Shared a brief family introduction note.' },
            { name: 'London_Exhibition_Invitation.jpg', text: 'Shared an invitation to the Kensington gallery opening.' },
          ].map((item) => (
            <button
              key={item.name}
              type="button"
              onClick={() => {
                if (activeConversation) {
                  onSendMessage(activeConversation.profileId, {
                    text: item.text,
                    type: 'attachment',
                    attachmentName: item.name,
                  });
                }
                setMediaModal(null);
              }}
              className="w-full min-h-[52px] px-4 py-3 rounded-xl border border-[#F0E2E4] bg-white hover:border-[#D4AF37] text-left cursor-pointer"
            >
              <p className="text-sm font-medium text-[#240A0E]">{item.name}</p>
              <p className="text-xs text-[#6B4C51]">{item.text}</p>
            </button>
          ))}
        </div>
      </Modal>

      <Modal
        open={mediaModal === 'voice'}
        onClose={() => setMediaModal(null)}
        title={t('chats.voiceTitle')}
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4">
          <p className="text-sm text-[#6B4C51]">
            {t('chats.voiceDesc')}
          </p>
          <button
            type="button"
            onClick={() => {
              if (activeConversation) {
                onSendMessage(activeConversation.profileId, {
                  text: '“Looking forward to speaking with you this weekend — warm regards!”',
                  type: 'voice',
                  voiceDuration: '0:18',
                });
              }
              setMediaModal(null);
            }}
            className="w-full min-h-[46px] rounded-xl bg-[#240A0E] text-white text-sm font-medium hover:bg-[#3D1119] cursor-pointer"
          >
            {t('chats.voiceSample')}
          </button>
        </div>
      </Modal>

      <Modal
        open={mediaModal === 'video'}
        onClose={() => setMediaModal(null)}
        title={t('chats.videoTitle')}
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4">
          <p className="text-sm text-[#6B4C51] leading-relaxed">
            {t('chats.videoDesc')}
          </p>
          <button
            type="button"
            onClick={() => {
              if (activeConversation) {
                onSendMessage(activeConversation.profileId, {
                  text: 'Proposed a 20-minute private PARINAY video introduction for Sunday afternoon.',
                  type: 'text',
                });
              }
              setMediaModal(null);
            }}
            className="w-full min-h-[46px] rounded-xl bg-[#B8001F] text-white text-sm font-medium hover:bg-[#8F0018] cursor-pointer"
          >
            {t('chats.videoBtn')}
          </button>
        </div>
      </Modal>
    </div>
  );
};
