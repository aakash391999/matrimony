import React, { useId, useState } from 'react';
import {
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  Heart,
  Lock,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import type { GalleryItem, InterestStatus, ToastItem } from '../../types/vowelle';

export const GoogleMark: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
    <path
      fill="#4285F4"
      d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
    />
    <path
      fill="#FBBC05"
      d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
    />
    <path
      fill="#EA4335"
      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
    />
  </svg>
);

export const BrandCrest: React.FC<{ className?: string }> = ({ className = 'w-10 h-10' }) => {
  const uid = useId().replace(/:/g, '');
  const goldId = `parinay-gold-${uid}`;
  const crimsonId = `parinay-crimson-${uid}`;

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={goldId} x1="6" y1="6" x2="58" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FBF0D1" />
          <stop offset="45%" stopColor="#D4AF37" />
          <stop offset="100%" stopColor="#8C6B14" />
        </linearGradient>
        <radialGradient id={crimsonId} cx="35%" cy="30%" r="72%">
          <stop offset="0%" stopColor="#CC0024" />
          <stop offset="65%" stopColor="#B8001F" />
          <stop offset="100%" stopColor="#660011" />
        </radialGradient>
      </defs>

      {/* Outer 22K gold seal & royal crimson enamel field */}
      <circle cx="32" cy="32" r="30.5" fill={`url(#${goldId})`} />
      <circle cx="32" cy="32" r="27.5" fill={`url(#${crimsonId})`} />
      <circle
        cx="32"
        cy="32"
        r="24.2"
        stroke={`url(#${goldId})`}
        strokeWidth="1.15"
        strokeOpacity="0.85"
      />

      {/* Subtle 8-point auspicious lotus mandala perimeter dots */}
      <circle cx="32" cy="7.8" r="1.3" fill="#FBF0D1" />
      <circle cx="32" cy="56.2" r="1.3" fill="#FBF0D1" />
      <circle cx="7.8" cy="32" r="1.3" fill="#FBF0D1" />
      <circle cx="56.2" cy="32" r="1.3" fill="#FBF0D1" />
      <circle cx="14.9" cy="14.9" r="1.1" fill="#D4AF37" />
      <circle cx="49.1" cy="14.9" r="1.1" fill="#D4AF37" />
      <circle cx="14.9" cy="49.1" r="1.1" fill="#D4AF37" />
      <circle cx="49.1" cy="49.1" r="1.1" fill="#D4AF37" />

      {/* Crown Padma (Lotus) triad above the sacred knot */}
      <path
        d="M32 13.5 C34.8 18.2 34.4 22.2 32 24.8 C29.6 22.2 29.2 18.2 32 13.5 Z"
        fill={`url(#${goldId})`}
      />
      <path
        d="M24.2 18.4 C27.8 19.6 29.8 22.4 30.2 25 C26.8 24.4 24.8 21.8 24.2 18.4 Z"
        fill={`url(#${goldId})`}
      />
      <path
        d="M39.8 18.4 C36.2 19.6 34.2 22.4 33.8 25 C37.2 24.4 39.2 21.8 39.8 18.4 Z"
        fill={`url(#${goldId})`}
      />

      {/* Sacred interlocking Gathbandhan knot */}
      <path
        d="M27.2 29 C22.3 29 18.8 32.7 18.8 37.3 C18.8 42.2 22.7 45.6 27.5 45.6 C31.2 45.6 33.4 43 35 39.5 L36.8 35.6 C38 33 40.4 32 42.6 33.3 C44.5 34.4 45.2 36.8 44.5 39.2 C43.7 42.1 40.8 44 37.5 44"
        stroke={`url(#${goldId})`}
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M36.8 29 C41.7 29 45.2 32.7 45.2 37.3 C45.2 42.2 41.3 45.6 36.5 45.6 C32.8 45.6 30.6 43 29 39.5 L27.2 35.6 C26 33 23.6 32 21.4 33.3 C19.5 34.4 18.8 36.8 19.5 39.2 C20.3 42.1 23.2 44 26.5 44"
        stroke={`url(#${goldId})`}
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Central sacred Bindu */}
      <circle cx="32" cy="48.8" r="1.8" fill="#FBF0D1" />
    </svg>
  );
};

interface EditorialImageProps {
  src?: string;
  alt: string;
  monogram?: string;
  subtitle?: string;
  className?: string;
  isPrivate?: boolean;
  compact?: boolean;
}

export const EditorialImage: React.FC<EditorialImageProps> = ({
  src,
  alt,
  monogram = 'V',
  subtitle,
  className = '',
  isPrivate = false,
  compact = false,
}) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed || isPrivate) {
    if (compact) {
      return (
        <div
          role="img"
          aria-label={alt}
          className={`relative flex flex-col items-center justify-center bg-[#FAF4F4] text-[#240A0E] select-none overflow-hidden w-full h-full ${className}`}
        >
          {isPrivate && <Lock className="w-3 h-3 text-[#B8001F] mb-0.5" aria-hidden="true" />}
          <span className="font-editorial text-xs tracking-wide text-[#240A0E]">{monogram}</span>
        </div>
      );
    }

    return (
      <div
        role="img"
        aria-label={alt}
        className={`relative flex flex-col items-center justify-center bg-[#FAF4F4] text-[#240A0E] select-none overflow-hidden ${className}`}
      >
        <div className="absolute inset-4 border border-[#D4AF37]/35 pointer-events-none" />
        <div className="flex flex-col items-center gap-2 px-6 text-center z-10">
          {isPrivate ? (
            <Lock className="w-5 h-5 text-[#B8001F]" aria-hidden="true" />
          ) : (
            <span className="text-[11px] tracking-[0.22em] uppercase text-[#D4AF37]">PARINAY</span>
          )}
          <span className="font-editorial text-3xl sm:text-4xl tracking-wide text-[#240A0E]">
            {monogram}
          </span>
          {subtitle && (
            <span className="text-xs text-[#6B4C51] max-w-[200px] leading-relaxed">{subtitle}</span>
          )}
        </div>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`object-cover object-top w-full h-full ${className}`}
      loading="lazy"
    />
  );
};

export const VerificationBadge: React.FC<{
  label?: string;
  compact?: boolean;
}> = ({ label, compact = false }) => {
  const { t } = useLanguage();
  const verifiedText = t('primitives.verified');
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B8001F] whitespace-nowrap shrink-0">
      <ShieldCheck className="w-3.5 h-3.5 text-[#1F7A52] shrink-0" aria-hidden="true" />
      <span>{compact ? verifiedText : (label ?? verifiedText)}</span>
    </span>
  );
};

export const CompatibilityBadge: React.FC<{
  score: number;
  showDemoNote?: boolean;
}> = ({ score, showDemoNote = false }) => {
  const { t } = useLanguage();
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#240A0E] tabular-nums whitespace-nowrap shrink-0">
      <Sparkles className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" aria-hidden="true" />
      <span>{t('primitives.matchPct', { pct: score })}</span>
      {showDemoNote && <span className="text-[#6B4C51] font-normal">{t('primitives.demoNote')}</span>}
    </span>
  );
};

export const NotificationBadge: React.FC<{ count: number; className?: string }> = ({
  count,
  className = '',
}) => {
  if (count <= 0) return null;
  return (
    <span
      aria-label={`${count} unread notifications`}
      className={`inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-[#B8001F] text-[#FFFDFD] text-[10px] font-semibold tabular-nums leading-none ${className}`}
    >
      {count > 9 ? '9+' : count}
    </span>
  );
};

export const InterestButton: React.FC<{
  status: InterestStatus;
  profileName: string;
  onClick: (e: React.MouseEvent) => void;
  size?: 'sm' | 'md';
  fullWidth?: boolean;
}> = ({ status, profileName, onClick, size = 'md', fullWidth = false }) => {
  const { t } = useLanguage();
  const isMutual = status === 'mutual';
  const isSent = status === 'sent';
  const isReceived = status === 'received';

  const label = isMutual
    ? t('primitives.mutualMatch')
    : isSent
    ? t('primitives.interestSent')
    : isReceived
    ? t('primitives.acceptInterest')
    : t('primitives.sendInterest');

  const baseStyles =
    size === 'sm' ? 'min-h-[44px] px-3.5 text-xs' : 'min-h-[44px] px-5 text-sm';

  const variantStyles = isMutual
    ? 'bg-[#240A0E] text-white hover:bg-[#3D1119]'
    : isSent
    ? 'bg-[#FAF4F4] text-[#240A0E] border border-[#F0E2E4] hover:bg-[#F2DCE0]'
    : isReceived
    ? 'bg-gradient-to-r from-[#E5C55C] to-[#B59122] text-[#240A0E] font-semibold hover:brightness-105'
    : 'bg-[#B8001F] text-white hover:bg-[#8F0018]';

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`${label} for ${profileName}`}
      className={`inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${baseStyles} ${variantStyles} ${
        fullWidth ? 'w-full' : ''
      }`}
    >
      {isMutual || isSent ? (
        <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
      ) : (
        <Heart className="w-4 h-4 shrink-0" aria-hidden="true" />
      )}
      <span>{label}</span>
    </button>
  );
};

export const ShortlistButton: React.FC<{
  shortlisted: boolean;
  profileName: string;
  onClick: (e: React.MouseEvent) => void;
  showLabel?: boolean;
}> = ({ shortlisted, profileName, onClick, showLabel = false }) => {
  const { t } = useLanguage();
  return (
  <button
    type="button"
    onClick={onClick}
    aria-pressed={shortlisted}
    aria-label={shortlisted ? `Remove ${profileName} from shortlist` : `Shortlist ${profileName}`}
    className={`inline-flex items-center justify-center gap-2 min-h-[44px] min-w-[44px] rounded-lg border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
      showLabel ? 'px-4 text-sm font-medium' : 'px-2.5'
    } ${
      shortlisted
        ? 'border-[#D4AF37] bg-[#FFFDFD] text-[#B8001F]'
        : 'border-[#F0E2E4] bg-white text-[#240A0E] hover:border-[#D4AF37]'
    }`}
  >
    <Bookmark
      className={`w-4 h-4 shrink-0 ${shortlisted ? 'fill-[#B8001F] text-[#B8001F]' : ''}`}
      aria-hidden="true"
    />
    {showLabel && <span>{shortlisted ? t('primitives.shortlisted') : t('primitives.shortlist')}</span>}
  </button>
  );
};

export const EmptyState: React.FC<{
  icon: React.ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}> = ({ icon, title, description, actionLabel, onAction }) => (
  <div className="flex flex-col items-center justify-center text-center py-14 px-6 bg-white border border-[#F0E2E4] rounded-2xl">
    <div className="w-12 h-12 rounded-full bg-[#FFFDFD] border border-[#F0E2E4] flex items-center justify-center text-[#B8001F] mb-4">
      {icon}
    </div>
    <h3 className="font-editorial text-xl text-[#240A0E] mb-2">{title}</h3>
    <p className="text-sm text-[#6B4C51] max-w-md leading-relaxed mb-6">{description}</p>
    {actionLabel && onAction && (
      <button
        type="button"
        onClick={onAction}
        className="min-h-[44px] px-6 rounded-lg bg-[#B8001F] text-white text-sm font-medium hover:bg-[#8F0018] transition-colors cursor-pointer"
      >
        {actionLabel}
      </button>
    )}
  </div>
);

export const LoadingSkeleton: React.FC<{ count?: number }> = ({ count = 2 }) => (
  <div className="grid grid-cols-1 md:grid-cols-2 gap-6" aria-busy="true" aria-label="Loading profiles">
    {Array.from({ length: count }).map((_, idx) => (
      <div
        key={idx}
        className="bg-white border border-[#F0E2E4] rounded-2xl overflow-hidden animate-pulse"
      >
        <div className="aspect-[4/5] bg-[#FAF4F4]" />
        <div className="p-5 space-y-3">
          <div className="h-5 w-1/2 bg-[#FAF4F4] rounded" />
          <div className="h-3.5 w-3/4 bg-[#FFFDFD] rounded" />
          <div className="h-3.5 w-full bg-[#FFFDFD] rounded" />
          <div className="h-11 w-full bg-[#FAF4F4] rounded-lg mt-4" />
        </div>
      </div>
    ))}
  </div>
);

export const ToastStack: React.FC<{
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}> = ({ toasts, onDismiss }) => {
  if (toasts.length === 0) return null;
  return (
    <div
      aria-live="polite"
      className="fixed top-4 right-4 left-4 sm:left-auto sm:w-96 z-50 flex flex-col gap-2 pointer-events-none"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`pointer-events-auto flex items-center justify-between gap-3 px-4 py-3 rounded-xl border shadow-sm text-sm transition-all duration-200 ${
            toast.tone === 'burgundy'
              ? 'bg-[#B8001F] text-[#FFFDFD] border-[#B8001F]'
              : toast.tone === 'gold'
              ? 'bg-[#240A0E] text-[#FFFDFD] border-[#D4AF37]/50'
              : 'bg-white text-[#240A0E] border-[#F0E2E4]'
          }`}
        >
          <span className="leading-snug">{toast.message}</span>
          <button
            type="button"
            onClick={() => onDismiss(toast.id)}
            aria-label="Dismiss notification"
            className="p-1 rounded-md opacity-75 hover:opacity-100 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
};

export const Modal: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  maxWidthClass?: string;
}> = ({ open, onClose, title, subtitle, children, maxWidthClass = 'max-w-lg' }) => {
  if (!open) return null;
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div
        onClick={onClose}
        className="fixed inset-0 bg-[#240A0E]/55 backdrop-blur-xs transition-opacity"
      />
      <div
        className={`relative z-10 w-full ${maxWidthClass} bg-[#FFFDFD] border border-[#F0E2E4] rounded-t-3xl sm:rounded-2xl max-h-[90vh] flex flex-col overflow-hidden shadow-xl`}
      >
        <div className="flex items-start justify-between gap-4 px-5 sm:px-6 py-4 border-b border-[#F0E2E4] bg-white">
          <div>
            <h2 className="font-editorial text-xl text-[#B8001F]">{title}</h2>
            {subtitle && <p className="text-xs text-[#6B4C51] mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={`Close ${title}`}
            className="min-h-[44px] min-w-[44px] -mr-2 -mt-1 flex items-center justify-center rounded-full text-[#6B4C51] hover:text-[#240A0E] hover:bg-[#FFFDFD] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="overflow-y-auto px-5 sm:px-6 py-5 pb-safe">{children}</div>
      </div>
    </div>
  );
};

export const BottomSheet: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}> = ({ open, onClose, title, children, footer }) => {
  if (!open) return null;
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-50 flex items-end justify-center lg:items-center lg:p-6"
    >
      <div
        onClick={onClose}
        className="fixed inset-0 bg-[#240A0E]/55 backdrop-blur-xs transition-opacity"
      />
      <div className="relative z-10 w-full lg:max-w-xl bg-[#FFFDFD] rounded-t-3xl lg:rounded-2xl max-h-[92vh] flex flex-col border-t lg:border border-[#F0E2E4] overflow-hidden shadow-xl">
        <div className="pt-2.5 pb-1 flex justify-center lg:hidden bg-white">
          <div className="w-10 h-1 rounded-full bg-[#F0E2E4]" />
        </div>
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#F0E2E4] bg-white">
          <h2 className="font-editorial text-xl text-[#B8001F]">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={`Close ${title}`}
            className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center rounded-full text-[#6B4C51] hover:text-[#240A0E] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-5">{children}</div>
        {footer && (
          <div className="px-5 py-3.5 border-t border-[#F0E2E4] bg-white pb-safe">{footer}</div>
        )}
      </div>
    </div>
  );
};

export const ConfirmationDialog: React.FC<{
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  tone?: 'default' | 'burgundy';
  onConfirm: () => void;
  onCancel: () => void;
}> = ({ open, title, description, confirmLabel, tone = 'default', onConfirm, onCancel }) => {
  const { t } = useLanguage();
  return (
  <Modal open={open} onClose={onCancel} title={title} maxWidthClass="max-w-md">
    <p className="text-sm text-[#6B4C51] leading-relaxed mb-6">{description}</p>
    <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3">
      <button
        type="button"
        onClick={onCancel}
        className="min-h-[44px] px-5 rounded-lg border border-[#F0E2E4] bg-white text-sm font-medium text-[#240A0E] hover:bg-[#FAF4F4] cursor-pointer"
      >
        {t('common.cancel')}
      </button>
      <button
        type="button"
        onClick={onConfirm}
        className={`min-h-[44px] px-5 rounded-lg text-sm font-medium text-white cursor-pointer ${
          tone === 'burgundy'
            ? 'bg-[#B8001F] hover:bg-[#8F0018]'
            : 'bg-[#240A0E] hover:bg-[#3D1119]'
        }`}
      >
        {confirmLabel}
      </button>
    </div>
  </Modal>
  );
};

export const PhotoGallery: React.FC<{
  items: GalleryItem[];
  profileName: string;
  monogram: string;
  unlocked?: boolean;
  privateGallery?: boolean;
}> = ({ items, profileName, monogram, unlocked = false, privateGallery = false }) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const safeItems = items.length > 0 ? items : [{ id: 'fallback', caption: profileName, location: '' }];
  const current = safeItems[Math.min(activeIndex, safeItems.length - 1)];
  const isCurrentPrivate = Boolean((current.isPrivatePlaceholder || privateGallery) && !unlocked);

  const handlePrev = () =>
    setActiveIndex((prev) => (prev === 0 ? safeItems.length - 1 : prev - 1));
  const handleNext = () =>
    setActiveIndex((prev) => (prev === safeItems.length - 1 ? 0 : prev + 1));

  return (
    <div className="space-y-3">
      <div className="relative aspect-[3/4] sm:aspect-[4/5] w-full rounded-none sm:rounded-2xl overflow-hidden bg-[#FAF4F4] border-b sm:border border-[#F0E2E4]">
        <EditorialImage
          src={current.src}
          alt={`${profileName} — ${current.caption}`}
          monogram={monogram}
          subtitle={current.caption}
          isPrivate={isCurrentPrivate}
          className="w-full h-full"
        />
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#240A0E]/75 via-[#240A0E]/30 to-transparent p-5 text-white">
          <p className="text-sm font-medium">{current.caption}</p>
          {current.location && <p className="text-xs text-white/80 mt-0.5">{current.location}</p>}
        </div>

        {safeItems.length > 1 && (
          <>
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Previous photograph"
              className="absolute left-3 top-1/2 -translate-y-1/2 min-h-[44px] min-w-[44px] rounded-full bg-white/85 backdrop-blur-xs text-[#240A0E] flex items-center justify-center hover:bg-white cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Next photograph"
              className="absolute right-3 top-1/2 -translate-y-1/2 min-h-[44px] min-w-[44px] rounded-full bg-white/85 backdrop-blur-xs text-[#240A0E] flex items-center justify-center hover:bg-white cursor-pointer"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </>
        )}
      </div>

      {safeItems.length > 1 && (
        <div className="flex items-center gap-2.5 px-4 sm:px-0">
          {safeItems.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveIndex(idx)}
              aria-label={`View gallery photo ${idx + 1}`}
              aria-current={idx === activeIndex ? 'true' : undefined}
              className={`relative h-16 w-14 rounded-lg overflow-hidden border transition-all cursor-pointer ${
                idx === activeIndex
                  ? 'border-[#D4AF37] ring-1 ring-[#D4AF37]'
                  : 'border-[#F0E2E4] opacity-70 hover:opacity-100'
              }`}
            >
              <EditorialImage
                src={item.src}
                alt={item.caption}
                monogram={monogram}
                isPrivate={Boolean((item.isPrivatePlaceholder || privateGallery) && !unlocked)}
                compact
                className="w-full h-full"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export const ProfileCompletionCard: React.FC<{
  percentage: number;
  missingItems: string[];
  onEditClick: () => void;
  highlightBanner?: boolean;
}> = ({ percentage, missingItems, onEditClick, highlightBanner = false }) => {
  const { t } = useLanguage();
  return (
  <div
    className={`rounded-2xl p-5 border ${
      highlightBanner
        ? 'bg-gradient-to-r from-[#B8001F] via-[#9B001A] to-[#6E0012] text-[#FFFDFD] border-[#D4AF37]/40 shadow-sm'
        : 'bg-white border-[#F0E2E4] text-[#240A0E]'
    }`}
  >
    <div className="flex items-baseline justify-between gap-4 mb-2">
      <div>
        <h3
          className={`font-editorial text-lg ${
            highlightBanner ? 'text-[#FFFDFD]' : 'text-[#B8001F]'
          }`}
        >
          {highlightBanner ? t('primitives.completeProfileTitle') : t('primitives.profileCompletionTitle')}
        </h3>
        <p className={`text-xs mt-0.5 ${highlightBanner ? 'text-[#FAF4F4]/85' : 'text-[#6B4C51]'}`}>
          {percentage === 100
            ? t('primitives.completionFull')
            : t('primitives.completionPartial')}
        </p>
      </div>
      <span
        className={`font-editorial text-2xl tabular-nums shrink-0 ${
          highlightBanner ? 'text-[#E5C55C]' : 'text-[#B8001F]'
        }`}
      >
        {percentage}%
      </span>
    </div>
    <div
      className={`w-full h-1.5 rounded-full overflow-hidden my-3 ${
        highlightBanner ? 'bg-white/20' : 'bg-[#FAF4F4]'
      }`}
    >
      <div
        className={`h-full transition-all duration-300 ${
          highlightBanner ? 'bg-[#E5C55C]' : 'bg-[#D4AF37]'
        }`}
        style={{ width: `${percentage}%` }}
      />
    </div>
    {missingItems.length > 0 && (
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
        <p className={`text-xs ${highlightBanner ? 'text-[#FAF4F4]/90' : 'text-[#6B4C51]'}`}>
          {t('primitives.nextSuggestedStep')} <span className="font-medium">{missingItems[0]}</span>
        </p>
        <button
          type="button"
          onClick={onEditClick}
          className={`min-h-[44px] px-4 rounded-xl text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
            highlightBanner
              ? 'bg-gradient-to-r from-[#E5C55C] to-[#B59122] text-[#240A0E] hover:brightness-105'
              : 'border border-[#F0E2E4] bg-[#FFFDFD] text-[#B8001F] hover:bg-[#FAF4F4]'
          }`}
        >
          {t('primitives.completeProfileNow')}
        </button>
      </div>
    )}
  </div>
  );
};

export const FormField: React.FC<{
  id: string;
  label: string;
  error?: string;
  hint?: string;
  children: React.ReactNode;
}> = ({ id, label, error, hint, children }) => (
  <div className="space-y-1.5">
    <label htmlFor={id} className="block text-xs font-medium text-[#240A0E]">
      {label}
    </label>
    {children}
    {error ? (
      <p role="alert" className="text-xs text-[#B8001F]">
        {error}
      </p>
    ) : hint ? (
      <p className="text-xs text-[#6B4C51]">{hint}</p>
    ) : null}
  </div>
);
