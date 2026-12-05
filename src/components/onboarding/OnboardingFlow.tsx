import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Heart,
  Loader2,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { formatFirebaseAuthError } from '../../firebase';
import { useLanguage } from '../../i18n/LanguageContext';
import type { MasterDataMap, OnboardingDraft } from '../../types/vowelle';
import { BrandCrest, FormField, GoogleMark } from '../ui/Primitives';

interface OnboardingFlowProps {
  initialDraft: OnboardingDraft;
  masterDataMap?: MasterDataMap;
  isSignedInWithGoogle: boolean;
  googleEmail?: string;
  googleDisplayName?: string;
  onExitToLanding: () => void;
  onGoogleSignIn: () => Promise<boolean>;
  onEmailSignUp: (email: string, password: string, fullName: string) => Promise<void>;
  onCompleteSimpleOnboarding: (quickDetails: {
    fullName: string;
    lookingFor: 'Bride' | 'Groom';
    age: number;
    city: string;
    country: string;
    motherTongue: string;
    religion: string;
  }) => Promise<void> | void;
  onSkipToDiscover: () => void;
}

export const OnboardingFlow: React.FC<OnboardingFlowProps> = ({
  initialDraft,
  masterDataMap,
  isSignedInWithGoogle,
  googleEmail,
  googleDisplayName,
  onExitToLanding,
  onGoogleSignIn,
  onEmailSignUp,
  onCompleteSimpleOnboarding,
  onSkipToDiscover,
}) => {
  const { t } = useLanguage();
  const [step, setStep] = useState<'google' | 'basics'>(
    isSignedInWithGoogle ? 'basics' : 'google'
  );
  const [loadingGoogle, setLoadingGoogle] = useState(false);
  const [loadingEmail, setLoadingEmail] = useState(false);
  const [savingBasics, setSavingBasics] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [signupEmail, setSignupEmail] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [signupName, setSignupName] = useState('');

  const [fullName, setFullName] = useState(googleDisplayName || initialDraft.fullName || '');
  const [lookingFor, setLookingFor] = useState<'Bride' | 'Groom'>(
    initialDraft.lookingFor || 'Bride'
  );
  const [age, setAge] = useState(initialDraft.age || '28');
  const [city, setCity] = useState(initialDraft.city || '');
  const [country, setCountry] = useState(initialDraft.country || 'India');
  const [motherTongue, setMotherTongue] = useState(initialDraft.motherTongue || 'English');
  const [religion, setReligion] = useState(initialDraft.religion || 'Hindu');

  const motherTongueOptions = useMemo(() => {
    const base = masterDataMap?.mother_tongue ?? [];
    const current = motherTongue.trim();
    if (current && !base.some((v) => v.toLowerCase() === current.toLowerCase())) {
      return [current, ...base];
    }
    return base;
  }, [masterDataMap?.mother_tongue, motherTongue]);

  const religionOptions = useMemo(() => {
    const base = masterDataMap?.religion ?? [];
    const current = religion.trim();
    if (current && !base.some((v) => v.toLowerCase() === current.toLowerCase())) {
      return [current, ...base];
    }
    return base;
  }, [masterDataMap?.religion, religion]);

  const citySuggestions = masterDataMap?.city ?? [];
  const countrySuggestions = masterDataMap?.country ?? [];

  useEffect(() => {
    if (isSignedInWithGoogle) {
      setStep('basics');
    }
  }, [isSignedInWithGoogle]);

  useEffect(() => {
    if (googleDisplayName) {
      setFullName((prev) => (prev.trim() ? prev : googleDisplayName));
    }
  }, [googleDisplayName]);

  const handleGoogleContinue = async () => {
    setAuthError(null);
    setLoadingGoogle(true);
    try {
      const hasExistingCompleteProfile = await onGoogleSignIn();
      if (!hasExistingCompleteProfile) {
        setStep('basics');
      }
    } catch (err) {
      setAuthError(formatFirebaseAuthError(err));
    } finally {
      setLoadingGoogle(false);
    }
  };

  const handleEmailSignUpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!signupName.trim() || !signupEmail.trim() || signupPassword.length < 6) {
      setAuthError('Please enter your full name, valid email, and a password (min 6 characters).');
      return;
    }
    setAuthError(null);
    setLoadingEmail(true);
    try {
      await onEmailSignUp(signupEmail.trim(), signupPassword, signupName.trim());
      setFullName(signupName.trim());
      setStep('basics');
    } catch (err) {
      setAuthError(formatFirebaseAuthError(err));
    } finally {
      setLoadingEmail(false);
    }
  };

  const handleSubmitBasics = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingBasics(true);
    try {
      const parsedAge = Math.min(85, Math.max(18, Number(age) || 28));
      await onCompleteSimpleOnboarding({
        fullName: fullName.trim() || googleDisplayName || 'PARINAY Member',
        lookingFor,
        age: parsedAge,
        city: city.trim() || 'Mumbai',
        country: country.trim() || 'India',
        motherTongue: motherTongue.trim() || 'English',
        religion: religion.trim() || 'Hindu',
      });
    } finally {
      setSavingBasics(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FFFDFD] text-[#240A0E] flex flex-col">
      {/* Compact Header */}
      <header className="sticky top-0 z-30 bg-[#FFFDFD]/95 backdrop-blur-md border-b border-[#F0E2E4]">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onExitToLanding}
            className="flex items-center gap-2.5 cursor-pointer"
          >
            <BrandCrest className="w-8 h-8" />
            <span className="font-editorial text-xl font-semibold tracking-[0.16em] text-[#B8001F]">
              PARINAY
            </span>
          </button>

          <button
            type="button"
            onClick={onExitToLanding}
            className="min-h-[44px] px-3 text-xs font-medium text-[#6B4C51] hover:text-[#B8001F] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{t('onboarding.backHome')}</span>
          </button>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 sm:px-6 py-10">
        <div className="w-full max-w-lg bg-white border border-[#F0E2E4] rounded-3xl shadow-[0_18px_45px_rgba(43,18,20,0.08)] overflow-hidden">
          {/* Royal Maroon Accent Header */}
          <div className="bg-gradient-to-r from-[#B8001F] via-[#9B001A] to-[#6E0012] px-6 sm:px-8 py-6 text-[#FFFDFD]">
            <p className="text-[11px] font-semibold tracking-[0.18em] uppercase text-[#E5C55C]">
              {step === 'google' ? t('onboarding.step1') : t('onboarding.step2')}
            </p>
            <h1 className="font-editorial text-2xl sm:text-3xl mt-1 leading-snug">
              {step === 'google'
                ? t('onboarding.joinTitle')
                : t('onboarding.basicsTitle')}
            </h1>
            <p className="text-xs sm:text-sm text-[#FAF4F4]/85 mt-1.5">
              {step === 'google'
                ? t('onboarding.joinDesc')
                : t('onboarding.basicsDesc')}
            </p>
          </div>

          <div className="p-6 sm:p-8">
            {step === 'google' ? (
              <div className="space-y-5">
                <button
                  type="button"
                  disabled={loadingGoogle}
                  onClick={handleGoogleContinue}
                  className="w-full min-h-[52px] px-5 rounded-xl bg-white border-2 border-[#F0E2E4] hover:border-[#D4AF37] text-[#240A0E] text-sm font-semibold inline-flex items-center justify-center gap-3 shadow-xs transition-all cursor-pointer disabled:opacity-60"
                >
                  {loadingGoogle ? (
                    <Loader2 className="w-5 h-5 animate-spin text-[#B8001F]" />
                  ) : (
                    <GoogleMark className="w-5 h-5" />
                  )}
                  <span>
                    {loadingGoogle ? t('onboarding.signingIn') : t('auth.continueGoogle')}
                  </span>
                </button>

                {authError && (
                  <p
                    role="alert"
                    className="text-xs text-[#B8001F] bg-[#FFFDFD] border border-[#F0E2E4] rounded-xl px-4 py-3"
                  >
                    {authError}
                  </p>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                  {[
                    {
                      icon: <CheckCircle2 className="w-4 h-4 text-[#1F7A52]" />,
                      title: t('onboarding.noLongForms'),
                      desc: t('onboarding.noLongFormsDesc'),
                    },
                    {
                      icon: <Sparkles className="w-4 h-4 text-[#D4AF37]" />,
                      title: t('onboarding.completeLater'),
                      desc: t('onboarding.completeLaterDesc'),
                    },
                    {
                      icon: <ShieldCheck className="w-4 h-4 text-[#B8001F]" />,
                      title: t('onboarding.photoProtected'),
                      desc: t('onboarding.photoProtectedDesc'),
                    },
                  ].map((item) => (
                    <div
                      key={item.title}
                      className="p-3.5 rounded-xl bg-[#FFFDFD] border border-[#F0E2E4] space-y-1"
                    >
                      {item.icon}
                      <p className="text-xs font-semibold text-[#240A0E]">{item.title}</p>
                      <p className="text-[11px] text-[#6B4C51] leading-snug">{item.desc}</p>
                    </div>
                  ))}
                </div>

                <div className="relative py-1 flex items-center justify-center">
                  <div className="absolute inset-x-0 border-t border-[#F0E2E4]" />
                  <span className="relative px-3 bg-white text-xs text-[#6B4C51]">
                    {t('common.or')}
                  </span>
                </div>

                <form onSubmit={handleEmailSignUpSubmit} className="space-y-3">
                  <FormField id="signup-name" label={t('onboarding.yourName')}>
                    <input
                      id="signup-name"
                      type="text"
                      required
                      value={signupName}
                      onChange={(e) => setSignupName(e.target.value)}
                      placeholder="e.g., Priya Sharma"
                      className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#F0E2E4] bg-white text-sm"
                    />
                  </FormField>
                  <FormField id="signup-email" label="Email">
                    <input
                      id="signup-email"
                      type="email"
                      required
                      value={signupEmail}
                      onChange={(e) => setSignupEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#F0E2E4] bg-white text-sm"
                    />
                  </FormField>
                  <FormField id="signup-password" label="Password">
                    <input
                      id="signup-password"
                      type="password"
                      required
                      minLength={6}
                      value={signupPassword}
                      onChange={(e) => setSignupPassword(e.target.value)}
                      placeholder="Minimum 6 characters"
                      className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#F0E2E4] bg-white text-sm"
                    />
                  </FormField>
                  <button
                    type="submit"
                    disabled={loadingEmail || loadingGoogle}
                    className="w-full min-h-[46px] rounded-xl bg-[#B8001F] text-white text-sm font-semibold hover:bg-[#8F0018] transition-colors cursor-pointer disabled:opacity-60 inline-flex items-center justify-center gap-2"
                  >
                    {loadingEmail && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>{loadingEmail ? 'Creating Account...' : 'Create Account with Email'}</span>
                  </button>
                </form>
              </div>
            ) : (
              <form onSubmit={handleSubmitBasics} className="space-y-4">
                {isSignedInWithGoogle && googleEmail && (
                  <div className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-[#FFFDFD] border border-[#F0E2E4] text-xs text-[#240A0E]">
                    <CheckCircle2 className="w-4 h-4 text-[#1F7A52] shrink-0" />
                    <span className="truncate">
                      {t('onboarding.signedInAs')} <strong>{googleEmail}</strong>
                    </span>
                  </div>
                )}

                <div className="space-y-2">
                  <span className="block text-xs font-semibold text-[#240A0E]">
                    {t('hero.lookingFor')}
                  </span>
                  <div className="grid grid-cols-2 gap-2.5">
                    {(['Bride', 'Groom'] as const).map((option) => {
                      const active = lookingFor === option;
                      return (
                        <button
                          key={option}
                          type="button"
                          onClick={() => setLookingFor(option)}
                          aria-pressed={active}
                          className={`min-h-[44px] rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#B8001F] text-white'
                              : 'bg-white border border-[#F0E2E4] text-[#59353B] hover:border-[#D4AF37]'
                          }`}
                        >
                          <Heart
                            className={`w-4 h-4 ${
                              active ? 'fill-[#E5C55C] text-[#E5C55C]' : 'text-[#87646A]'
                            }`}
                          />
                          <span>{option}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <FormField id="quick-name" label={t('onboarding.yourName')}>
                    <input
                      id="quick-name"
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder={googleDisplayName || 'e.g., Priya Sharma'}
                      className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#F0E2E4] bg-white text-sm"
                    />
                  </FormField>

                  <FormField id="quick-age" label={t('onboarding.age')}>
                    <input
                      id="quick-age"
                      type="number"
                      min={18}
                      max={85}
                      value={age}
                      onChange={(e) => setAge(e.target.value)}
                      placeholder="28"
                      className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#F0E2E4] bg-white text-sm tabular-nums"
                    />
                  </FormField>

                  <FormField id="quick-city" label={t('onboarding.city')}>
                    <input
                      id="quick-city"
                      type="text"
                      list="onboarding-city-suggestions"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="Bengaluru, London, New York..."
                      className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#F0E2E4] bg-white text-sm"
                    />
                    <datalist id="onboarding-city-suggestions">
                      {citySuggestions.map((item) => (
                        <option key={item} value={item} />
                      ))}
                    </datalist>
                  </FormField>

                  <FormField id="quick-tongue" label={t('onboarding.motherTongue')}>
                    <select
                      id="quick-tongue"
                      value={motherTongue}
                      onChange={(e) => setMotherTongue(e.target.value)}
                      className="w-full min-h-[44px] px-3 rounded-xl border border-[#F0E2E4] bg-white text-sm"
                    >
                      {motherTongueOptions.map((item) => (
                        <option key={item} value={item}>
                          {item}
                        </option>
                      ))}
                    </select>
                  </FormField>

                  <FormField id="quick-religion" label={t('onboarding.religion')}>
                    <select
                      id="quick-religion"
                      value={religion}
                      onChange={(e) => setReligion(e.target.value)}
                      className="w-full min-h-[44px] px-3 rounded-xl border border-[#F0E2E4] bg-white text-sm"
                    >
                      {religionOptions.map((item) => (
                        <option key={item} value={item}>
                          {item}
                        </option>
                      ))}
                    </select>
                  </FormField>

                  <FormField id="quick-country" label={t('onboarding.country')}>
                    <input
                      id="quick-country"
                      type="text"
                      list="onboarding-country-suggestions"
                      value={country}
                      onChange={(e) => setCountry(e.target.value)}
                      placeholder="India, United Kingdom, USA..."
                      className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#F0E2E4] bg-white text-sm"
                    />
                    <datalist id="onboarding-country-suggestions">
                      {countrySuggestions.map((item) => (
                        <option key={item} value={item} />
                      ))}
                    </datalist>
                  </FormField>
                </div>

                <div className="pt-2 space-y-2.5">
                  <button
                    type="submit"
                    disabled={savingBasics}
                    className="w-full min-h-[48px] rounded-xl bg-gradient-to-r from-[#E5C55C] via-[#D4AF37] to-[#A88318] text-[#240A0E] text-sm font-semibold inline-flex items-center justify-center gap-2 shadow-sm hover:brightness-105 transition-all cursor-pointer disabled:opacity-60"
                  >
                    {savingBasics ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <>
                        <span>{t('onboarding.saveContinue')}</span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={onSkipToDiscover}
                    className="w-full min-h-[44px] rounded-xl text-xs font-semibold text-[#B8001F] hover:bg-[#FFFDFD] transition-colors cursor-pointer"
                  >
                    {t('onboarding.skipForNow')}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};
