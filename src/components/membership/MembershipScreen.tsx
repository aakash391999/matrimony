import React, { useState } from 'react';
import { ArrowLeft, Check, ShieldCheck } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import { MEMBERSHIP_COMPARISON_ROWS, MEMBERSHIP_PLANS } from '../../data/mockData';
import type { BillingCycle, CurrencyCode, MembershipTierId } from '../../types/vowelle';
import { formatMembershipPrice } from '../../utils/matchmaking';
import { Modal } from '../ui/Primitives';

interface MembershipScreenProps {
  currentTier: MembershipTierId;
  isAuthenticated?: boolean;
  onSelectTier: (tier: MembershipTierId) => void;
  onBack: () => void;
}

const CURRENCIES: CurrencyCode[] = ['USD', 'EUR', 'GBP', 'INR'];

export const MembershipScreen: React.FC<MembershipScreenProps> = ({
  currentTier,
  isAuthenticated = false,
  onSelectTier,
  onBack,
}) => {
  const { t } = useLanguage();
  const [currency, setCurrency] = useState<CurrencyCode>('USD');
  const [billing, setBilling] = useState<BillingCycle>('annual');
  const [pendingTier, setPendingTier] = useState<MembershipTierId | null>(null);

  const billingCycles: Array<{ id: BillingCycle; label: string }> = [
    { id: 'monthly', label: t('membership.monthly') },
    { id: 'quarterly', label: t('membership.quarterly') },
    { id: 'annual', label: t('membership.annual') },
  ];

  const selectedPlan = MEMBERSHIP_PLANS.find((p) => p.id === pendingTier) ?? null;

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
                onClick={() => setPendingTier(plan.id)}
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

      {/* Upgrade Confirmation Modal */}
      <Modal
        open={Boolean(selectedPlan)}
        onClose={() => setPendingTier(null)}
        title={t('membership.switchTitle', { name: selectedPlan?.name ?? '' })}
        subtitle={t('membership.switchSubtitle')}
        maxWidthClass="max-w-md"
      >
        {selectedPlan && (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-white border border-[#F0E2E4] space-y-1">
              <p className="font-editorial text-xl text-[#240A0E]">{t('membership.tierName', { name: selectedPlan.name })}</p>
              <p className="text-sm text-[#B8001F] font-medium tabular-nums">
                {formatMembershipPrice(selectedPlan.usdMonthly, currency, billing).formatted}{' '}
                {formatMembershipPrice(selectedPlan.usdMonthly, currency, billing).suffix}
              </p>
              <p className="text-xs text-[#6B4C51]">
                {formatMembershipPrice(selectedPlan.usdMonthly, currency, billing).billingNote}
              </p>
            </div>
            <p className="text-xs text-[#6B4C51] inline-flex items-start gap-2 leading-relaxed">
              <ShieldCheck className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5" />
              <span>
                {isAuthenticated
                  ? 'Confirming updates your local session preview tier only (not persisted to your cloud account). Official membership tier upgrades are provisioned by PARINAY Concierge / Admin.'
                  : 'Confirming updates your local demo profile tier immediately so you can test the member experience. Real billing is disabled in this phase.'}
              </span>
            </p>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setPendingTier(null)}
                className="min-h-[44px] px-4 rounded-lg border border-[#F0E2E4] bg-white text-sm font-medium text-[#240A0E] cursor-pointer"
              >
                {t('common.cancel')}
              </button>
              <button
                type="button"
                onClick={() => {
                  onSelectTier(selectedPlan.id);
                  setPendingTier(null);
                }}
                className="min-h-[44px] px-5 rounded-lg bg-[#B8001F] text-white text-sm font-medium hover:bg-[#8F0018] cursor-pointer"
              >
                {t('membership.confirmPreview')}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
