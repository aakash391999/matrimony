import React, { useMemo, useState } from 'react';
import { HeartHandshake, Lock, MessageSquarePlus, Sparkles } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import { introduceConciergeMatch } from '../../services/adminService';
import type {
  AdminMemberRecord,
  ConciergeIntroductionRecord,
  ToastItem,
} from '../../types/vowelle';

interface AdminConciergeTabProps {
  members: AdminMemberRecord[];
  introductions: ConciergeIntroductionRecord[];
  isFullAdmin: boolean;
  currentUid: string;
  currentEmail: string | null;
  onToast: (message: string, tone?: ToastItem['tone']) => void;
}

function formatIntroTimestamp(ms: number): string {
  if (!ms) return 'Just now';
  try {
    return new Date(ms).toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '—';
  }
}

export const AdminConciergeTab: React.FC<AdminConciergeTabProps> = ({
  members,
  introductions,
  isFullAdmin,
  currentUid,
  currentEmail,
  onToast,
}) => {
  const { t } = useLanguage();
  const [memberAUid, setMemberAUid] = useState('');
  const [memberBUid, setMemberBUid] = useState('');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const eligibleMembers = useMemo(
    () =>
      members.filter(
        (m) => m.accountStatus !== 'suspended' && m.accountStatus !== 'banned'
      ),
    [members]
  );

  const memberMap = useMemo(() => {
    const map = new Map<string, AdminMemberRecord>();
    for (const m of members) {
      map.set(m.uid, m);
    }
    return map;
  }, [members]);

  const memberA = eligibleMembers.find((m) => m.uid === memberAUid) ?? null;
  const memberB = eligibleMembers.find((m) => m.uid === memberBUid) ?? null;

  const handleIntroduce = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isFullAdmin) return;
    if (!memberA || !memberB) {
      setErrorMsg('Please select two active members to introduce.');
      return;
    }
    if (memberA.uid === memberB.uid) {
      setErrorMsg('Member A and Member B must be different individuals.');
      return;
    }
    setSubmitting(true);
    setErrorMsg(null);
    try {
      await introduceConciergeMatch({
        memberA,
        memberB,
        note,
        adminUid: currentUid,
        adminEmail: currentEmail,
      });
      setNote('');
      setMemberAUid('');
      setMemberBUid('');
      onToast(
        `Concierge introduction created between ${memberA.name} and ${memberB.name}.`,
        'gold'
      );
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Unable to create concierge introduction.';
      setErrorMsg(msg);
      onToast(msg, 'burgundy');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div data-testid="admin-concierge-tab" className="space-y-5">
      <div className="bg-white border border-[#E8DED4] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <HeartHandshake className="w-4 h-4 text-[#8C1C30]" />
            <h2 className="font-editorial text-xl text-[#8C1C30]">
              {t('admin.concierge.title')}
            </h2>
          </div>
          <p className="text-xs text-[#6B4C51]">{t('admin.concierge.subtitle')}</p>
        </div>
        {!isFullAdmin && (
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F5F2EE] border border-[#E4DCD5] text-xs font-medium text-[#6B4C51]">
            <Lock className="w-3.5 h-3.5" />
            <span>Read-only for moderator</span>
          </span>
        )}
      </div>

      {!isFullAdmin ? (
        <div
          data-testid="admin-concierge-readonly-notice"
          className="p-4 rounded-2xl bg-[#FDF6E7] border border-[#E5C55C]/60 text-xs text-[#8C6B14] flex items-center gap-2.5"
        >
          <Lock className="w-4 h-4 shrink-0" />
          <span>
            Concierge match introductions are restricted to Admin and Superadmin roles. Moderators may inspect the introduction ledger below.
          </span>
        </div>
      ) : (
        <form
          onSubmit={(e) => void handleIntroduce(e)}
          className="bg-white border border-[#E8DED4] rounded-2xl p-5 space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-editorial text-lg text-[#1E1B18] flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#C5A059]" />
              <span>Create Curated Mutual Introduction</span>
            </h3>
            <span className="text-[11px] text-[#6B4C51]">
              Eligible active members: {eligibleMembers.length}
            </span>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-[#FDECEC] border border-[#F5B8C2] text-xs text-[#8C1C30]"
            >
              {errorMsg}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="block space-y-1.5 text-xs font-medium text-[#1E1B18]">
              <span>First Member</span>
              <select
                data-testid="admin-concierge-member-a"
                value={memberAUid}
                onChange={(e) => setMemberAUid(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-[#E8DED4] bg-[#FBF9F5] text-sm text-[#1E1B18] font-normal"
              >
                <option value="">Select Member A...</option>
                {eligibleMembers.map((m) => (
                  <option key={m.uid} value={m.uid} disabled={m.uid === memberBUid}>
                    {m.name} ({m.city || m.country}) · {m.email || m.uid}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1.5 text-xs font-medium text-[#1E1B18]">
              <span>Second Member</span>
              <select
                data-testid="admin-concierge-member-b"
                value={memberBUid}
                onChange={(e) => setMemberBUid(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-[#E8DED4] bg-[#FBF9F5] text-sm text-[#1E1B18] font-normal"
              >
                <option value="">Select Member B...</option>
                {eligibleMembers.map((m) => (
                  <option key={m.uid} value={m.uid} disabled={m.uid === memberAUid}>
                    {m.name} ({m.city || m.country}) · {m.email || m.uid}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="block space-y-1.5 text-xs font-medium text-[#1E1B18]">
            <span>Concierge Introduction Note (Optional)</span>
            <textarea
              rows={2}
              maxLength={500}
              data-testid="admin-concierge-note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Warm editorial note shared as the opening intro message in their conversation..."
              className="w-full p-3 rounded-xl border border-[#E8DED4] bg-[#FBF9F5] text-sm text-[#1E1B18] font-normal"
            />
          </label>

          <div className="flex justify-end">
            <button
              type="submit"
              data-testid="admin-concierge-submit"
              disabled={submitting || !memberA || !memberB || memberA.uid === memberB.uid}
              className="min-h-[44px] px-5 rounded-xl bg-[#8C1C30] text-white text-xs sm:text-sm font-semibold hover:bg-[#6E1424] disabled:opacity-60 inline-flex items-center gap-2 cursor-pointer"
            >
              <MessageSquarePlus className="w-4 h-4" />
              <span>{submitting ? 'Introducing...' : 'Introduce & Unlock Chat'}</span>
            </button>
          </div>
        </form>
      )}

      {/* History Ledger */}
      <section
        data-testid="admin-concierge-history"
        className="bg-white border border-[#E8DED4] rounded-2xl overflow-hidden"
      >
        <div className="px-5 py-3.5 border-b border-[#E8DED4] bg-[#FBF9F5] flex items-center justify-between">
          <h3 className="font-editorial text-lg text-[#1E1B18]">
            Concierge Introduction History
          </h3>
          <span className="text-xs text-[#6B4C51] tabular-nums">
            {introductions.length} record{introductions.length === 1 ? '' : 's'}
          </span>
        </div>

        {introductions.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#6B4C51]">
            No concierge introductions recorded yet.
          </div>
        ) : (
          <div className="divide-y divide-[#F0E2E4]">
            {introductions.map((intro) => {
              const a = memberMap.get(intro.userAId);
              const b = memberMap.get(intro.userBId);
              return (
                <div
                  key={intro.id}
                  data-testid={`admin-concierge-item-${intro.id}`}
                  className="p-4 sm:px-5 space-y-1.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-[#1E1B18]">
                      {a?.name ?? intro.userAId} <span className="text-[#C5A059]">&amp;</span>{' '}
                      {b?.name ?? intro.userBId}
                    </p>
                    <span className="text-xs text-[#6B4C51] tabular-nums">
                      {formatIntroTimestamp(intro.createdAtMs)}
                    </span>
                  </div>
                  {intro.note && (
                    <p className="text-xs text-[#1E1B18] bg-[#FBF9F5] border border-[#E8DED4] rounded-xl px-3 py-2">
                      “{intro.note}”
                    </p>
                  )}
                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#6B4C51]">
                    <span>By: {intro.adminEmail || intro.adminId}</span>
                    <span>Conversation: {intro.conversationId}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
