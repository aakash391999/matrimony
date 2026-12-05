import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  Check,
  Lock,
  Plus,
  ShieldCheck,
  UserPlus,
  X,
} from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import type { FamilyIntroRequest, FamilyMember, MembershipTierId, Profile } from '../../types/vowelle';
import { getTierEntitlements } from '../../utils/matchmaking';
import { FormField, Modal } from '../ui/Primitives';

interface FamilyConnectScreenProps {
  members: FamilyMember[];
  introRequests: FamilyIntroRequest[];
  profiles: Profile[];
  membershipTier?: MembershipTierId;
  onBack: () => void;
  onInviteMember: (member: Omit<FamilyMember, 'id' | 'status'>) => void;
  onUpdatePermission: (
    memberId: string,
    key: keyof FamilyMember['permissions'],
    value: boolean
  ) => void;
  onUpdateIntroStatus: (introId: string, status: FamilyIntroRequest['status']) => void;
  onScheduleIntro: (intro: Omit<FamilyIntroRequest, 'id' | 'status'>) => void;
  onOpenMembership?: () => void;
}

export const FamilyConnectScreen: React.FC<FamilyConnectScreenProps> = ({
  members,
  introRequests,
  profiles,
  membershipTier = 'premium',
  onBack,
  onInviteMember,
  onUpdatePermission,
  onUpdateIntroStatus,
  onScheduleIntro,
  onOpenMembership,
}) => {
  const { t } = useLanguage();
  const entitlements = getTierEntitlements(membershipTier);
  const atMemberLimit =
    entitlements.maxFamilyMembers !== null && members.length >= entitlements.maxFamilyMembers;
  const [inviteOpen, setInviteOpen] = useState(false);
  const [scheduleOpen, setScheduleOpen] = useState(false);

  const [invName, setInvName] = useState('');
  const [invRelation, setInvRelation] = useState<FamilyMember['relationship']>('Mother');
  const [invContact, setInvContact] = useState('');
  const [invError, setInvError] = useState('');

  const [schedProfileId, setSchedProfileId] = useState(profiles[0]?.id ?? '');
  const [schedDate, setSchedDate] = useState('Sunday, December 21');
  const [schedTime, setSchedTime] = useState('4:30 PM GMT');
  const [schedFormat, setSchedFormat] =
    useState<FamilyIntroRequest['format']>('Private Video Tea');
  const [schedNote, setSchedNote] = useState('');

  useEffect(() => {
    if (profiles.length > 0 && (!schedProfileId || !profiles.some((p) => p.id === schedProfileId))) {
      setSchedProfileId(profiles[0].id);
    }
  }, [profiles, schedProfileId]);

  const handleInviteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (invName.trim().length < 2 || invContact.trim().length < 5) {
      setInvError(t('family.inviteError'));
      return;
    }
    onInviteMember({
      name: invName.trim(),
      relationship: invRelation,
      contact: invContact.trim(),
      permissions: {
        viewShortlist: true,
        viewFullProfiles: false,
        suggestMatches: true,
        joinIntroductions: false,
      },
    });
    setInvName('');
    setInvContact('');
    setInvError('');
    setInviteOpen(false);
  };

  const handleScheduleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const targetProfileId = schedProfileId || profiles[0]?.id || '';
    if (!targetProfileId) return;
    onScheduleIntro({
      profileId: targetProfileId,
      requestedBy: 'Your Family Circle',
      proposedDate: schedDate.trim() || 'Upcoming Weekend',
      proposedTime: schedTime.trim() || '4:00 PM GMT',
      format: schedFormat,
      sharedFields: ['First Name & City', 'Education & Career Summary', 'Family Overview'],
      note:
        schedNote.trim() ||
        'Looking forward to a warm, unhurried family introduction at both families’ convenience.',
    });
    setSchedNote('');
    setScheduleOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] px-3 -ml-2 rounded-xl text-sm font-medium text-[#240A0E] hover:bg-[#FAF4F4] inline-flex items-center gap-2 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t('common.back')}</span>
        </button>

        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs tracking-[0.18em] uppercase text-[#D4AF37] font-medium">
              {t('family.eyebrow')}
            </p>
            <h1 className="font-editorial text-3xl sm:text-4xl text-[#240A0E]">{t('family.title')}</h1>
            <p className="text-xs text-[#6B4C51]">
              {entitlements.maxFamilyMembers === null
                ? `${members.length} family members · Unlimited on Elite`
                : `${members.length} / ${entitlements.maxFamilyMembers} family member${
                    entitlements.maxFamilyMembers === 1 ? '' : 's'
                  } included on ${membershipTier}`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                if (atMemberLimit && onOpenMembership) {
                  onOpenMembership();
                  return;
                }
                setInviteOpen(true);
              }}
              className="min-h-[44px] px-4 rounded-xl bg-[#240A0E] text-white text-xs sm:text-sm font-medium inline-flex items-center gap-2 hover:bg-[#3D1119] cursor-pointer whitespace-nowrap"
            >
              <UserPlus className="w-4 h-4" />
              <span>
                {atMemberLimit ? 'Upgrade to Invite More' : t('family.inviteMember')}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setScheduleOpen(true)}
              className="min-h-[44px] px-4 rounded-xl border border-[#F0E2E4] bg-white text-[#240A0E] text-xs sm:text-sm font-medium inline-flex items-center gap-2 hover:border-[#D4AF37] cursor-pointer whitespace-nowrap"
            >
              <Calendar className="w-4 h-4 text-[#B8001F]" />
              <span>{t('family.scheduleIntro')}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Member Control Guarantee */}
      <div className="p-4 rounded-2xl bg-white border border-[#F0E2E4] flex items-start gap-3 text-xs sm:text-sm text-[#6B4C51]">
        <Lock className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <strong className="text-[#240A0E]">{t('family.controlGuaranteeBold')}</strong>{' '}
          {t('family.controlGuaranteeBody')}
        </p>
      </div>

      {/* Family Circle & Granular Permissions */}
      <section className="space-y-4">
        <h2 className="font-editorial text-2xl text-[#240A0E]">{t('family.circleTitle')}</h2>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {members.map((member) => (
            <article
              key={member.id}
              className="bg-white border border-[#F0E2E4] rounded-2xl p-5 sm:p-6 space-y-4"
            >
              <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#F0E2E4]">
                <div>
                  <p className="text-xs font-medium text-[#B8001F]">
                    {member.relationship} · {member.status}
                  </p>
                  <h3 className="font-editorial text-xl text-[#240A0E] mt-0.5">{member.name}</h3>
                  <p className="text-xs text-[#6B4C51] mt-0.5">{member.contact}</p>
                </div>
                <ShieldCheck className="w-5 h-5 text-[#D4AF37] shrink-0" />
              </div>

              <div className="space-y-1.5">
                <p className="text-xs font-medium text-[#6B4C51] mb-2">{t('family.sharedPermissions')}</p>
                {(
                  [
                    ['viewShortlist', t('family.permShortlist')],
                    ['viewFullProfiles', t('family.permFull')],
                    ['suggestMatches', t('family.permSuggest')],
                    ['joinIntroductions', t('family.permIntros')],
                  ] as const
                ).map(([key, label]) => (
                  <label
                    key={key}
                    className="flex items-center justify-between gap-3 min-h-[40px] cursor-pointer text-sm text-[#240A0E]"
                  >
                    <span>{label}</span>
                    <input
                      type="checkbox"
                      checked={member.permissions[key]}
                      onChange={(e) => onUpdatePermission(member.id, key, e.target.checked)}
                      className="w-5 h-5 accent-[#B8001F] cursor-pointer shrink-0"
                    />
                  </label>
                ))}
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Family Introduction Requests & Shared Details */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-editorial text-2xl text-[#240A0E]">
            {t('family.introsTitle')}
          </h2>
          <button
            type="button"
            onClick={() => setScheduleOpen(true)}
            className="text-xs font-medium text-[#B8001F] hover:underline inline-flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{t('family.newMeeting')}</span>
          </button>
        </div>

        <div className="space-y-4">
          {introRequests.map((intro) => {
            const target = profiles.find((p) => p.id === intro.profileId);
            return (
              <article
                key={intro.id}
                className="bg-white border border-[#F0E2E4] rounded-2xl p-5 sm:p-6 space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div>
                    <p className="text-xs text-[#B8001F] font-medium">
                      {intro.format} · {intro.status}
                    </p>
                    <h3 className="font-editorial text-xl text-[#240A0E] mt-0.5">
                      {t('family.introWith', { name: target?.name ?? t('common.member') })}
                    </h3>
                    <p className="text-xs text-[#6B4C51] mt-1">
                      {t('family.proposedBy', {
                        by: intro.requestedBy,
                        date: intro.proposedDate,
                        time: intro.proposedTime,
                      })}
                    </p>
                  </div>

                  {intro.status === 'Pending' && (
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onUpdateIntroStatus(intro.id, 'Confirmed')}
                        className="min-h-[44px] px-4 rounded-lg bg-[#B8001F] text-white text-xs font-medium inline-flex items-center gap-1.5 hover:bg-[#8F0018] cursor-pointer"
                      >
                        <Check className="w-4 h-4" />
                        <span>{t('common.confirm')}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onUpdateIntroStatus(intro.id, 'Declined')}
                        className="min-h-[44px] px-3.5 rounded-lg border border-[#F0E2E4] bg-white text-[#6B4C51] text-xs font-medium inline-flex items-center gap-1.5 hover:text-[#240A0E] cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                        <span>{t('common.decline')}</span>
                      </button>
                    </div>
                  )}
                </div>

                <p className="text-sm text-[#240A0E]/85 leading-relaxed">“{intro.note}”</p>

                <div className="pt-3 border-t border-[#F0E2E4] text-xs text-[#6B4C51]">
                  <span className="font-medium text-[#240A0E]">{t('family.sharedDetails')} </span>
                  {intro.sharedFields.join('  ·  ')}
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Invite Family Member Modal */}
      <Modal
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        title={t('family.inviteModalTitle')}
        subtitle={t('family.inviteModalSubtitle')}
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleInviteSubmit} className="space-y-4">
          <FormField id="fam-name" label={t('myProfile.fullName')}>
            <input
              id="fam-name"
              type="text"
              value={invName}
              onChange={(e) => setInvName(e.target.value)}
              placeholder="e.g., Dr. Arthur Vance"
              className="w-full min-h-[44px] px-3.5 rounded-lg border border-[#F0E2E4] bg-white text-sm"
            />
          </FormField>

          <FormField id="fam-rel" label={t('family.relationship')}>
            <select
              id="fam-rel"
              value={invRelation}
              onChange={(e) => setInvRelation(e.target.value as FamilyMember['relationship'])}
              className="w-full min-h-[44px] px-3.5 rounded-lg border border-[#F0E2E4] bg-white text-sm"
            >
              <option value="Mother">Mother</option>
              <option value="Father">Father</option>
              <option value="Sister">Sister</option>
              <option value="Brother">Brother</option>
              <option value="Guardian">Guardian</option>
            </select>
          </FormField>

          <FormField id="fam-contact" label={t('family.emailOrPhone')}>
            <input
              id="fam-contact"
              type="text"
              value={invContact}
              onChange={(e) => setInvContact(e.target.value)}
              placeholder="parent@example.com"
              className="w-full min-h-[44px] px-3.5 rounded-lg border border-[#F0E2E4] bg-white text-sm"
            />
          </FormField>

          {invError && (
            <p role="alert" className="text-xs text-[#B8001F]">
              {invError}
            </p>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setInviteOpen(false)}
              className="min-h-[44px] px-4 rounded-lg border border-[#F0E2E4] bg-white text-sm font-medium text-[#240A0E] cursor-pointer"
            >
              {t('common.cancel')}
            </button>
            <button
              type="submit"
              className="min-h-[44px] px-5 rounded-lg bg-[#240A0E] text-white text-sm font-medium hover:bg-[#3D1119] cursor-pointer"
            >
              {t('family.sendInvitation')}
            </button>
          </div>
        </form>
      </Modal>

      {/* Schedule Family Meeting Modal */}
      <Modal
        open={scheduleOpen}
        onClose={() => setScheduleOpen(false)}
        title={t('family.scheduleModalTitle')}
        subtitle={t('family.scheduleModalSubtitle')}
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleScheduleSubmit} className="space-y-4">
          <FormField id="sched-profile" label={t('family.matchProfile')}>
            <select
              id="sched-profile"
              value={schedProfileId}
              onChange={(e) => setSchedProfileId(e.target.value)}
              disabled={profiles.length === 0}
              className="w-full min-h-[44px] px-3.5 rounded-lg border border-[#F0E2E4] bg-white text-sm disabled:opacity-60"
            >
              {profiles.length === 0 ? (
                <option value="">No member profiles available yet</option>
              ) : (
                profiles.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.city})
                  </option>
                ))
              )}
            </select>
          </FormField>

          <FormField id="sched-format" label={t('family.meetingFormat')}>
            <select
              id="sched-format"
              value={schedFormat}
              onChange={(e) => setSchedFormat(e.target.value as FamilyIntroRequest['format'])}
              className="w-full min-h-[44px] px-3.5 rounded-lg border border-[#F0E2E4] bg-white text-sm"
            >
              <option value="Private Video Tea">Private Video Tea</option>
              <option value="Concierge Facilitated Call">Concierge Facilitated Call</option>
              <option value="In-Person Family Dinner">In-Person Family Dinner</option>
            </select>
          </FormField>

          <div className="grid grid-cols-2 gap-3">
            <FormField id="sched-date" label={t('family.preferredDate')}>
              <input
                id="sched-date"
                type="text"
                value={schedDate}
                onChange={(e) => setSchedDate(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-lg border border-[#F0E2E4] bg-white text-sm"
              />
            </FormField>
            <FormField id="sched-time" label={t('family.preferredTime')}>
              <input
                id="sched-time"
                type="text"
                value={schedTime}
                onChange={(e) => setSchedTime(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-lg border border-[#F0E2E4] bg-white text-sm"
              />
            </FormField>
          </div>

          <FormField id="sched-note" label={t('family.introNote')}>
            <textarea
              id="sched-note"
              rows={2}
              value={schedNote}
              onChange={(e) => setSchedNote(e.target.value)}
              placeholder="Optional greeting for the introduction..."
              className="w-full p-3 rounded-lg border border-[#F0E2E4] bg-white text-sm"
            />
          </FormField>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setScheduleOpen(false)}
              className="min-h-[44px] px-4 rounded-lg border border-[#F0E2E4] bg-white text-sm font-medium text-[#240A0E] cursor-pointer"
            >
              {t('common.cancel')}
            </button>
            <button
              type="submit"
              disabled={!schedProfileId && profiles.length === 0}
              className="min-h-[44px] px-5 rounded-lg bg-[#B8001F] text-white text-sm font-medium hover:bg-[#8F0018] cursor-pointer disabled:opacity-50"
            >
              {t('family.sendProposal')}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
