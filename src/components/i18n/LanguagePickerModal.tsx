import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Globe, Loader2, Search, Sparkles, X } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import {
  LANGUAGE_REGIONS,
  WORLD_LANGUAGES,
  type LanguageRegion,
} from '../../i18n/worldLanguages';

interface LanguageSwitcherButtonProps {
  compact?: boolean;
  className?: string;
}

export const LanguageSwitcherButton: React.FC<LanguageSwitcherButtonProps> = ({
  compact = false,
  className = '',
}) => {
  const { language, setPickerOpen, isTranslating, t } = useLanguage();

  return (
    <button
      type="button"
      onClick={() => setPickerOpen(true)}
      aria-label={`${t('nav.languages')}: ${language.name}`}
      className={`min-h-[40px] px-3 rounded-full border border-[#F0E2E4] bg-[#FAF4F4] hover:bg-[#F8E8EA] hover:border-[#D4AF37]/70 text-[#240A0E] text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${className}`}
    >
      {isTranslating ? (
        <Loader2 className="w-3.5 h-3.5 text-[#B8001F] animate-spin shrink-0" />
      ) : (
        <Globe className="w-3.5 h-3.5 text-[#B8001F] shrink-0" />
      )}
      <span className="max-w-[96px] truncate">
        {compact ? language.code.toUpperCase() : language.nativeName}
      </span>
    </button>
  );
};

export const LanguagePickerModal: React.FC = () => {
  const {
    language,
    setLanguage,
    pickerOpen,
    setPickerOpen,
    isTranslating,
    translatingTarget,
    translationError,
    hasInstantPack,
    t,
  } = useLanguage();

  const [query, setQuery] = useState('');
  const [region, setRegion] = useState<'All' | LanguageRegion>('All');
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!pickerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPickerOpen(false);
    };
    window.addEventListener('keydown', onKey);
    const timer = window.setTimeout(() => searchInputRef.current?.focus(), 60);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.clearTimeout(timer);
    };
  }, [pickerOpen, setPickerOpen]);

  const filteredLanguages = useMemo(() => {
    const q = query.trim().toLowerCase();
    return WORLD_LANGUAGES.filter((item) => {
      if (region === 'Popular' && !item.popular) return false;
      if (region !== 'All' && region !== 'Popular' && item.region !== region) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.nativeName.toLowerCase().includes(q) ||
        item.code.toLowerCase().includes(q) ||
        item.region.toLowerCase().includes(q)
      );
    });
  }, [query, region]);

  if (!pickerOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-[#240A0E]/55"
      role="dialog"
      aria-modal="true"
      aria-label={t('langPicker.title')}
    >
      <div
        className="fixed inset-0"
        onClick={() => setPickerOpen(false)}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-3xl max-h-[88vh] flex flex-col bg-[#FFFDFD] rounded-2xl border border-[#F0E2E4] shadow-[0_24px_64px_rgba(36,10,14,0.34)] overflow-hidden">
        {/* Header */}
        <div className="px-5 sm:px-6 pt-5 pb-4 border-b border-[#F0E2E4] bg-[#FAF4F4]/65">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-2 text-[#B8001F] text-xs font-semibold uppercase tracking-[0.14em]">
                <Globe className="w-3.5 h-3.5 text-[#D4AF37]" />
                <span>{t('langPicker.worldBadge', { count: WORLD_LANGUAGES.length })}</span>
              </div>
              <h2 className="font-editorial text-2xl text-[#240A0E] mt-1">
                {t('langPicker.title')}
              </h2>
              <p className="text-xs text-[#6B4C51] mt-0.5">{t('langPicker.subtitle')}</p>
            </div>
            <button
              type="button"
              onClick={() => setPickerOpen(false)}
              aria-label="Close language picker"
              className="min-h-[44px] min-w-[44px] rounded-full flex items-center justify-center text-[#6B4C51] hover:text-[#B8001F] hover:bg-white transition-colors cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Search input */}
          <div className="relative mt-4">
            <Search className="w-4 h-4 text-[#8B4954] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              ref={searchInputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('langPicker.searchPlaceholder')}
              className="w-full min-h-[44px] pl-10 pr-10 rounded-xl bg-white border border-[#F0E2E4] text-sm text-[#240A0E] placeholder:text-[#8B6A70] focus:outline-none focus:border-[#B8001F]"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear language search"
                className="absolute right-2 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] flex items-center justify-center text-[#6B4C51] hover:text-[#B8001F] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Region filter bar */}
          <div className="flex items-center gap-1.5 overflow-x-auto pt-3 pb-0.5 -mx-1 px-1">
            {(['All', ...LANGUAGE_REGIONS] as const).map((item) => {
              const active = region === item;
              const regionLabelMap: Record<'All' | LanguageRegion, string> = {
                All: `${t('langPicker.regionAll')} (${WORLD_LANGUAGES.length})`,
                Popular: t('langPicker.regionPopular'),
                'South Asia': t('langPicker.regionSouthAsia'),
                Europe: t('langPicker.regionEurope'),
                'Asia & Pacific': t('langPicker.regionAsiaPacific'),
                'Middle East & Central Asia': t('langPicker.regionMiddleEast'),
                Africa: t('langPicker.regionAfrica'),
                Americas: t('langPicker.regionAmericas'),
              };
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => setRegion(item)}
                  className={`min-h-[34px] px-3 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#B8001F] text-[#FFFDFD]'
                      : 'bg-white text-[#4D2229] border border-[#F0E2E4] hover:border-[#D4AF37]'
                  }`}
                >
                  {regionLabelMap[item]}
                </button>
              );
            })}
          </div>
        </div>

        {/* Status banner while live-translating */}
        {isTranslating && translatingTarget && (
          <div className="px-5 py-2.5 bg-[#F8E8EA] border-b border-[#F0E2E4] flex items-center gap-2 text-xs text-[#8F0018]">
            <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
            <span>{t('langPicker.translating', { name: translatingTarget.nativeName })}</span>
          </div>
        )}

        {translationError && (
          <div className="px-5 py-2.5 bg-[#FFF5F6] border-b border-[#F0E2E4] text-xs text-[#8F0018]">
            {translationError}
          </div>
        )}

        {/* Languages Grid */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          {filteredLanguages.length === 0 ? (
            <div className="py-12 text-center text-sm text-[#6B4C51]">
              {t('langPicker.noResults')}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {filteredLanguages.map((item) => {
                const isSelected = item.code === language.code;
                const instant = hasInstantPack(item.code);
                return (
                  <button
                    key={item.code}
                    type="button"
                    onClick={() => {
                      void setLanguage(item.code);
                      setPickerOpen(false);
                    }}
                    className={`text-left min-h-[60px] px-3.5 py-2.5 rounded-xl border transition-all flex items-center justify-between gap-2 cursor-pointer ${
                      isSelected
                        ? 'bg-[#F8E8EA] border-[#B8001F] ring-1 ring-[#B8001F]/30'
                        : 'bg-white border-[#F0E2E4] hover:border-[#D4AF37] hover:bg-[#FAF4F4]/60'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-sm font-semibold text-[#240A0E] truncate">
                          {item.nativeName}
                        </span>
                        {item.dir === 'rtl' && (
                          <span className="px-1.5 py-0.5 rounded text-[9px] font-semibold uppercase tracking-wider bg-[#FAF4F4] text-[#8F0018] border border-[#F0E2E4]">
                            {t('langPicker.rtlBadge')}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#6B4C51] truncate mt-0.5">
                        {item.name} · <span className="uppercase">{item.code}</span>
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {!isSelected && !instant && (
                        <span
                          title={t('langPicker.liveAi')}
                          className="text-[#D4AF37]"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                        </span>
                      )}
                      {isSelected && (
                        <span className="w-6 h-6 rounded-full bg-[#B8001F] text-white flex items-center justify-center">
                          <Check className="w-3.5 h-3.5" />
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
