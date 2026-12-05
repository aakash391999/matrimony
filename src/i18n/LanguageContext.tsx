import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  BUILTIN_TRANSLATIONS,
  EN_TRANSLATIONS,
  type TranslationKey,
} from './translations';
import { findWorldLanguage, type WorldLanguage } from './worldLanguages';

const STORAGE_LANG_KEY = 'vowelle_selected_lang_v1';
const STORAGE_PACK_PREFIX = 'parinay_i18n_pack_v3_';
const TRANSLATE_BATCH_SIZE = 150;

interface LanguageContextValue {
  language: WorldLanguage;
  setLanguage: (code: string) => Promise<void>;
  t: (key: TranslationKey, vars?: Record<string, string | number>) => string;
  isTranslating: boolean;
  translatingTarget: WorldLanguage | null;
  translationError: string | null;
  pickerOpen: boolean;
  setPickerOpen: (open: boolean) => void;
  hasInstantPack: (code: string) => boolean;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

function loadCachedPack(code: string): Record<string, string> | null {
  try {
    const raw = window.localStorage.getItem(`${STORAGE_PACK_PREFIX}${code}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, string>;
    }
    return null;
  } catch {
    return null;
  }
}

function saveCachedPack(code: string, pack: Record<string, string>) {
  try {
    window.localStorage.setItem(`${STORAGE_PACK_PREFIX}${code}`, JSON.stringify(pack));
  } catch {
    // Ignore storage quota errors
  }
}

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [languageCode, setLanguageCode] = useState<string>(() => {
    if (typeof window === 'undefined') return 'en';
    const saved = window.localStorage.getItem(STORAGE_LANG_KEY);
    return saved || 'en';
  });

  const [dynamicPacks, setDynamicPacks] = useState<Record<string, Record<string, string>>>({});
  const [isTranslating, setIsTranslating] = useState(false);
  const [translatingTarget, setTranslatingTarget] = useState<WorldLanguage | null>(null);
  const [translationError, setTranslationError] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);

  // Deduplicate concurrent translation requests on the client
  const inFlightRef = useRef<Map<string, Promise<void>>>(new Map());

  const language = useMemo(() => findWorldLanguage(languageCode), [languageCode]);

  // Apply HTML lang & RTL/LTR direction whenever language changes
  useEffect(() => {
    document.documentElement.lang = language.code;
    document.documentElement.dir = language.dir;
    try {
      window.localStorage.setItem(STORAGE_LANG_KEY, language.code);
    } catch {
      // Ignore storage errors
    }
  }, [language]);

  const fetchDynamicTranslation = useCallback(async (target: WorldLanguage) => {
    if (target.code === 'en') return;

    const builtin = BUILTIN_TRANSLATIONS[target.code] ?? {};
    const cached = loadCachedPack(target.code) ?? {};
    if (Object.keys(cached).length > 0) {
      setDynamicPacks((prev) =>
        prev[target.code] ? prev : { ...prev, [target.code]: cached }
      );
    }

    const missingEntries = (Object.entries(EN_TRANSLATIONS) as Array<[TranslationKey, string]>).filter(
      ([k]) => !builtin[k] && !cached[k]
    );

    if (missingEntries.length === 0) {
      return;
    }

    // Avoid duplicate parallel calls for the same language
    const existing = inFlightRef.current.get(target.code);
    if (existing) {
      return existing;
    }

    const requestPromise = (async () => {
      setIsTranslating(true);
      setTranslatingTarget(target);
      setTranslationError(null);
      try {
        let mergedPack: Record<string, string> = { ...cached };
        for (let i = 0; i < missingEntries.length; i += TRANSLATE_BATCH_SIZE) {
          const batch = Object.fromEntries(missingEntries.slice(i, i + TRANSLATE_BATCH_SIZE));
          const response = await fetch('/api/translate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              targetCode: target.code,
              targetName: target.name,
              nativeName: target.nativeName,
              strings: batch,
            }),
          });

          const data = (await response.json()) as {
            translations?: Record<string, string>;
            error?: string;
          };

          if (!response.ok || !data.translations) {
            throw new Error(data.error || 'Could not translate language pack.');
          }

          mergedPack = { ...mergedPack, ...data.translations };
        }

        saveCachedPack(target.code, mergedPack);
        setDynamicPacks((prev) => ({
          ...prev,
          [target.code]: { ...(prev[target.code] ?? {}), ...mergedPack },
        }));
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : 'Unable to fetch live translation right now.';
        setTranslationError(msg);
      } finally {
        inFlightRef.current.delete(target.code);
        setIsTranslating(false);
        setTranslatingTarget(null);
      }
    })();

    inFlightRef.current.set(target.code, requestPromise);
    return requestPromise;
  }, []);

  // Hydrate persisted non-English language pack once on initial mount
  useEffect(() => {
    if (language.code !== 'en') {
      void fetchDynamicTranslation(language);
    }
    // Intentionally triggered only on initial mount; explicit switches run via setLanguage
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const setLanguage = useCallback(
    async (code: string) => {
      const next = findWorldLanguage(code);
      setLanguageCode(next.code);
      setTranslationError(null);
      if (next.code !== 'en') {
        await fetchDynamicTranslation(next);
      }
    },
    [fetchDynamicTranslation]
  );

  const hasInstantPack = useCallback(
    (code: string) => {
      if (code === 'en') return true;
      const builtin = BUILTIN_TRANSLATIONS[code] ?? {};
      const dynamic = dynamicPacks[code] ?? (typeof window !== 'undefined' ? loadCachedPack(code) : null) ?? {};
      const totalKeys = Object.keys(EN_TRANSLATIONS).length;
      const coveredKeys = Object.keys(EN_TRANSLATIONS).filter(
        (k) => Boolean(builtin[k as TranslationKey] || dynamic[k])
      ).length;
      return coveredKeys >= totalKeys;
    },
    [dynamicPacks]
  );

  const t = useCallback(
    (key: TranslationKey, vars?: Record<string, string | number>): string => {
      const dynamic = dynamicPacks[language.code]?.[key];
      const builtin = BUILTIN_TRANSLATIONS[language.code]?.[key];
      let text = dynamic || builtin || EN_TRANSLATIONS[key] || key;
      if (vars) {
        for (const [varKey, val] of Object.entries(vars)) {
          text = text.replace(new RegExp(`\\{${varKey}\\}`, 'g'), String(val));
        }
      }
      return text;
    },
    [dynamicPacks, language.code]
  );

  const value = useMemo<LanguageContextValue>(
    () => ({
      language,
      setLanguage,
      t,
      isTranslating,
      translatingTarget,
      translationError,
      pickerOpen,
      setPickerOpen,
      hasInstantPack,
    }),
    [
      language,
      setLanguage,
      t,
      isTranslating,
      translatingTarget,
      translationError,
      pickerOpen,
      hasInstantPack,
    ]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
};

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return ctx;
}
