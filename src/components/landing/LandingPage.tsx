import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Box,
  Calendar,
  Check,
  Globe,
  Heart,
  HeartHandshake,
  Lock,
  MapPin,
  Pause,
  Play,
  Search,
  ShieldCheck,
  Sparkles,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  ASSETS,
  DEMO_TESTIMONIALS,
  MEMBERSHIP_PLANS,
  SUCCESS_STORIES,
} from '../../data/mockData';
import { useLanguage } from '../../i18n/LanguageContext';
import {
  createEmptyMasterDataMap,
  mergeMasterDataWithProfiles,
} from '../../services/masterDataService';
import type {
  CurrencyCode,
  MasterDataMap,
  Profile,
  QuickHeroSearchCriteria,
} from '../../types/vowelle';
import {
  detectDefaultCountry,
  formatMembershipPrice,
  getCurrencyForCountry,
} from '../../utils/matchmaking';
import { LuxuryNavbar } from '../layout/Navigation';
import { BrandCrest, EditorialImage, Modal, VerificationBadge } from '../ui/Primitives';

interface LandingPageProps {
  profiles?: Profile[];
  profilesLoading?: boolean;
  masterDataMap?: MasterDataMap;
  onOpenSignIn: () => void;
  onStartOnboarding: () => void;
  onEnterDemoApp: (targetProfileId?: string) => void;
  onHeroQuickSearch: (criteria: QuickHeroSearchCriteria) => void;
  onOpenMembershipInApp: () => void;
  onOpenAtelier3D: () => void;
  isSignedInWithGoogle?: boolean;
  userName?: string;
}

export function selectFeaturedProfiles(profiles: Profile[], count = 4): Profile[] {
  if (profiles.length === 0 || count <= 0) return [];
  const scored = profiles.map((profile, idx) => {
    const hasPhoto = Boolean(profile.gallery[0]?.src);
    const isHighlighted = Boolean(profile.verified || profile.isFeatured);
    const priority = (isHighlighted ? 2 : 0) + (hasPhoto ? 1 : 0);
    return { profile, idx, priority };
  });
  scored.sort((a, b) => {
    if (b.priority !== a.priority) return b.priority - a.priority;
    if (b.profile.compatibilityScore !== a.profile.compatibilityScore) {
      return b.profile.compatibilityScore - a.profile.compatibilityScore;
    }
    return a.idx - b.idx;
  });
  return scored.slice(0, count).map((item) => item.profile);
}

const FLOATING_PETALS = [
  { top: '12%', left: '6%', size: 22, rotate: -24, slow: false },
  { top: '34%', left: '12%', size: 16, rotate: 38, slow: true },
  { top: '16%', left: '61%', size: 26, rotate: 18, slow: true },
  { top: '28%', left: '88%', size: 20, rotate: -42, slow: false },
  { top: '62%', left: '84%', size: 28, rotate: 28, slow: true },
  { top: '76%', left: '4%', size: 18, rotate: 52, slow: false },
];

export const LandingPage: React.FC<LandingPageProps> = ({
  profiles = [],
  profilesLoading = false,
  masterDataMap,
  onOpenSignIn,
  onStartOnboarding,
  onEnterDemoApp,
  onHeroQuickSearch,
  onOpenMembershipInApp,
  onOpenAtelier3D,
  isSignedInWithGoogle = false,
  userName,
}) => {
  const { t } = useLanguage();
  const [landingCurrency, setLandingCurrency] = useState<CurrencyCode>(() =>
    getCurrencyForCountry(detectDefaultCountry())
  );
  const [infoModal, setInfoModal] = useState<{ title: string; content: string } | null>(null);
  const [lookingFor, setLookingFor] = useState<'Bride' | 'Groom'>('Bride');
  const [ageMin, setAgeMin] = useState<number>(21);
  const [ageMax, setAgeMax] = useState<number>(36);
  const [religion, setReligion] = useState<string>('All');
  const [community, setCommunity] = useState<string>('All');
  const [city, setCity] = useState<string>('All');
  const [motherTongue, setMotherTongue] = useState<string>('All');
  const [videoPaused, setVideoPaused] = useState<boolean>(false);
  const [videoMuted, setVideoMuted] = useState<boolean>(true);
  const heroVideoRef = useRef<HTMLVideoElement | null>(null);

  const dynamicOptions = useMemo(
    () => mergeMasterDataWithProfiles(masterDataMap ?? createEmptyMasterDataMap(), profiles),
    [masterDataMap, profiles]
  );

  const featuredProfiles = useMemo(() => selectFeaturedProfiles(profiles, 4), [profiles]);
  const heroCardTop = featuredProfiles[0] ?? null;
  const heroCardBottom =
    featuredProfiles.length > 1
      ? featuredProfiles[3] ?? featuredProfiles[1] ?? null
      : null;

  useEffect(() => {
    const el = heroVideoRef.current;
    if (!el || typeof window === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      el.pause();
      setVideoPaused(true);
    }
  }, []);

  const toggleHeroVideo = () => {
    const el = heroVideoRef.current;
    if (!el) return;
    if (el.paused) {
      void el.play();
      setVideoPaused(false);
    } else {
      el.pause();
      setVideoPaused(true);
    }
  };

  const toggleHeroMute = () => {
    const el = heroVideoRef.current;
    if (!el) return;
    const nextMuted = !el.muted;
    el.muted = nextMuted;
    setVideoMuted(nextMuted);
    if (!nextMuted && el.paused) {
      void el.play();
      setVideoPaused(false);
    }
  };

  const handleLookingForChange = (next: 'Bride' | 'Groom') => {
    setLookingFor(next);
    const minAllowed = next === 'Bride' ? 18 : 21;
    if (ageMin < minAllowed) {
      setAgeMin(minAllowed);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onHeroQuickSearch({
      lookingFor,
      ageMin,
      ageMax,
      religion,
      community,
      city,
      motherTongue,
    });
  };

  return (
    <div id="top" className="min-h-screen bg-[#FFFDFD] text-[#240A0E] flex flex-col">
      <LuxuryNavbar
        onOpenSignIn={onOpenSignIn}
        onStartOnboarding={onStartOnboarding}
        onEnterDemoApp={() => onEnterDemoApp()}
        onOpenAtelier3D={onOpenAtelier3D}
        isSignedInWithGoogle={isSignedInWithGoogle}
        userName={userName}
      />

      <main className="flex-1">
        {/* Full-Bleed Romantic Red Hot Video Hero */}
        <section className="relative overflow-hidden border-b border-[#F0E2E4]">
          {/* Looping High-Quality Romantic Wedding Video Background */}
          <div className="absolute inset-0 bg-[#3B000B]">
            <video
              ref={heroVideoRef}
              autoPlay
              loop
              muted
              playsInline
              preload="auto"
              aria-hidden="true"
              className="w-full h-full object-cover object-center"
            >
              <source src={ASSETS.heroVideo} type="video/mp4" />
            </video>
            {/* Subtle Semi-Transparent Deep Crimson / Burgundy Readability Gradient */}
            <div className="absolute inset-0 bg-[#700018]/24 mix-blend-multiply pointer-events-none" />
            <div className="absolute inset-0 bg-gradient-to-r from-[#3D000D]/82 via-[#7A0019]/42 to-[#2F000A]/54 pointer-events-none" />
            <div className="absolute inset-0 bg-gradient-to-b from-[#2B0008]/45 via-transparent to-[#470010]/38 pointer-events-none" />
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_58%_35%,rgba(212,175,55,0.16),transparent_56%)] pointer-events-none" />
            {/* Smooth Cream-White Fade at Bottom Edge */}
            <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#FFFDFD] via-[#FFFDFD]/68 to-transparent pointer-events-none" />
          </div>

          {/* Discreet Ambient Video Audio & Playback Controls */}
          <div className="absolute bottom-5 right-5 z-20 flex items-center gap-2">
            <button
              type="button"
              onClick={toggleHeroMute}
              aria-label={videoMuted ? 'Unmute background video' : 'Mute background video'}
              className="min-h-[44px] min-w-[44px] px-3.5 rounded-full bg-[#240A0E]/72 hover:bg-[#240A0E]/90 border border-[#D4AF37]/45 text-[#FFFDFD] text-[11px] font-medium inline-flex items-center justify-center gap-1.5 backdrop-blur-xs transition-colors cursor-pointer"
            >
              {videoMuted ? (
                <>
                  <VolumeX className="w-3.5 h-3.5 text-[#D4AF37]" />
                  <span className="hidden sm:inline">{t('hero.soundOn')}</span>
                </>
              ) : (
                <>
                  <Volume2 className="w-3.5 h-3.5 text-[#D4AF37]" />
                  <span className="hidden sm:inline">{t('hero.mute')}</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={toggleHeroVideo}
              aria-label={videoPaused ? 'Play background video' : 'Pause background video'}
              className="min-h-[44px] min-w-[44px] px-3.5 rounded-full bg-[#240A0E]/72 hover:bg-[#240A0E]/90 border border-[#D4AF37]/45 text-[#FFFDFD] text-[11px] font-medium inline-flex items-center justify-center gap-1.5 backdrop-blur-xs transition-colors cursor-pointer"
            >
              {videoPaused ? (
                <>
                  <Play className="w-3.5 h-3.5 text-[#D4AF37]" />
                  <span className="hidden sm:inline">{t('hero.play')}</span>
                </>
              ) : (
                <>
                  <Pause className="w-3.5 h-3.5 text-[#D4AF37]" />
                  <span className="hidden sm:inline">{t('hero.pause')}</span>
                </>
              )}
            </button>
          </div>

          {/* Subtle Decorative Crimson Rose Petals */}
          <div className="absolute inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
            {FLOATING_PETALS.map((petal, idx) => (
              <svg
                key={idx}
                viewBox="0 0 32 32"
                style={{
                  top: petal.top,
                  left: petal.left,
                  width: petal.size,
                  height: petal.size,
                  transform: `rotate(${petal.rotate}deg)`,
                }}
                className={`absolute opacity-60 drop-shadow-md ${
                  petal.slow ? 'petal-float-slow' : 'petal-float'
                }`}
              >
                <path
                  d="M16 3C10 6 4 13 6 21C8 27 15 30 21 26C27 22 28 13 23 7C21 4.5 18.5 3.5 16 3Z"
                  fill="#B8001F"
                />
                <path
                  d="M16 5C12 8 9 14 11 20C13 24 18 25 22 22"
                  fill="none"
                  stroke="#F47B8B"
                  strokeWidth="1.2"
                  strokeOpacity="0.45"
                />
              </svg>
            ))}
          </div>

          {/* Hero Foreground Container */}
          <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-20 sm:pt-12 lg:pt-14 lg:pb-24">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
              {/* Left Column: Headline + Frosted Cream Quick Match Search Card */}
              <div className="lg:col-span-7 space-y-5">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#9B001A]/85 border border-[#E5C55C]/45 backdrop-blur-xs">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#E5C55C]" aria-hidden="true" />
                  <span className="text-[11px] font-semibold tracking-[0.16em] uppercase text-[#FBF0D1]">
                    {t('hero.badge')}
                  </span>
                </div>

                <div className="space-y-3 max-w-xl">
                  <h1 className="font-editorial text-4xl sm:text-5xl lg:text-[3.4rem] font-semibold leading-[1.08] tracking-tight text-white drop-shadow-[0_2px_12px_rgba(35,6,8,0.45)]">
                    {t('hero.headline')}
                  </h1>
                  <p className="text-sm sm:text-base text-[#FFFDFD]/92 leading-relaxed drop-shadow-[0_1px_6px_rgba(35,6,8,0.4)]">
                    {t('hero.subtitle')}
                  </p>
                </div>

                {/* Floating Cream Quick Search Card */}
                <form
                  onSubmit={handleSearchSubmit}
                  aria-label="Quick match finder"
                  className="bg-[#FFFDFD]/96 backdrop-blur-md rounded-2xl border border-[#F0E2E4] shadow-[0_22px_55px_rgba(36,6,8,0.34)] p-4 sm:p-6 max-w-xl space-y-4"
                >
                  {/* I am looking for */}
                  <div className="space-y-2">
                    <span className="block text-[11px] font-semibold tracking-[0.12em] uppercase text-[#59353B]">
                      {t('hero.lookingFor')}
                    </span>
                    <div className="grid grid-cols-2 gap-2.5">
                      {(['Bride', 'Groom'] as const).map((option) => {
                        const active = lookingFor === option;
                        const label = option === 'Bride' ? t('hero.bride') : t('hero.groom');
                        return (
                          <button
                            key={option}
                            type="button"
                            onClick={() => handleLookingForChange(option)}
                            aria-pressed={active}
                            className={`min-h-[44px] rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all cursor-pointer ${
                              active
                                ? 'bg-[#B8001F] text-white shadow-sm'
                                : 'bg-white border border-[#EDDCDF] text-[#59353B] hover:border-[#D4AF37]'
                            }`}
                          >
                            <Heart
                              className={`w-4 h-4 ${
                                active ? 'fill-[#E5C55C] text-[#E5C55C]' : 'text-[#87646A]'
                              }`}
                            />
                            <span>{label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Age Range */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-semibold tracking-[0.12em] uppercase text-[#59353B]">
                        {t('hero.ageRange')}
                      </span>
                      <span className="text-[#6B4C51]">
                        {t('hero.minAllowed')}{' '}
                        <strong className="text-[#B8001F]">
                          {lookingFor === 'Bride' ? `18 ${t('hero.yrs')}` : `21 ${t('hero.yrs')}`}
                        </strong>{' '}
                        ({lookingFor === 'Bride' ? t('hero.bride') : t('hero.groom')})
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="relative flex items-center">
                        <Calendar
                          className="w-4 h-4 text-[#87646A] absolute left-3 pointer-events-none"
                          aria-hidden="true"
                        />
                        <label htmlFor="hero-age-min" className="sr-only">
                          Minimum Age
                        </label>
                        <input
                          id="hero-age-min"
                          type="number"
                          min={lookingFor === 'Bride' ? 18 : 21}
                          max={ageMax}
                          value={ageMin}
                          onChange={(e) => setAgeMin(Number(e.target.value) || 21)}
                          className="w-full min-h-[44px] pl-9 pr-11 rounded-xl border border-[#EDDCDF] bg-white text-sm font-medium text-[#240A0E] tabular-nums"
                        />
                        <span className="absolute right-3 text-xs text-[#87646A] pointer-events-none">
                          {t('hero.min')}
                        </span>
                      </div>
                      <div className="relative flex items-center">
                        <Calendar
                          className="w-4 h-4 text-[#87646A] absolute left-3 pointer-events-none"
                          aria-hidden="true"
                        />
                        <label htmlFor="hero-age-max" className="sr-only">
                          Maximum Age
                        </label>
                        <input
                          id="hero-age-max"
                          type="number"
                          min={ageMin}
                          max={70}
                          value={ageMax}
                          onChange={(e) => setAgeMax(Number(e.target.value) || 36)}
                          className="w-full min-h-[44px] pl-9 pr-11 rounded-xl border border-[#EDDCDF] bg-white text-sm font-medium text-[#240A0E] tabular-nums"
                        />
                        <span className="absolute right-3 text-xs text-[#87646A] pointer-events-none">
                          {t('hero.max')}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Religion & Community */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label
                        htmlFor="hero-religion"
                        className="block text-[11px] font-semibold tracking-[0.12em] uppercase text-[#59353B] mb-1.5"
                      >
                        {t('hero.religion')}
                      </label>
                      <select
                        id="hero-religion"
                        value={religion}
                        onChange={(e) => setReligion(e.target.value)}
                        className="w-full min-h-[44px] px-3 rounded-xl border border-[#EDDCDF] bg-white text-sm text-[#240A0E]"
                      >
                        <option value="All">{t('hero.allReligions')}</option>
                        {dynamicOptions.religion.map((item) => (
                          <option key={item} value={item}>
                            {item}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label
                        htmlFor="hero-community"
                        className="block text-[11px] font-semibold tracking-[0.12em] uppercase text-[#59353B] mb-1.5"
                      >
                        {t('hero.community')}
                      </label>
                      <select
                        id="hero-community"
                        value={community}
                        onChange={(e) => setCommunity(e.target.value)}
                        className="w-full min-h-[44px] px-3 rounded-xl border border-[#EDDCDF] bg-white text-sm text-[#240A0E]"
                      >
                        <option value="All">{t('hero.allCommunities')}</option>
                        {dynamicOptions.community.map((item) => (
                          <option key={item} value={item}>
                            {item}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Location & Mother Tongue */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label
                        htmlFor="hero-city"
                        className="block text-[11px] font-semibold tracking-[0.12em] uppercase text-[#59353B] mb-1.5"
                      >
                        {t('hero.location')}
                      </label>
                      <select
                        id="hero-city"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        className="w-full min-h-[44px] px-3 rounded-xl border border-[#EDDCDF] bg-white text-sm text-[#240A0E]"
                      >
                        <option value="All">{t('hero.allCities')}</option>
                        {dynamicOptions.city.map((item) => (
                          <option key={item} value={item}>
                            {item}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label
                        htmlFor="hero-tongue"
                        className="block text-[11px] font-semibold tracking-[0.12em] uppercase text-[#59353B] mb-1.5"
                      >
                        {t('hero.motherTongue')}
                      </label>
                      <select
                        id="hero-tongue"
                        value={motherTongue}
                        onChange={(e) => setMotherTongue(e.target.value)}
                        className="w-full min-h-[44px] px-3 rounded-xl border border-[#EDDCDF] bg-white text-sm text-[#240A0E]"
                      >
                        <option value="All">{t('hero.allLanguages')}</option>
                        {dynamicOptions.mother_tongue.map((item) => (
                          <option key={item} value={item}>
                            {item}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Gold Primary CTA */}
                  <button
                    type="submit"
                    className="w-full min-h-[48px] rounded-xl bg-gradient-to-r from-[#E5C55C] via-[#D4AF37] to-[#A88318] text-[#240A0E] text-sm font-semibold inline-flex items-center justify-center gap-2 shadow-md hover:brightness-105 transition-all cursor-pointer"
                  >
                    <Search className="w-4 h-4 stroke-[2.2]" />
                    <span>{t('hero.findMyMatch')}</span>
                  </button>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-[#6B4C51]">
                    <span>{t('hero.googleHint')}</span>
                    <button
                      type="button"
                      onClick={onStartOnboarding}
                      className="text-[#B8001F] font-semibold hover:underline cursor-pointer"
                    >
                      {t('hero.registerFree')}
                    </button>
                  </div>
                </form>
              </div>

              {/* Right Column: Two Overlapping Protected Preview Cards */}
              <div className="lg:col-span-5 relative flex flex-col sm:flex-row lg:block items-center justify-center gap-5 lg:min-h-[500px]">
                {profilesLoading && profiles.length === 0 ? (
                  <>
                    <div
                      aria-label="Loading featured profile"
                      className="w-full max-w-[270px] sm:w-[250px] lg:w-[256px] lg:absolute lg:top-0 lg:left-0 bg-[#FFFDFD]/95 p-2.5 rounded-2xl border-2 border-[#E5C55C]/60 shadow-[0_20px_45px_rgba(32,6,8,0.34)] animate-pulse"
                    >
                      <div className="aspect-[4/3] rounded-xl bg-[#FAF4F4]" />
                      <div className="pt-3 px-1 pb-1 space-y-2">
                        <div className="h-4 w-2/3 rounded bg-[#F0E2E4]" />
                        <div className="h-3 w-4/5 rounded bg-[#FAF4F4]" />
                      </div>
                    </div>
                    <div
                      aria-hidden="true"
                      className="w-full max-w-[270px] sm:w-[250px] lg:w-[262px] lg:absolute lg:bottom-4 lg:right-0 bg-[#FFFDFD]/95 p-2.5 rounded-2xl border-2 border-[#E5C55C]/60 shadow-[0_24px_55px_rgba(32,6,8,0.42)] animate-pulse z-10"
                    >
                      <div className="aspect-[4/3] rounded-xl bg-[#FAF4F4]" />
                      <div className="pt-3 px-1 pb-1 space-y-2">
                        <div className="h-4 w-2/3 rounded bg-[#F0E2E4]" />
                        <div className="h-3 w-4/5 rounded bg-[#FAF4F4]" />
                      </div>
                    </div>
                  </>
                ) : !heroCardTop ? (
                  <div className="w-full max-w-[320px] lg:ml-auto lg:mt-16 bg-[#FFFDFD]/96 p-6 rounded-2xl border-2 border-[#E5C55C] shadow-[0_20px_45px_rgba(32,6,8,0.34)] text-center space-y-3">
                    <div className="w-12 h-12 rounded-full bg-[#FAF4F4] border border-[#E5C55C]/50 flex items-center justify-center mx-auto">
                      <ShieldCheck className="w-6 h-6 text-[#B8001F]" />
                    </div>
                    <h2 className="font-editorial text-xl text-[#B8001F]">
                      Private Member Registry
                    </h2>
                    <p className="text-xs text-[#6B4C51] leading-relaxed">
                      Join PARINAY to explore curated, identity-vetted profiles with protected photography by default.
                    </p>
                    <button
                      type="button"
                      onClick={onStartOnboarding}
                      className="w-full min-h-[44px] rounded-xl bg-[#B8001F] text-white text-xs font-semibold hover:bg-[#8F0018] transition-colors cursor-pointer"
                    >
                      {t('nav.registerNow')}
                    </button>
                  </div>
                ) : (
                  <>
                    {/* Top-Left Hero Card */}
                    <button
                      type="button"
                      onClick={() => onEnterDemoApp(heroCardTop.id)}
                      aria-label={`Inspect protected profile of ${heroCardTop.name}`}
                      className="group text-left w-full max-w-[270px] sm:w-[250px] lg:w-[256px] lg:absolute lg:top-0 lg:left-0 bg-[#FFFDFD] p-2.5 rounded-2xl border-2 border-[#E5C55C] shadow-[0_20px_45px_rgba(32,6,8,0.34)] hover:-translate-y-1 transition-transform cursor-pointer"
                    >
                      <div className="relative aspect-[4/3] rounded-xl overflow-hidden bg-[#3B0A14]">
                        {heroCardTop.gallery[0]?.src ? (
                          <img
                            src={heroCardTop.gallery[0].src}
                            alt={heroCardTop.name}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover object-top blur-[6px] scale-110 brightness-90"
                          />
                        ) : (
                          <EditorialImage
                            alt={heroCardTop.name}
                            monogram={heroCardTop.monogram}
                            isPrivate
                            className="w-full h-full"
                          />
                        )}
                        <div className="absolute inset-0 bg-[#240A0E]/25 flex items-center justify-center">
                          <span className="px-3 py-1 rounded-full bg-[#240A0E]/82 border border-[#E5C55C]/45 text-[11px] font-medium text-[#FBF0D1] inline-flex items-center gap-1.5">
                            <Lock className="w-3 h-3 text-[#E5C55C]" />
                            {t('hero.photoProtected')}
                          </span>
                        </div>
                        <span className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-white/95 flex items-center justify-center shadow-xs">
                          <Heart className="w-4 h-4 fill-[#C81E32] text-[#C81E32]" />
                        </span>
                        <span className="absolute bottom-2.5 left-2.5 px-2.5 py-1 rounded-full bg-[#240A0E]/85 text-[#E5C55C] text-[11px] font-semibold inline-flex items-center gap-1">
                          <Sparkles className="w-3 h-3" />
                          {heroCardTop.compatibilityScore}% {t('hero.match')}
                        </span>
                      </div>
                      <div className="pt-2.5 px-1 pb-1">
                        <div className="flex items-baseline justify-between gap-2">
                          <p className="font-editorial text-base font-semibold text-[#B8001F] truncate">
                            {heroCardTop.name}
                          </p>
                          <span className="text-xs text-[#6B4C51] tabular-nums shrink-0">
                            {heroCardTop.age} {t('hero.yrs')}
                          </span>
                        </div>
                        <p className="text-xs text-[#6B4C51] mt-0.5 flex items-center gap-1 truncate">
                          <MapPin className="w-3 h-3 text-[#D4AF37] shrink-0" />
                          <span className="truncate">
                            {heroCardTop.city} · {heroCardTop.profession}
                          </span>
                        </p>
                      </div>
                    </button>

                    {/* Bottom-Right Overlapping Hero Card */}
                    {heroCardBottom && (
                      <button
                        type="button"
                        onClick={() => onEnterDemoApp(heroCardBottom.id)}
                        aria-label={`Inspect protected profile of ${heroCardBottom.name}`}
                        className="group text-left w-full max-w-[270px] sm:w-[250px] lg:w-[262px] lg:absolute lg:bottom-4 lg:right-0 bg-[#FFFDFD] p-2.5 rounded-2xl border-2 border-[#E5C55C] shadow-[0_24px_55px_rgba(32,6,8,0.42)] hover:-translate-y-1 transition-transform cursor-pointer z-10"
                      >
                        <div className="relative aspect-[4/3] rounded-xl overflow-hidden bg-[#28080E]">
                          {heroCardBottom.gallery[0]?.src ? (
                            <img
                              src={heroCardBottom.gallery[0].src}
                              alt={heroCardBottom.name}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover object-top blur-[6px] scale-110 brightness-85"
                            />
                          ) : (
                            <EditorialImage
                              alt={heroCardBottom.name}
                              monogram={heroCardBottom.monogram}
                              isPrivate
                              className="w-full h-full"
                            />
                          )}
                          <div className="absolute inset-0 bg-[#240A0E]/30 flex items-center justify-center">
                            <span className="px-3 py-1 rounded-full bg-[#240A0E]/82 border border-[#E5C55C]/45 text-[11px] font-medium text-[#FBF0D1] inline-flex items-center gap-1.5">
                              <Lock className="w-3 h-3 text-[#E5C55C]" />
                              {t('hero.photoProtected')}
                            </span>
                          </div>
                          {heroCardBottom.verified === true && (
                            <span className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full bg-white/95 text-[#177245] text-[11px] font-semibold inline-flex items-center gap-1 shadow-xs">
                              <ShieldCheck className="w-3.5 h-3.5" />
                              {t('hero.verified')}
                            </span>
                          )}
                          <span className="absolute bottom-2.5 right-2.5 px-2.5 py-1 rounded-full bg-[#240A0E]/85 text-[#E5C55C] text-[11px] font-semibold inline-flex items-center gap-1">
                            <Sparkles className="w-3 h-3" />
                            {heroCardBottom.compatibilityScore}% {t('hero.match')}
                          </span>
                        </div>
                        <div className="pt-2.5 px-1 pb-1">
                          <div className="flex items-baseline justify-between gap-2">
                            <p className="font-editorial text-base font-semibold text-[#B8001F] truncate">
                              {heroCardBottom.name}
                            </p>
                            <span className="text-xs text-[#6B4C51] tabular-nums shrink-0">
                              {heroCardBottom.age} {t('hero.yrs')}
                            </span>
                          </div>
                          <p className="text-xs text-[#6B4C51] mt-0.5 flex items-center gap-1 truncate">
                            <MapPin className="w-3 h-3 text-[#D4AF37] shrink-0" />
                            <span className="truncate">
                              {heroCardBottom.city} · {heroCardBottom.profession}
                            </span>
                          </p>
                        </div>
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Smart Matchmaking Introduction */}
        <section className="border-b border-[#F0E2E4] bg-[#FAF4F4]/55 py-16 lg:py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
              <div className="lg:col-span-5 space-y-3">
                <p className="text-xs tracking-[0.18em] uppercase text-[#D4AF37] font-semibold">
                  {t('editorial.eyebrow')}
                </p>
                <h2 className="font-editorial text-3xl sm:text-4xl text-[#B8001F] leading-tight">
                  {t('editorial.title')}
                </h2>
              </div>
              <div className="lg:col-span-7 space-y-5">
                <p className="text-base text-[#240A0E]/85 leading-relaxed">
                  {t('editorial.body')}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-4 border-t border-[#F0E2E4]">
                  <div>
                    <p className="font-editorial text-2xl text-[#B8001F] tabular-nums">
                      {t('stat.citiesTitle')}
                    </p>
                    <p className="text-xs text-[#6B4C51] mt-1">{t('stat.citiesBody')}</p>
                  </div>
                  <div>
                    <p className="font-editorial text-2xl text-[#B8001F] tabular-nums">
                      {t('stat.vettedTitle')}
                    </p>
                    <p className="text-xs text-[#6B4C51] mt-1">{t('stat.vettedBody')}</p>
                  </div>
                  <div>
                    <p className="font-editorial text-2xl text-[#B8001F] tabular-nums">
                      {t('stat.startTitle')}
                    </p>
                    <p className="text-xs text-[#6B4C51] mt-1">{t('stat.startBody')}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Interactive Three.js 3D Royal Vow Atelier Showcase Band */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14">
          <div className="rounded-2xl bg-gradient-to-r from-[#2E030B] via-[#590013] to-[#24050B] border border-[#D4AF37]/40 p-6 sm:p-8 lg:p-10 text-[#FFFDFD] flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 shadow-[0_18px_48px_rgba(46,3,11,0.22)]">
            <div className="space-y-2.5 max-w-2xl">
              <div className="inline-flex items-center gap-2 text-[#E5C55C] text-xs font-semibold uppercase tracking-[0.18em]">
                <Box className="w-4 h-4" />
                <span>{t('atelier.eyebrow')}</span>
              </div>
              <h2 className="font-editorial text-2xl sm:text-3xl text-[#FFFDFD] leading-tight">
                {t('atelier.title')}
              </h2>
              <p className="text-sm text-[#FFFDFD]/82 leading-relaxed">
                {t('atelier.subtitle')}
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenAtelier3D}
              className="min-h-[48px] px-6 rounded-xl bg-gradient-to-r from-[#E5C55C] via-[#D4AF37] to-[#B59122] text-[#240A0E] text-sm font-semibold inline-flex items-center gap-2.5 hover:brightness-105 transition-all whitespace-nowrap shrink-0 cursor-pointer shadow-md"
            >
              <Box className="w-4 h-4" />
              <span>{t('atelier.cta')}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </section>

        {/* Featured Profile Preview Cards */}
        <section id="discover-preview" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div className="space-y-2">
              <p className="text-xs tracking-[0.18em] uppercase text-[#D4AF37] font-semibold">
                {t('featured.eyebrow')}
              </p>
              <h2 className="font-editorial text-3xl sm:text-4xl text-[#B8001F]">
                {t('featured.title')}
              </h2>
              <p className="text-sm text-[#6B4C51] max-w-xl">{t('featured.subtitle')}</p>
            </div>
            <button
              type="button"
              onClick={() => onEnterDemoApp()}
              className="self-start sm:self-auto min-h-[44px] inline-flex items-center gap-2 text-sm font-semibold text-[#B8001F] hover:underline cursor-pointer whitespace-nowrap"
            >
              <span>{t('featured.openFeed')}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {profilesLoading && profiles.length === 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6" data-testid="featured-profiles-loading">
              {[0, 1, 2, 3].map((idx) => (
                <div
                  key={idx}
                  className="bg-white border border-[#F0E2E4] rounded-2xl overflow-hidden flex flex-col animate-pulse"
                >
                  <div className="aspect-[3/4] w-full bg-[#FAF4F4]" />
                  <div className="p-4 space-y-2.5">
                    <div className="h-3.5 w-1/2 rounded bg-[#F0E2E4]" />
                    <div className="h-3 w-3/4 rounded bg-[#FAF4F4]" />
                    <div className="h-10 w-full rounded-xl bg-[#FAF4F4]" />
                  </div>
                </div>
              ))}
            </div>
          ) : featuredProfiles.length === 0 ? (
            <div
              data-testid="featured-profiles-empty"
              className="bg-white border border-[#F0E2E4] rounded-2xl p-8 sm:p-10 text-center space-y-3"
            >
              <p className="font-editorial text-2xl text-[#B8001F]">
                Curated Member Dossiers
              </p>
              <p className="text-sm text-[#6B4C51] max-w-md mx-auto">
                No public member profiles are available right now. Register or sign in to create your private PARINAY profile.
              </p>
              <div className="pt-1">
                <button
                  type="button"
                  onClick={onStartOnboarding}
                  className="min-h-[44px] px-6 rounded-xl bg-[#B8001F] text-white text-sm font-semibold hover:bg-[#8F0018] transition-colors cursor-pointer"
                >
                  {t('nav.registerNow')}
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {featuredProfiles.map((profile) => (
                <article
                  key={profile.id}
                  className="bg-white border border-[#F0E2E4] rounded-2xl overflow-hidden flex flex-col hover:border-[#D4AF37] transition-colors shadow-xs"
                >
                  <button
                    type="button"
                    onClick={() => onEnterDemoApp(profile.id)}
                    aria-label={`Preview profile of ${profile.name}`}
                    className="relative aspect-[3/4] w-full bg-[#FAF4F4] overflow-hidden text-left group cursor-pointer"
                  >
                    <EditorialImage
                      src={profile.gallery[0]?.src}
                      alt={profile.name}
                      monogram={profile.monogram}
                      className="group-hover:scale-[1.02] transition-transform duration-300"
                    />
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#240A0E]/82 via-[#240A0E]/25 to-transparent p-4 text-white">
                      <p className="text-xs text-[#FAF4F4]">
                        {profile.city}, {profile.country}
                      </p>
                      <h3 className="font-editorial text-xl mt-0.5">
                        {profile.name}, <span className="tabular-nums">{profile.age}</span>
                      </h3>
                    </div>
                  </button>
                  <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        {profile.verified === true ? (
                          <VerificationBadge compact />
                        ) : (
                          <span className="text-[11px] text-[#6B4C51] truncate">
                            {profile.religionOrHeritage}
                          </span>
                        )}
                        <span className="text-[#6B4C51] tabular-nums font-medium shrink-0">
                          {profile.compatibilityScore}% Match
                        </span>
                      </div>
                      <p className="text-xs font-medium text-[#240A0E] truncate">{profile.profession}</p>
                      <p className="text-xs text-[#6B4C51] truncate">{profile.education}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onEnterDemoApp(profile.id)}
                      className="w-full min-h-[44px] rounded-xl border border-[#F0E2E4] bg-[#FFFDFD] text-xs font-semibold text-[#B8001F] hover:bg-[#FAF4F4] transition-colors cursor-pointer"
                    >
                      {t('featured.inspect')}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* Why Choose PARINAY */}
        <section className="bg-white border-y border-[#F0E2E4] py-16 lg:py-24">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-12 space-y-2">
              <p className="text-xs tracking-[0.18em] uppercase text-[#D4AF37] font-semibold">
                {t('why.eyebrow')}
              </p>
              <h2 className="font-editorial text-3xl sm:text-4xl text-[#B8001F]">
                {t('why.title')}
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[
                {
                  icon: <ShieldCheck className="w-5 h-5 text-[#B8001F]" />,
                  title: t('why.v1Title'),
                  text: t('why.v1Desc'),
                },
                {
                  icon: <Sparkles className="w-5 h-5 text-[#D4AF37]" />,
                  title: t('why.v2Title'),
                  text: t('why.v2Desc'),
                },
                {
                  icon: <Lock className="w-5 h-5 text-[#B8001F]" />,
                  title: t('why.v3Title'),
                  text: t('why.v3Desc'),
                },
                {
                  icon: <Globe className="w-5 h-5 text-[#D4AF37]" />,
                  title: t('why.v4Title'),
                  text: t('why.v4Desc'),
                },
                {
                  icon: <HeartHandshake className="w-5 h-5 text-[#B8001F]" />,
                  title: t('why.v5Title'),
                  text: t('why.v5Desc'),
                },
                {
                  icon: <Users className="w-5 h-5 text-[#D4AF37]" />,
                  title: t('why.v6Title'),
                  text: t('why.v6Desc'),
                },
              ].map((item, idx) => (
                <div
                  key={idx}
                  className="p-6 rounded-2xl bg-[#FFFDFD] border border-[#F0E2E4] space-y-3"
                >
                  <div className="w-10 h-10 rounded-full bg-white border border-[#F0E2E4] flex items-center justify-center">
                    {item.icon}
                  </div>
                  <h3 className="font-editorial text-xl text-[#B8001F]">{item.title}</h3>
                  <p className="text-sm text-[#6B4C51] leading-relaxed">{item.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
          <div className="max-w-2xl mb-12 space-y-2">
            <p className="text-xs tracking-[0.18em] uppercase text-[#D4AF37] font-semibold">
              {t('how.eyebrow')}
            </p>
            <h2 className="font-editorial text-3xl sm:text-4xl text-[#B8001F]">
              {t('how.title')}
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                num: '01.',
                title: t('how.s1Title'),
                desc: t('how.s1Desc'),
              },
              {
                num: '02.',
                title: t('how.s2Title'),
                desc: t('how.s2Desc'),
              },
              {
                num: '03.',
                title: t('how.s3Title'),
                desc: t('how.s3Desc'),
              },
              {
                num: '04.',
                title: t('how.s4Title'),
                desc: t('how.s4Desc'),
              },
            ].map((step) => (
              <div
                key={step.num}
                className="bg-white border border-[#F0E2E4] rounded-2xl p-6 flex flex-col justify-between space-y-4"
              >
                <span className="font-editorial text-2xl text-[#D4AF37] font-semibold">
                  {step.num}
                </span>
                <div className="space-y-2">
                  <h3 className="font-editorial text-xl text-[#B8001F]">{step.title}</h3>
                  <p className="text-sm text-[#6B4C51] leading-relaxed">{step.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Premium Membership Showcase */}
        <section
          id="membership-preview"
          className="bg-[#FAF4F4]/60 border-y border-[#F0E2E4] py-16 lg:py-24"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
              <div className="space-y-2">
                <p className="text-xs tracking-[0.18em] uppercase text-[#D4AF37] font-semibold">
                  {t('membership.eyebrow')}
                </p>
                <h2 className="font-editorial text-3xl sm:text-4xl text-[#B8001F]">
                  {t('membership.title')}
                </h2>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <div
                  role="group"
                  aria-label="Membership region currency"
                  className="inline-flex items-center p-1 rounded-xl bg-white border border-[#F0E2E4]"
                >
                  {(
                    [
                      { code: 'INR' as const, label: 'India (₹)' },
                      { code: 'USD' as const, label: 'Global ($)' },
                      { code: 'GBP' as const, label: 'UK (£)' },
                      { code: 'EUR' as const, label: 'Europe (€)' },
                    ]
                  ).map((item) => (
                    <button
                      key={item.code}
                      type="button"
                      onClick={() => setLandingCurrency(item.code)}
                      className={`min-h-[36px] px-2.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                        landingCurrency === item.code
                          ? 'bg-[#240A0E] text-white'
                          : 'text-[#6B4C51] hover:text-[#240A0E]'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={onOpenMembershipInApp}
                  className="self-start sm:self-auto min-h-[44px] inline-flex items-center gap-2 text-sm font-semibold text-[#B8001F] hover:underline cursor-pointer"
                >
                  <span>{t('membership.compare')}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {MEMBERSHIP_PLANS.map((plan) => {
                const formattedPrice = formatMembershipPrice(
                  plan.usdMonthly,
                  landingCurrency,
                  'monthly'
                );
                return (
                <div
                  key={plan.id}
                  className={`rounded-2xl p-7 border flex flex-col justify-between ${
                    plan.id === 'elite'
                      ? 'bg-[#36040D] text-[#FFFDFD] border-[#D4AF37]/45'
                      : plan.id === 'premium'
                      ? 'bg-white text-[#240A0E] border-[#D4AF37] shadow-sm'
                      : 'bg-white text-[#240A0E] border-[#F0E2E4]'
                  }`}
                >
                  <div className="space-y-4">
                    <div className="flex items-baseline justify-between gap-2">
                      <div>
                        <p
                          className={`text-xs uppercase tracking-[0.16em] font-semibold ${
                            plan.id === 'elite' ? 'text-[#E5C55C]' : 'text-[#D4AF37]'
                          }`}
                        >
                          {plan.subtitle}
                        </p>
                        <h3 className="font-editorial text-2xl mt-1">{plan.name}</h3>
                      </div>
                      <p className="font-editorial text-xl tabular-nums">
                        {plan.usdMonthly === 0 ? 'Free' : `${formattedPrice.formatted}/mo`}
                      </p>
                    </div>
                    <p
                      className={`text-sm leading-relaxed ${
                        plan.id === 'elite' ? 'text-[#FFFDFD]/80' : 'text-[#6B4C51]'
                      }`}
                    >
                      {plan.tagline}
                    </p>
                    <ul className="space-y-2.5 pt-3 border-t border-current/10 text-sm">
                      {plan.benefits.slice(0, 4).map((b) => (
                        <li key={b} className="flex items-start gap-2.5">
                          <Check className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5" />
                          <span className={plan.id === 'elite' ? 'text-[#FFFDFD]/90' : ''}>{b}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    type="button"
                    onClick={onOpenMembershipInApp}
                    className={`mt-7 w-full min-h-[44px] rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                      plan.id === 'elite'
                        ? 'bg-gradient-to-r from-[#E5C55C] to-[#B59122] text-[#240A0E] hover:brightness-105'
                        : plan.id === 'premium'
                        ? 'bg-[#B8001F] text-white hover:bg-[#8F0018]'
                        : 'border border-[#F0E2E4] bg-[#FFFDFD] text-[#B8001F] hover:bg-[#FAF4F4]'
                    }`}
                  >
                    {plan.ctaLabel}
                  </button>
                </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Success Stories & Testimonials */}
        <section
          id="success-stories"
          className="bg-[#FFFDFD] py-16 lg:py-24"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
            <div>
              <div className="max-w-2xl mb-10 space-y-2">
                <p className="text-xs tracking-[0.18em] uppercase text-[#D4AF37] font-semibold">
                  {t('stories.eyebrow')}
                </p>
                <h2 className="font-editorial text-3xl sm:text-4xl text-[#B8001F]">
                  {t('stories.title')}
                </h2>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {SUCCESS_STORIES.map((story) => (
                  <article
                    key={story.id}
                    className="bg-white border border-[#F0E2E4] rounded-2xl p-6 sm:p-8 flex flex-col justify-between space-y-5"
                  >
                    <p className="font-editorial italic text-lg sm:text-xl text-[#240A0E] leading-relaxed">
                      {story.excerpt}
                    </p>
                    <div className="pt-4 border-t border-[#F0E2E4] flex flex-wrap items-baseline justify-between gap-2">
                      <span className="font-editorial text-lg font-semibold text-[#B8001F]">
                        {story.couple}
                      </span>
                      <span className="text-xs text-[#6B4C51]">
                        {story.cities} · {story.marriedYear}
                      </span>
                    </div>
                  </article>
                ))}
              </div>
            </div>

            <div>
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-8">
                <h3 className="font-editorial text-2xl sm:text-3xl text-[#B8001F]">
                  {t('stories.reflections')}
                </h3>
                <p className="text-xs text-[#6B4C51]">{t('stories.disclaimer')}</p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {DEMO_TESTIMONIALS.map((item) => (
                  <blockquote
                    key={item.id}
                    className="bg-white border border-[#F0E2E4] rounded-2xl p-6 flex flex-col justify-between space-y-4"
                  >
                    <p className="text-sm text-[#240A0E]/85 leading-relaxed">“{item.quote}”</p>
                    <footer className="pt-3 border-t border-[#F0E2E4]">
                      <p className="text-sm font-semibold text-[#B8001F]">{item.author}</p>
                      <p className="text-xs text-[#6B4C51] mt-0.5">{item.role}</p>
                    </footer>
                  </blockquote>
                ))}
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Luxury Footer */}
      <footer className="bg-[#2E030B] text-[#FFFDFD] py-14 border-t border-[#D4AF37]/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-10 border-b border-white/10">
            <div className="md:col-span-5 space-y-3">
              <div className="flex items-center gap-3">
                <BrandCrest className="w-10 h-10" />
                <p className="font-editorial text-2xl tracking-[0.18em] text-[#E5C55C]">PARINAY</p>
              </div>
              <p className="text-sm text-[#FFFDFD]/75 max-w-sm leading-relaxed">
                {t('footer.tagline')}
              </p>
            </div>
            <div className="md:col-span-4 grid grid-cols-2 gap-4 text-sm">
              {[
                {
                  label: t('footer.about'),
                  body: 'PARINAY is a global luxury Indian matrimony platform designed around trust, cultural nuance, and privacy.',
                },
                {
                  label: t('footer.contact'),
                  body: 'Concierge Desk (Illustrative): concierge@parinay.example · Mumbai · New Delhi · London · Zurich · New York.',
                },
                {
                  label: t('footer.safety'),
                  body: 'Every member completes multi-step identity verification, photo protection, and mutual-consent messaging controls.',
                },
                {
                  label: t('footer.privacy'),
                  body: 'Your profile is never indexed by search engines. Private galleries unlock only with your explicit approval.',
                },
                {
                  label: t('footer.terms'),
                  body: 'Sign in with Google to save your private profile securely to Firestore while exploring curated demo introductions.',
                },
              ].map((link, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setInfoModal({ title: link.label, content: link.body })}
                  className="text-left text-[#FFFDFD]/80 hover:text-[#E5C55C] transition-colors min-h-[36px] cursor-pointer"
                >
                  {link.label}
                </button>
              ))}
            </div>
            <div className="md:col-span-3 space-y-3">
              <p className="text-xs uppercase tracking-[0.16em] text-[#E5C55C] font-semibold">
                {t('footer.connect')}
              </p>
              <div className="flex flex-wrap gap-4 text-sm text-[#FFFDFD]/80">
                {['Instagram', 'Journal', 'LinkedIn'].map((social) => (
                  <button
                    key={social}
                    type="button"
                    onClick={() =>
                      setInfoModal({
                        title: `PARINAY on ${social}`,
                        content: `Illustrative ${social} editorial link for PARINAY.`,
                      })
                    }
                    className="hover:text-[#E5C55C] transition-colors cursor-pointer"
                  >
                    {social}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-[#FFFDFD]/60">
            <span>{t('footer.copyright')}</span>
            <span>{t('footer.security')}</span>
          </div>
        </div>
      </footer>

      <Modal
        open={Boolean(infoModal)}
        onClose={() => setInfoModal(null)}
        title={infoModal?.title ?? ''}
      >
        <p className="text-sm text-[#6B4C51] leading-relaxed">{infoModal?.content}</p>
      </Modal>
    </div>
  );
};
