import React, { useState } from 'react';
import {
  Bell,
  Box,
  Compass,
  Crown,
  Heart,
  Menu,
  MessagesSquare,
  Search,
  ShieldCheck,
  Sparkles,
  UserRound,
  Users,
  X,
} from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import type { TranslationKey } from '../../i18n/translations';
import type { AppNotification, AuthTab, SubView, UserProfile } from '../../types/vowelle';
import { LanguageSwitcherButton } from '../i18n/LanguagePickerModal';
import { BrandCrest, EditorialImage, NotificationBadge } from '../ui/Primitives';

interface LuxuryNavbarProps {
  onOpenSignIn: () => void;
  onStartOnboarding: () => void;
  onEnterDemoApp: () => void;
  onOpenAtelier3D: () => void;
  isSignedInWithGoogle?: boolean;
  userName?: string;
}

export const LuxuryNavbar: React.FC<LuxuryNavbarProps> = ({
  onOpenSignIn,
  onStartOnboarding,
  onEnterDemoApp,
  onOpenAtelier3D,
  isSignedInWithGoogle = false,
  userName,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const { t } = useLanguage();

  return (
    <header className="sticky top-0 z-40 bg-[#FFFDFD]/96 backdrop-blur-md border-b border-[#F0E2E4]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-[68px] flex items-center justify-between gap-3">
        <a href="#top" className="flex items-center gap-3 shrink-0 min-w-0">
          <BrandCrest className="w-10 h-10" />
          <div className="min-w-0">
            <span className="block font-editorial text-xl sm:text-2xl font-semibold tracking-[0.14em] text-[#B8001F] leading-none whitespace-nowrap">
              PARINAY
            </span>
            <span className="hidden xl:block text-[11px] italic text-[#8B4954] mt-0.5 truncate">
              {t('brand.tagline')}
            </span>
          </div>
        </a>

        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-1 text-sm text-[#4D2229]"
        >
          <a
            href="#top"
            className="px-3 py-2 rounded-lg bg-[#F8E8EA] text-[#B8001F] font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            {t('nav.home')}
          </a>
          <a
            href="#discover-preview"
            className="px-3 py-2 rounded-lg hover:bg-[#FAF4F4] hover:text-[#B8001F] transition-colors whitespace-nowrap shrink-0"
          >
            {t('nav.browseMatches')}
          </a>
          <a
            href="#membership-preview"
            className="px-3 py-2 rounded-lg hover:bg-[#FAF4F4] hover:text-[#B8001F] transition-colors whitespace-nowrap shrink-0"
          >
            {t('nav.membership')}
          </a>
          <a
            href="#success-stories"
            className="px-3 py-2 rounded-lg hover:bg-[#FAF4F4] hover:text-[#B8001F] transition-colors whitespace-nowrap shrink-0"
          >
            {t('nav.successStories')}
          </a>
          <button
            type="button"
            onClick={onOpenAtelier3D}
            className="px-3 py-2 rounded-lg hover:bg-[#FAF4F4] text-[#B8001F] font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Box className="w-3.5 h-3.5 text-[#D4AF37]" />
            <span>{t('nav.atelier3d')}</span>
          </button>
        </nav>

        <div className="hidden lg:flex items-center gap-2.5 shrink-0">
          <LanguageSwitcherButton />
          {isSignedInWithGoogle ? (
            <button
              type="button"
              onClick={onEnterDemoApp}
              className="min-h-[44px] px-5 rounded-full bg-[#B8001F] text-[#FFFDFD] text-sm font-medium inline-flex items-center gap-2 hover:bg-[#8F0018] transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
            >
              <Heart className="w-3.5 h-3.5 fill-[#E5C55C] text-[#E5C55C]" />
              <span>{t('nav.continueAs', { name: userName?.split(' ')[0] || 'Member' })}</span>
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={onOpenSignIn}
                className="min-h-[44px] px-3.5 text-sm font-semibold text-[#B8001F] hover:text-[#8F0018] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {t('nav.login')}
              </button>
              <button
                type="button"
                onClick={onStartOnboarding}
                className="min-h-[44px] px-5 rounded-full bg-[#B8001F] text-[#FFFDFD] text-sm font-medium inline-flex items-center gap-2 hover:bg-[#8F0018] transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
              >
                <Heart className="w-3.5 h-3.5 fill-[#E5C55C] text-[#E5C55C]" />
                <span>{t('nav.registerNow')}</span>
              </button>
            </>
          )}
        </div>

        <div className="flex lg:hidden items-center gap-1 shrink-0">
          <LanguageSwitcherButton compact />
          <button
            type="button"
            onClick={isSignedInWithGoogle ? onEnterDemoApp : onOpenSignIn}
            className="min-h-[44px] px-2.5 text-sm font-semibold text-[#B8001F] hover:text-[#8F0018] whitespace-nowrap cursor-pointer"
          >
            {isSignedInWithGoogle ? t('nav.dashboard') : t('nav.login')}
          </button>
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-[#B8001F] hover:bg-[#FAF4F4] cursor-pointer"
          >
            {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="lg:hidden bg-[#FFFDFD] border-b border-[#F0E2E4] px-4 pt-2 pb-5 space-y-1">
          {[
            { href: '#top', label: t('nav.home') },
            { href: '#discover-preview', label: t('nav.browseMatches') },
            { href: '#membership-preview', label: t('nav.membership') },
            { href: '#success-stories', label: t('nav.successStories') },
          ].map((item) => (
            <a
              key={item.href}
              href={item.href}
              onClick={() => setMenuOpen(false)}
              className="flex items-center min-h-[44px] px-3 rounded-lg text-sm font-medium text-[#240A0E] hover:bg-[#FAF4F4]"
            >
              {item.label}
            </a>
          ))}
          <button
            type="button"
            onClick={() => {
              setMenuOpen(false);
              onOpenAtelier3D();
            }}
            className="w-full flex items-center gap-2 min-h-[44px] px-3 rounded-lg text-sm font-semibold text-[#B8001F] hover:bg-[#FAF4F4] cursor-pointer"
          >
            <Box className="w-4 h-4 text-[#D4AF37]" />
            <span>{t('nav.atelier3d')}</span>
          </button>
          <div className="pt-3 mt-2 border-t border-[#F0E2E4] flex flex-col gap-2.5">
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onStartOnboarding();
              }}
              className="w-full min-h-[44px] rounded-full bg-[#B8001F] text-[#FFFDFD] text-sm font-medium inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Heart className="w-3.5 h-3.5 fill-[#E5C55C] text-[#E5C55C]" />
              <span>{t('nav.registerNow')}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onEnterDemoApp();
              }}
              className="w-full min-h-[44px] rounded-full border border-[#F0E2E4] bg-white text-[#B8001F] text-sm font-medium cursor-pointer"
            >
              {t('nav.browseDemoMatches')}
            </button>
          </div>
        </div>
      )}
    </header>
  );
};

interface MobileBottomNavProps {
  activeTab: AuthTab;
  onSelectTab: (tab: AuthTab) => void;
  matchesBadge: number;
  chatsBadge: number;
}

const PRIMARY_TABS: Array<{
  id: AuthTab;
  labelKey: TranslationKey;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'discover', labelKey: 'tab.discover', icon: Compass },
  { id: 'search', labelKey: 'tab.search', icon: Search },
  { id: 'matches', labelKey: 'tab.matches', icon: Heart },
  { id: 'chats', labelKey: 'tab.chats', icon: MessagesSquare },
  { id: 'profile', labelKey: 'tab.profile', icon: UserRound },
];

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  activeTab,
  onSelectTab,
  matchesBadge,
  chatsBadge,
}) => {
  const { t } = useLanguage();
  return (
    <nav
      aria-label="Mobile primary navigation"
      data-testid="mobile-bottom-nav"
      className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#FFFDFD]/96 backdrop-blur-md border-t border-[#F0E2E4] shadow-[0_-4px_20px_rgba(43,18,20,0.06)] pb-safe"
    >
      <div className="grid grid-cols-5 h-[60px] max-w-xl mx-auto px-1">
        {PRIMARY_TABS.map((tab) => {
          const Icon = tab.icon;
          const label = t(tab.labelKey);
          const isActive = activeTab === tab.id;
          const badgeCount =
            tab.id === 'matches' ? matchesBadge : tab.id === 'chats' ? chatsBadge : 0;

          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectTab(tab.id)}
              aria-current={isActive ? 'page' : undefined}
              aria-label={label}
              className={`relative flex flex-col items-center justify-center min-h-[44px] min-w-[44px] rounded-xl transition-colors cursor-pointer ${
                isActive ? 'text-[#B8001F]' : 'text-[#6B4C51] hover:text-[#240A0E]'
              }`}
            >
              <span
                className={`absolute top-0.5 h-[2.5px] rounded-full bg-[#D4AF37] transition-all duration-200 ${
                  isActive ? 'w-7 opacity-100' : 'w-0 opacity-0'
                }`}
              />
              <span className="relative flex items-center justify-center">
                <Icon className={`w-5 h-5 ${isActive ? 'stroke-[2.2]' : 'stroke-[1.75]'}`} />
                {badgeCount > 0 && (
                  <NotificationBadge
                    count={badgeCount}
                    className="absolute -top-1.5 -right-2.5 scale-90"
                  />
                )}
              </span>
              <span
                className={`text-[10px] leading-none mt-1 whitespace-nowrap ${
                  isActive ? 'font-semibold text-[#B8001F]' : 'font-medium text-[#6B4C51]'
                }`}
              >
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};

interface DesktopSidebarProps {
  activeTab: AuthTab;
  subView: SubView;
  user: UserProfile;
  canAccessAdmin?: boolean;
  matchesBadge: number;
  chatsBadge: number;
  onSelectTab: (tab: AuthTab) => void;
  onOpenSubView: (view: SubView) => void;
  onOpenAtelier3D: () => void;
  onGoLanding: () => void;
}

export const DesktopSidebar: React.FC<DesktopSidebarProps> = ({
  activeTab,
  subView,
  user,
  canAccessAdmin = false,
  matchesBadge,
  chatsBadge,
  onSelectTab,
  onOpenSubView,
  onOpenAtelier3D,
  onGoLanding,
}) => {
  const { t } = useLanguage();
  return (
    <aside
      aria-label="Desktop primary navigation"
      className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 lg:left-0 bg-[#FFFDFD] border-r border-[#F0E2E4] z-30"
    >
      <div className="px-5 h-16 flex items-center gap-2.5 border-b border-[#F0E2E4] bg-[#FFFDFD]">
        <BrandCrest className="w-8 h-8" />
        <button
          type="button"
          onClick={onGoLanding}
          className="font-editorial text-xl font-semibold tracking-[0.16em] text-[#B8001F] cursor-pointer whitespace-nowrap"
        >
          PARINAY
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-5 space-y-6">
        <nav aria-label="Main sections" className="space-y-1">
          {PRIMARY_TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = subView.kind === 'none' && activeTab === tab.id;
            const badgeCount =
              tab.id === 'matches' ? matchesBadge : tab.id === 'chats' ? chatsBadge : 0;

            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectTab(tab.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`w-full flex items-center justify-between min-h-[44px] px-3.5 rounded-xl text-sm transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#FFFDFD] text-[#B8001F] font-semibold border border-[#F0E2E4]'
                    : 'text-[#240A0E]/80 hover:bg-[#FFFDFD] hover:text-[#B8001F] font-medium'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="w-[18px] h-[18px] shrink-0" />
                  <span className="whitespace-nowrap">{t(tab.labelKey)}</span>
                </span>
                {badgeCount > 0 && <NotificationBadge count={badgeCount} />}
              </button>
            );
          })}
        </nav>

        <div className="pt-4 border-t border-[#F0E2E4]">
          <p className="px-3.5 pb-2 text-xs text-[#6B4C51]">{t('sidebar.privateServices')}</p>
          <div className="space-y-1">
            <button
              type="button"
              onClick={() => onOpenSubView({ kind: 'ai-assistant' })}
              aria-current={subView.kind === 'ai-assistant' ? 'page' : undefined}
              className={`w-full flex items-center gap-3 min-h-[44px] px-3.5 rounded-xl text-sm transition-colors cursor-pointer ${
                subView.kind === 'ai-assistant'
                  ? 'bg-[#FFFDFD] text-[#B8001F] font-semibold border border-[#F0E2E4]'
                  : 'text-[#240A0E]/80 hover:bg-[#FFFDFD] hover:text-[#B8001F] font-medium'
              }`}
            >
              <Sparkles className="w-[18px] h-[18px] text-[#D4AF37] shrink-0" />
              <span className="whitespace-nowrap">{t('sidebar.aiAssistant')}</span>
            </button>

            <button
              type="button"
              onClick={() => onOpenSubView({ kind: 'family-connect' })}
              aria-current={subView.kind === 'family-connect' ? 'page' : undefined}
              className={`w-full flex items-center gap-3 min-h-[44px] px-3.5 rounded-xl text-sm transition-colors cursor-pointer ${
                subView.kind === 'family-connect'
                  ? 'bg-[#FFFDFD] text-[#B8001F] font-semibold border border-[#F0E2E4]'
                  : 'text-[#240A0E]/80 hover:bg-[#FFFDFD] hover:text-[#B8001F] font-medium'
              }`}
            >
              <Users className="w-[18px] h-[18px] text-[#D4AF37] shrink-0" />
              <span className="whitespace-nowrap">{t('sidebar.familyConnect')}</span>
            </button>

            <button
              type="button"
              onClick={() => onOpenSubView({ kind: 'membership' })}
              aria-current={subView.kind === 'membership' ? 'page' : undefined}
              className={`w-full flex items-center gap-3 min-h-[44px] px-3.5 rounded-xl text-sm transition-colors cursor-pointer ${
                subView.kind === 'membership'
                  ? 'bg-[#FFFDFD] text-[#B8001F] font-semibold border border-[#F0E2E4]'
                  : 'text-[#240A0E]/80 hover:bg-[#FFFDFD] hover:text-[#B8001F] font-medium'
              }`}
            >
              <Crown className="w-[18px] h-[18px] text-[#D4AF37] shrink-0" />
              <span className="whitespace-nowrap">{t('sidebar.membership')}</span>
            </button>

            <button
              type="button"
              onClick={onOpenAtelier3D}
              className="w-full flex items-center gap-3 min-h-[44px] px-3.5 rounded-xl text-sm text-[#240A0E]/80 hover:bg-[#FFFDFD] hover:text-[#B8001F] font-medium transition-colors cursor-pointer"
            >
              <Box className="w-[18px] h-[18px] text-[#D4AF37] shrink-0" />
              <span className="whitespace-nowrap">{t('sidebar.atelier3d')}</span>
            </button>

            {canAccessAdmin && (
              <button
                type="button"
                data-testid="nav-admin-console"
                onClick={() => onOpenSubView({ kind: 'admin' })}
                aria-current={subView.kind === 'admin' ? 'page' : undefined}
                className={`w-full flex items-center gap-3 min-h-[44px] px-3.5 rounded-xl text-sm transition-colors cursor-pointer ${
                  subView.kind === 'admin'
                    ? 'bg-[#1E1B18] text-[#E5C55C] font-semibold border border-[#C5A059]'
                    : 'text-[#8C1C30] hover:bg-[#FAF4F4] font-semibold'
                }`}
              >
                <ShieldCheck className="w-[18px] h-[18px] shrink-0" />
                <span className="whitespace-nowrap">{t('sidebar.adminConsole')}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="p-4 border-t border-[#F0E2E4] bg-[#FFFDFD]/70">
        <button
          type="button"
          onClick={() => onSelectTab('profile')}
          className="w-full flex items-center gap-3 p-2 rounded-xl hover:bg-white transition-colors text-left cursor-pointer"
        >
          <div className="w-10 h-10 rounded-full overflow-hidden border border-[#D4AF37]/50 shrink-0">
            <EditorialImage
              src={user.photoUrl}
              alt={user.name}
              monogram={user.name.slice(0, 2).toUpperCase()}
            />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-[#240A0E] truncate">{user.name}</p>
            <p className="text-xs text-[#6B4C51] capitalize truncate">
              {user.membershipTier} · {user.city || 'Complete profile'}
            </p>
          </div>
        </button>
      </div>
    </aside>
  );
};

interface AuthenticatedTopBarProps {
  user: UserProfile;
  canAccessAdmin?: boolean;
  notifications: AppNotification[];
  onMarkAllRead: () => void;
  onSelectNotification: (notif: AppNotification) => void;
  onOpenProfile: () => void;
  onOpenAdmin?: () => void;
  onGoLanding: () => void;
}

export const AuthenticatedTopBar: React.FC<AuthenticatedTopBarProps> = ({
  user,
  canAccessAdmin = false,
  notifications,
  onMarkAllRead,
  onSelectNotification,
  onOpenProfile,
  onOpenAdmin,
  onGoLanding,
}) => {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const unreadCount = notifications.filter((n) => !n.read).length;
  const { t } = useLanguage();

  return (
    <header className="sticky top-0 z-30 h-14 lg:h-16 bg-[#FFFDFD]/95 backdrop-blur-md border-b border-[#F0E2E4]">
      <div className="h-full max-w-6xl mx-auto px-4 sm:px-6 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onGoLanding}
          className="lg:hidden flex items-center gap-2 font-editorial text-lg font-semibold tracking-[0.16em] text-[#B8001F] whitespace-nowrap cursor-pointer"
        >
          <BrandCrest className="w-7 h-7" />
          <span>PARINAY</span>
        </button>

        <div className="hidden lg:flex items-center gap-2 text-xs text-[#6B4C51]">
          <span className="font-medium text-[#B8001F]">{t('topbar.registry')}</span>
          <span aria-hidden="true">·</span>
          <span>
            {user.city ? `${user.city}, ${user.country}` : 'Global Member Dossier'}
          </span>
        </div>

        <div className="relative flex items-center gap-1.5">
          {canAccessAdmin && onOpenAdmin && (
            <button
              type="button"
              data-testid="topbar-admin-console"
              onClick={onOpenAdmin}
              className="min-h-[36px] px-2.5 sm:px-3 rounded-full bg-[#1E1B18] text-[#E5C55C] border border-[#C5A059]/70 text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#332E29] transition-colors cursor-pointer whitespace-nowrap"
            >
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              <span>{t('topbar.admin')}</span>
            </button>
          )}

          <LanguageSwitcherButton compact />

          <button
            type="button"
            onClick={() => setDropdownOpen((prev) => !prev)}
            aria-label={`${t('topbar.notifications')} (${unreadCount})`}
            aria-expanded={dropdownOpen}
            className="relative min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full text-[#B8001F] hover:bg-[#FAF4F4] transition-colors cursor-pointer"
          >
            <Bell className="w-[19px] h-[19px]" />
            {unreadCount > 0 && (
              <NotificationBadge count={unreadCount} className="absolute top-1.5 right-1.5 scale-90" />
            )}
          </button>

          <button
            type="button"
            onClick={onOpenProfile}
            aria-label="Open my profile"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full cursor-pointer"
          >
            <div className="w-8 h-8 rounded-full overflow-hidden border border-[#D4AF37]">
              <EditorialImage
                src={user.photoUrl}
                alt={user.name}
                monogram={user.name.slice(0, 2).toUpperCase()}
              />
            </div>
          </button>

          {dropdownOpen && (
            <>
              <div
                className="fixed inset-0 z-40"
                onClick={() => setDropdownOpen(false)}
                aria-hidden="true"
              />
              <div className="absolute right-0 top-12 z-50 w-[min(92vw,360px)] bg-white border border-[#F0E2E4] rounded-2xl shadow-lg overflow-hidden">
                <div className="flex items-center justify-between px-4 py-3 border-b border-[#F0E2E4] bg-[#FFFDFD]">
                  <span className="font-editorial text-base text-[#B8001F]">
                    {t('topbar.notifications')}
                  </span>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={onMarkAllRead}
                      className="text-xs font-medium text-[#B8001F] hover:underline cursor-pointer"
                    >
                      {t('topbar.markAllRead')}
                    </button>
                  )}
                </div>
                <div className="divide-y divide-[#F0E2E4] max-h-80 overflow-y-auto">
                  {notifications.length === 0 ? (
                    <div
                      className="px-4 py-8 text-center space-y-1.5"
                      data-testid="notifications-empty-state"
                    >
                      <Bell className="w-5 h-5 text-[#D4AF37] mx-auto" aria-hidden="true" />
                      <p className="text-sm font-medium text-[#240A0E]">All caught up</p>
                      <p className="text-xs text-[#6B4C51]">
                        New interests, messages, and family introductions will appear here.
                      </p>
                    </div>
                  ) : (
                    notifications.map((notif) => (
                      <button
                        key={notif.id}
                        type="button"
                        onClick={() => {
                          setDropdownOpen(false);
                          onSelectNotification(notif);
                        }}
                        className={`w-full text-left px-4 py-3.5 hover:bg-[#FFFDFD] transition-colors cursor-pointer ${
                          notif.read ? 'bg-white' : 'bg-[#FFFDFD]/70'
                        }`}
                      >
                        <div className="flex items-baseline justify-between gap-2">
                          <p className="text-sm font-medium text-[#240A0E]">{notif.title}</p>
                          <span className="text-[11px] text-[#6B4C51] shrink-0">
                            {notif.timestamp}
                          </span>
                        </div>
                        <p className="text-xs text-[#6B4C51] mt-1 leading-relaxed">{notif.body}</p>
                      </button>
                    ))
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
};
