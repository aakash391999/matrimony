import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Building2,
  Check,
  CheckCircle2,
  CreditCard,
  Loader2,
  Lock,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import { MEMBERSHIP_COMPARISON_ROWS, MEMBERSHIP_PLANS } from '../../data/mockData';
import type { BillingCycle, CurrencyCode, MembershipTierId } from '../../types/vowelle';
import {
  detectDefaultCountry,
  formatMembershipPrice,
  getCurrencyForCountry,
} from '../../utils/matchmaking';
import { Modal } from '../ui/Primitives';

interface MembershipScreenProps {
  currentTier: MembershipTierId;
  userCountry?: string;
  isAuthenticated?: boolean;
  onSelectTier: (tier: MembershipTierId) => void;
  onBack: () => void;
}

const CURRENCIES: CurrencyCode[] = ['USD', 'EUR', 'GBP', 'INR'];

export const MembershipScreen: React.FC<MembershipScreenProps> = ({
  currentTier,
  userCountry,
  isAuthenticated = false,
  onSelectTier,
  onBack,
}) => {
  const { t } = useLanguage();
  const effectiveCountry = (userCountry ?? '').trim() || detectDefaultCountry();
  const detectedCurrency = getCurrencyForCountry(effectiveCountry);
  const [currency, setCurrency] = useState<CurrencyCode>(detectedCurrency);

  useEffect(() => {
    setCurrency(getCurrencyForCountry((userCountry ?? '').trim() || detectDefaultCountry()));
  }, [userCountry]);
  const [billing, setBilling] = useState<BillingCycle>('annual');
  const [pendingTier, setPendingTier] = useState<MembershipTierId | null>(null);
  const [checkoutStep, setCheckoutStep] = useState<'method' | 'processing' | 'receipt'>('method');
  const [paymentMethod, setPaymentMethod] = useState<'upi' | 'card' | 'netbanking'>('upi');
  const [upiId, setUpiId] = useState('member@okhdfcbank');
  const [selectedBank, setSelectedBank] = useState('HDFC Bank');
  const [demoReceipt, setDemoReceipt] = useState<{
    paymentId: string;
    orderId: string;
    methodLabel: string;
  } | null>(null);

  const billingCycles: Array<{ id: BillingCycle; label: string }> = [
    { id: 'monthly', label: t('membership.monthly') },
    { id: 'quarterly', label: t('membership.quarterly') },
    { id: 'annual', label: t('membership.annual') },
  ];

  const selectedPlan = MEMBERSHIP_PLANS.find((p) => p.id === pendingTier) ?? null;
  const selectedPlanPrice = selectedPlan
    ? formatMembershipPrice(selectedPlan.usdMonthly, currency, billing)
    : null;

  const openCheckoutForTier = (tierId: MembershipTierId) => {
    setPendingTier(tierId);
    setCheckoutStep('method');
    setDemoReceipt(null);
  };

  const closeCheckoutModal = () => {
    if (checkoutStep === 'processing') return;
    setPendingTier(null);
    setCheckoutStep('method');
    setDemoReceipt(null);
  };

  const handleDemoPay = () => {
    if (!selectedPlan) return;
    if (selectedPlan.usdMonthly === 0) {
      onSelectTier(selectedPlan.id);
      closeCheckoutModal();
      return;
    }

    setCheckoutStep('processing');
    const suffix = Math.random().toString(36).slice(2, 10).toUpperCase();
    const methodLabel =
      paymentMethod === 'upi'
        ? `UPI (${upiId.trim() || 'member@upi'})`
        : paymentMethod === 'card'
        ? 'Card (Visa •••• 4242)'
        : `NetBanking (${selectedBank})`;

    window.setTimeout(() => {
      setDemoReceipt({
        paymentId: `pay_demo_${suffix}`,
        orderId: `order_demo_${suffix}`,
        methodLabel,
      });
      setCheckoutStep('receipt');
      onSelectTier(selectedPlan.id);
    }, 900);
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="space-y-3">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] px-3 -ml-2 rounded-xl text-sm font-medium text-[#240A0E] hover:bg-[#FAF4F4] inline-flex items-center gap-2 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t('common.back')}</span>
        </button>

        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-1.5 max-w-2xl">
            <p className="text-xs tracking-[0.18em] uppercase text-[#D4AF37] font-medium">
              {t('membershipScreen.eyebrow')}
            </p>
            <h1 className="font-editorial text-3xl sm:text-4xl text-[#240A0E]">
              {t('membershipScreen.title')}
            </h1>
            <p className="text-sm text-[#6B4C51] leading-relaxed">
              {t('membership.subtitle')}
            </p>
            <p className="text-xs font-medium text-[#B8001F] inline-flex items-center gap-1.5 pt-1">
              <span>
                {detectedCurrency === 'INR'
                  ? `India Pricing (₹ INR) applied for ${effectiveCountry}`
                  : `International Pricing (${currency}) applied for ${effectiveCountry}`}
              </span>
            </p>
          </div>

          {/* Controls: Billing & Currency */}
          <div className="flex flex-wrap items-center gap-3">
            <div
              role="group"
              aria-label="Billing period"
              className="inline-flex items-center p-1 rounded-xl bg-white border border-[#F0E2E4]"
            >
              {billingCycles.map((cycle) => (
                <button
                  key={cycle.id}
                  type="button"
                  onClick={() => setBilling(cycle.id)}
                  aria-pressed={billing === cycle.id}
                  className={`min-h-[40px] px-3 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    billing === cycle.id
                      ? 'bg-[#240A0E] text-white'
                      : 'text-[#6B4C51] hover:text-[#240A0E]'
                  }`}
                >
                  {cycle.label}
                </button>
              ))}
            </div>

            <label htmlFor="membership-currency" className="sr-only">
              Currency
            </label>
            <select
              id="membership-currency"
              value={currency}
              onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
              className="min-h-[48px] px-3.5 rounded-xl bg-white border border-[#F0E2E4] text-xs font-semibold text-[#240A0E] cursor-pointer"
            >
              {CURRENCIES.map((code) => (
                <option key={code} value={code}>
                  {code}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Luxury Editorial Tier Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
        {MEMBERSHIP_PLANS.map((plan) => {
          const price = formatMembershipPrice(plan.usdMonthly, currency, billing);
          const isCurrent = currentTier === plan.id;
          const isElite = plan.id === 'elite';
          const isPremium = plan.id === 'premium';

          return (
            <article
              key={plan.id}
              className={`rounded-2xl p-7 sm:p-8 border flex flex-col justify-between transition-colors ${
                isElite
                  ? 'bg-[#240A0E] text-[#FFFDFD] border-[#240A0E]'
                  : isPremium
                  ? 'bg-white text-[#240A0E] border-[#D4AF37]'
                  : 'bg-white text-[#240A0E] border-[#F0E2E4]'
              }`}
            >
              <div className="space-y-6">
                <div className="space-y-2 pb-6 border-b border-current/10">
                  <div className="flex items-center justify-between gap-3">
                    <p
                      className={`text-xs tracking-[0.14em] uppercase font-medium truncate ${
                        isElite ? 'text-[#D4AF37]' : 'text-[#B8001F]'
                      }`}
                    >
                      {plan.subtitle}
                    </p>
                    {isCurrent && (
                      <span
                        className={`text-xs font-medium whitespace-nowrap shrink-0 ${
                          isElite ? 'text-[#D4AF37]' : 'text-[#B8001F]'
                        }`}
                      >
                        {t('membership.currentPlan')}
                      </span>
                    )}
                  </div>

                  <h2 className="font-editorial text-3xl">{plan.name}</h2>

                  <div className="pt-2">
                    <div className="flex items-baseline gap-1.5">
                      <span className="font-editorial text-4xl tabular-nums">{price.formatted}</span>
                      {price.suffix && (
                        <span
                          className={`text-xs ${
                            isElite ? 'text-[#FFFDFD]/70' : 'text-[#6B4C51]'
                          }`}
                        >
                          {price.suffix}
                        </span>
                      )}
                    </div>
                    <p
                      className={`text-xs mt-1 ${
                        isElite ? 'text-[#FFFDFD]/65' : 'text-[#6B4C51]'
                      }`}
                    >
                      {price.billingNote}
                    </p>
                  </div>
                </div>

                <p
                  className={`font-editorial italic text-base leading-relaxed ${
                    isElite ? 'text-[#FFFDFD]/85' : 'text-[#240A0E]/85'
                  }`}
                >
                  {plan.tagline}
                </p>

                <ul className="space-y-3 text-sm">
                  {plan.benefits.map((benefit) => (
                    <li key={benefit} className="flex items-start gap-2.5">
                      <Check className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5" />
                      <span className={isElite ? 'text-[#FFFDFD]/90' : 'text-[#240A0E]/85'}>
                        {benefit}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                disabled={isCurrent}
                onClick={() => openCheckoutForTier(plan.id)}
                className={`mt-8 w-full min-h-[48px] rounded-xl text-sm font-medium transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-default ${
                  isElite
                    ? 'bg-[#D4AF37] text-white hover:bg-[#E5C55C]'
                    : isPremium
                    ? 'bg-[#B8001F] text-white hover:bg-[#8F0018]'
                    : 'bg-[#FFFDFD] text-[#240A0E] border border-[#F0E2E4] hover:bg-[#FAF4F4]'
                }`}
              >
                {isCurrent ? t('membership.activeMembership') : plan.ctaLabel}
              </button>
            </article>
          );
        })}
      </div>

      {/* Editorial Comparison Table */}
      <section className="bg-white border border-[#F0E2E4] rounded-2xl overflow-hidden">
        <div className="px-6 py-5 border-b border-[#F0E2E4] bg-[#FFFDFD]/70">
          <h2 className="font-editorial text-2xl text-[#240A0E]">{t('membership.comparisonTitle')}</h2>
          <p className="text-xs text-[#6B4C51] mt-1">
            {t('membership.comparisonNote')}
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[540px]">
            <thead>
              <tr className="border-b border-[#F0E2E4] text-xs uppercase tracking-[0.12em] text-[#6B4C51]">
                <th className="py-3.5 px-6 font-medium">{t('membership.privilege')}</th>
                <th className="py-3.5 px-4 font-medium">{t('membership.essential')}</th>
                <th className="py-3.5 px-4 font-medium text-[#B8001F]">{t('membership.premium')}</th>
                <th className="py-3.5 px-6 font-medium text-[#240A0E]">{t('membership.elite')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0E2E4] text-sm">
              {MEMBERSHIP_COMPARISON_ROWS.map((row) => (
                <tr key={row.feature} className="hover:bg-[#FFFDFD]/50">
                  <td className="py-4 px-6 font-medium text-[#240A0E]">{row.feature}</td>
                  <td className="py-4 px-4 text-[#6B4C51]">{row.essential}</td>
                  <td className="py-4 px-4 text-[#240A0E] font-medium">{row.premium}</td>
                  <td className="py-4 px-6 text-[#B8001F] font-medium">{row.elite}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Temporary Razorpay-style Checkout Modal */}
      <Modal
        open={Boolean(selectedPlan)}
        onClose={closeCheckoutModal}
        title={
          checkoutStep === 'receipt'
            ? 'Payment Receipt (Demo Preview)'
            : t('membership.switchTitle', { name: selectedPlan?.name ?? '' })
        }
        subtitle={
          checkoutStep === 'receipt'
            ? 'Simulated Razorpay transaction completed'
            : 'Temporary Razorpay Checkout Preview · Real gateway connects tomorrow'
        }
        maxWidthClass="max-w-md"
      >
        {selectedPlan && selectedPlanPrice && (
          <div className="space-y-4">
            {/* Merchant + Plan Summary Banner */}
            <div className="p-4 rounded-xl bg-[#240A0E] text-[#FFFDFD] flex items-center justify-between gap-4">
              <div>
                <p className="text-[11px] uppercase tracking-[0.16em] text-[#D4AF37] font-semibold">
                  PARINAY Concierge · Demo
                </p>
                <p className="font-editorial text-lg mt-0.5">
                  {t('membership.tierName', { name: selectedPlan.name })}
                </p>
                <p className="text-xs text-[#FFFDFD]/70 mt-0.5">{selectedPlanPrice.billingNote}</p>
              </div>
              <div className="text-right shrink-0">
                <p className="font-editorial text-2xl text-[#D4AF37] tabular-nums">
                  {selectedPlanPrice.formatted}
                </p>
                <p className="text-[11px] text-[#FFFDFD]/70">{currency}</p>
              </div>
            </div>

            {checkoutStep === 'method' && selectedPlan.usdMonthly > 0 && (
              <>
                {/* Payment Method Tabs */}
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#6B4C51]">
                    Select Payment Method
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: 'upi' as const, label: 'UPI', Icon: Smartphone },
                      { id: 'card' as const, label: 'Card', Icon: CreditCard },
                      { id: 'netbanking' as const, label: 'NetBanking', Icon: Building2 },
                    ].map(({ id, label, Icon }) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setPaymentMethod(id)}
                        className={`min-h-[44px] px-3 rounded-xl border text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                          paymentMethod === id
                            ? 'bg-[#FFFDFD] border-[#B8001F] text-[#B8001F]'
                            : 'bg-white border-[#F0E2E4] text-[#6B4C51] hover:text-[#240A0E]'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        <span>{label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Method Details */}
                {paymentMethod === 'upi' && (
                  <div className="p-3.5 rounded-xl bg-white border border-[#F0E2E4] space-y-2">
                    <label htmlFor="demo-upi-id" className="block text-xs font-medium text-[#240A0E]">
                      UPI ID / VPA (GPay, PhonePe, Paytm)
                    </label>
                    <input
                      id="demo-upi-id"
                      type="text"
                      value={upiId}
                      onChange={(e) => setUpiId(e.target.value)}
                      placeholder="name@okhdfcbank"
                      className="w-full min-h-[42px] px-3 rounded-lg border border-[#F0E2E4] text-sm text-[#240A0E] focus:outline-none focus:border-[#B8001F]"
                    />
                  </div>
                )}

                {paymentMethod === 'card' && (
                  <div className="p-3.5 rounded-xl bg-white border border-[#F0E2E4] space-y-2.5 text-xs text-[#6B4C51]">
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-[#240A0E]">Demo Test Card</span>
                      <span className="px-2 py-0.5 rounded bg-[#FAF4F4] text-[#B8001F] font-medium">
                        Visa •••• 4242
                      </span>
                    </div>
                    <p>Expiry: 12/28 · CVV: ••• (No real card charge in demo mode)</p>
                  </div>
                )}

                {paymentMethod === 'netbanking' && (
                  <div className="p-3.5 rounded-xl bg-white border border-[#F0E2E4] space-y-2">
                    <p className="text-xs font-medium text-[#240A0E]">Choose Bank (Demo)</p>
                    <div className="grid grid-cols-2 gap-2">
                      {['HDFC Bank', 'ICICI Bank', 'SBI', 'Axis Bank'].map((bank) => (
                        <button
                          key={bank}
                          type="button"
                          onClick={() => setSelectedBank(bank)}
                          className={`min-h-[38px] px-3 rounded-lg border text-xs font-medium cursor-pointer ${
                            selectedBank === bank
                              ? 'border-[#B8001F] bg-[#FAF4F4] text-[#B8001F]'
                              : 'border-[#F0E2E4] bg-white text-[#6B4C51]'
                          }`}
                        >
                          {bank}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}

            {checkoutStep === 'processing' && (
              <div className="py-8 flex flex-col items-center justify-center text-center space-y-3">
                <Loader2 className="w-8 h-8 text-[#B8001F] animate-spin" />
                <div className="space-y-1">
                  <p className="text-sm font-medium text-[#240A0E]">
                    Simulating Razorpay Verification...
                  </p>
                  <p className="text-xs text-[#6B4C51]">
                    In production, backend verifies HMAC signature & upgrades Firestore tier.
                  </p>
                </div>
              </div>
            )}

            {checkoutStep === 'receipt' && demoReceipt && (
              <div className="p-4 rounded-xl bg-[#FAF4F4] border border-[#D4AF37]/40 space-y-3">
                <div className="flex items-center gap-2 text-emerald-700 font-medium text-sm">
                  <CheckCircle2 className="w-5 h-5 shrink-0" />
                  <span>Demo Payment Successful — Preview Tier Activated</span>
                </div>
                <dl className="grid grid-cols-2 gap-y-1.5 text-xs">
                  <dt className="text-[#6B4C51]">Payment ID</dt>
                  <dd className="font-mono text-[#240A0E] text-right">{demoReceipt.paymentId}</dd>
                  <dt className="text-[#6B4C51]">Order ID</dt>
                  <dd className="font-mono text-[#240A0E] text-right">{demoReceipt.orderId}</dd>
                  <dt className="text-[#6B4C51]">Method</dt>
                  <dd className="text-[#240A0E] text-right">{demoReceipt.methodLabel}</dd>
                  <dt className="text-[#6B4C51]">Cloud Persistence</dt>
                  <dd className="text-[#B8001F] text-right font-medium">
                    Pending Real Backend
                  </dd>
                </dl>
              </div>
            )}

            {checkoutStep !== 'processing' && (
              <p className="text-xs text-[#6B4C51] inline-flex items-start gap-2 leading-relaxed">
                <ShieldCheck className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5" />
                <span>
                  {isAuthenticated
                    ? 'Demo checkout updates your local session preview tier only (no real charge). Real Razorpay Order + Backend verification will persist your cloud tier.'
                    : 'Demo checkout updates your local preview tier immediately. No real payment is processed.'}
                </span>
              </p>
            )}

            <div className="flex justify-end gap-3 pt-2">
              {checkoutStep === 'method' && (
                <>
                  <button
                    type="button"
                    onClick={closeCheckoutModal}
                    className="min-h-[44px] px-4 rounded-lg border border-[#F0E2E4] bg-white text-sm font-medium text-[#240A0E] cursor-pointer"
                  >
                    {t('common.cancel')}
                  </button>
                  <button
                    type="button"
                    onClick={handleDemoPay}
                    className="min-h-[44px] px-5 rounded-lg bg-[#B8001F] text-white text-sm font-medium hover:bg-[#8F0018] cursor-pointer inline-flex items-center gap-2"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    <span>
                      {selectedPlan.usdMonthly === 0
                        ? t('membership.confirmPreview')
                        : `Pay ${selectedPlanPrice.formatted} (Demo)`}
                    </span>
                  </button>
                </>
              )}

              {checkoutStep === 'receipt' && (
                <button
                  type="button"
                  onClick={closeCheckoutModal}
                  className="min-h-[44px] px-5 rounded-lg bg-[#240A0E] text-white text-sm font-medium hover:bg-[#3A141B] cursor-pointer"
                >
                  Done
                </button>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
