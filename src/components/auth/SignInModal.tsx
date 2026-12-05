import React, { useState } from 'react';
import { Loader2, Mail, ShieldCheck } from 'lucide-react';
import { formatFirebaseAuthError } from '../../firebase';
import { useLanguage } from '../../i18n/LanguageContext';
import { GoogleMark, Modal } from '../ui/Primitives';

interface SignInModalProps {
  open: boolean;
  onClose: () => void;
  onGoogleSignIn: () => Promise<void>;
  onEmailSignIn: (email: string, password: string) => Promise<void>;
  onSwitchToOnboarding: () => void;
}

export const SignInModal: React.FC<SignInModalProps> = ({
  open,
  onClose,
  onGoogleSignIn,
  onEmailSignIn,
  onSwitchToOnboarding,
}) => {
  const { t } = useLanguage();
  const [loading, setLoading] = useState(false);
  const [emailLoading, setEmailLoading] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleGoogleClick = async () => {
    setError(null);
    setLoading(true);
    try {
      await onGoogleSignIn();
    } catch (err) {
      setError(formatFirebaseAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || password.length < 6) {
      setError('Please enter a valid email and a password of at least 6 characters.');
      return;
    }
    setError(null);
    setEmailLoading(true);
    try {
      await onEmailSignIn(email.trim(), password);
    } catch (err) {
      setError(formatFirebaseAuthError(err));
    } finally {
      setEmailLoading(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t('auth.welcomeTitle')}
      subtitle={t('auth.welcomeSubtitle')}
      maxWidthClass="max-w-md"
    >
      <div className="space-y-4">
        <button
          type="button"
          disabled={loading || emailLoading}
          onClick={handleGoogleClick}
          className="w-full min-h-[50px] px-4 rounded-xl bg-white border-2 border-[#F0E2E4] hover:border-[#D4AF37] text-[#240A0E] text-sm font-semibold inline-flex items-center justify-center gap-3 shadow-xs transition-all cursor-pointer disabled:opacity-60"
        >
          {loading ? (
            <Loader2 className="w-5 h-5 animate-spin text-[#B8001F]" />
          ) : (
            <GoogleMark className="w-5 h-5" />
          )}
          <span>{loading ? t('auth.connectingGoogle') : t('auth.continueGoogle')}</span>
        </button>

        <div className="relative py-1 flex items-center justify-center">
          <div className="absolute inset-x-0 border-t border-[#F0E2E4]" />
          <span className="relative px-3 bg-[#FFFDFD] text-xs text-[#6B4C51]">{t('common.or')}</span>
        </div>

        <form onSubmit={handleEmailSubmit} className="space-y-3">
          <div>
            <label htmlFor="signin-email" className="block text-xs font-medium text-[#240A0E] mb-1">
              Email
            </label>
            <input
              id="signin-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#F0E2E4] bg-white text-sm text-[#240A0E]"
            />
          </div>
          <div>
            <label htmlFor="signin-password" className="block text-xs font-medium text-[#240A0E] mb-1">
              Password
            </label>
            <input
              id="signin-password"
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#F0E2E4] bg-white text-sm text-[#240A0E]"
            />
          </div>

          <button
            type="submit"
            disabled={loading || emailLoading}
            className="w-full min-h-[46px] rounded-xl bg-[#B8001F] text-[#FFFDFD] text-sm font-medium inline-flex items-center justify-center gap-2 hover:bg-[#8F0018] transition-colors cursor-pointer disabled:opacity-60"
          >
            {emailLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Mail className="w-4 h-4 text-[#E5C55C]" />
            )}
            <span>{emailLoading ? 'Signing in...' : 'Sign In with Email'}</span>
          </button>
        </form>

        {error && (
          <p
            role="alert"
            className="text-xs text-[#B8001F] bg-[#FAF4F4]/70 border border-[#F0E2E4] rounded-xl px-3.5 py-2.5"
          >
            {error}
          </p>
        )}

        <div className="rounded-xl bg-white border border-[#F0E2E4] p-3.5 space-y-1.5">
          <p className="text-xs font-semibold text-[#B8001F] inline-flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-[#1F7A52]" />
            <span>{t('auth.effortlessTitle')}</span>
          </p>
          <p className="text-xs text-[#6B4C51] leading-relaxed">
            {t('auth.effortlessBody')}
          </p>
        </div>

        <div className="pt-2 flex items-center justify-between text-xs text-[#6B4C51]">
          <span>{t('auth.newToParinay')}</span>
          <button
            type="button"
            onClick={() => {
              onClose();
              onSwitchToOnboarding();
            }}
            className="text-[#B8001F] font-semibold hover:underline cursor-pointer"
          >
            {t('auth.quickRegistration')}
          </button>
        </div>
      </div>
    </Modal>
  );
};
