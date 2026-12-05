import React, { useMemo, useState } from 'react';
import { Camera, CheckCircle2, Clock, XCircle } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import { moderateMemberPhoto } from '../../services/adminService';
import type {
  AdminMemberRecord,
  PhotoModerationStatus,
  ToastItem,
} from '../../types/vowelle';
import { EditorialImage } from '../ui/Primitives';

interface AdminPhotoModerationTabProps {
  members: AdminMemberRecord[];
  currentUid: string;
  currentEmail: string | null;
  onToast: (message: string, tone?: ToastItem['tone']) => void;
}

type PhotoFilter = 'all' | PhotoModerationStatus;

function photoBadgeStyle(status: PhotoModerationStatus): string {
  switch (status) {
    case 'approved':
      return 'bg-[#EBF7F0] text-[#1F7A52] border-[#BCE3CE]';
    case 'pending':
      return 'bg-[#FDF6E7] text-[#8C6B14] border-[#E5C55C]/60';
    case 'rejected':
      return 'bg-[#FDECEC] text-[#B8001F] border-[#F5B8C2]';
  }
}

export const AdminPhotoModerationTab: React.FC<AdminPhotoModerationTabProps> = ({
  members,
  currentUid,
  currentEmail,
  onToast,
}) => {
  const { t } = useLanguage();
  const [filter, setFilter] = useState<PhotoFilter>('all');
  const [notesByUid, setNotesByUid] = useState<Record<string, string>>({});
  const [savingUid, setSavingUid] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const membersWithPhotos = useMemo(() => {
    const PRIORITY: Record<PhotoModerationStatus, number> = {
      pending: 0,
      rejected: 1,
      approved: 2,
    };
    return members
      .filter((m) => m.photoUrl.trim().length > 0)
      .sort((a, b) => {
        const statusA = a.photoModerationStatus ?? 'approved';
        const statusB = b.photoModerationStatus ?? 'approved';
        if (PRIORITY[statusA] !== PRIORITY[statusB]) {
          return PRIORITY[statusA] - PRIORITY[statusB];
        }
        return (b.updatedAtMs || b.createdAtMs) - (a.updatedAtMs || a.createdAtMs);
      });
  }, [members]);

  const counts = useMemo(() => {
    let pending = 0;
    let approved = 0;
    let rejected = 0;
    for (const m of membersWithPhotos) {
      const s = m.photoModerationStatus ?? 'approved';
      if (s === 'pending') pending += 1;
      else if (s === 'rejected') rejected += 1;
      else approved += 1;
    }
    return {
      all: membersWithPhotos.length,
      pending,
      approved,
      rejected,
    };
  }, [membersWithPhotos]);

  const filtered = useMemo(() => {
    if (filter === 'all') return membersWithPhotos;
    return membersWithPhotos.filter(
      (m) => (m.photoModerationStatus ?? 'approved') === filter
    );
  }, [filter, membersWithPhotos]);

  const handleModerate = async (
    member: AdminMemberRecord,
    decision: 'approved' | 'rejected'
  ) => {
    const note = notesByUid[member.uid] ?? member.photoModerationNote ?? '';
    setSavingUid(member.uid);
    setErrorMsg(null);
    try {
      await moderateMemberPhoto({
        targetMember: member,
        decision,
        note,
        adminUid: currentUid,
        adminEmail: currentEmail,
      });
      onToast(
        decision === 'approved'
          ? `Portrait approved for ${member.name}.`
          : `Portrait rejected for ${member.name} and cleared from public discovery.`,
        decision === 'approved' ? 'gold' : 'burgundy'
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to update photo moderation status.';
      setErrorMsg(msg);
      onToast(msg, 'burgundy');
    } finally {
      setSavingUid(null);
    }
  };

  const filterButtons: Array<{ id: PhotoFilter; label: string; count: number }> = [
    { id: 'pending', label: 'Pending', count: counts.pending },
    { id: 'approved', label: 'Approved', count: counts.approved },
    { id: 'rejected', label: 'Rejected', count: counts.rejected },
    { id: 'all', label: 'All Portraits', count: counts.all },
  ];

  return (
    <div data-testid="admin-photos-tab" className="space-y-5">
      <div className="bg-white border border-[#E8DED4] rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Camera className="w-4 h-4 text-[#8C1C30]" />
            <h2 className="font-editorial text-xl text-[#8C1C30]">
              {t('admin.photos.title')}
            </h2>
          </div>
          <p className="text-xs text-[#6B4C51]">{t('admin.photos.subtitle')}</p>
        </div>

        <div className="flex flex-wrap gap-2">
          {filterButtons.map((btn) => {
            const active = filter === btn.id;
            return (
              <button
                key={btn.id}
                type="button"
                data-testid={`admin-photo-filter-${btn.id}`}
                onClick={() => setFilter(btn.id)}
                className={`min-h-[38px] px-3.5 rounded-xl border text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#8C1C30] text-white border-[#8C1C30]'
                    : 'bg-[#FBF9F5] text-[#1E1B18] border-[#E8DED4] hover:border-[#C5A059]'
                }`}
              >
                <span>{btn.label}</span>
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] tabular-nums ${
                    active ? 'bg-white/20 text-white' : 'bg-white text-[#6B4C51]'
                  }`}
                >
                  {btn.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="p-4 rounded-2xl bg-[#FDECEC] border border-[#F5B8C2] text-xs text-[#8C1C30]"
        >
          {errorMsg}
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="bg-white border border-[#E8DED4] rounded-2xl p-10 text-center space-y-3">
          <p className="font-editorial text-xl text-[#1E1B18]">
            No portraits in the {filter === 'all' ? 'directory' : `${filter} queue`}
          </p>
          <p className="text-sm text-[#6B4C51]">
            {filter !== 'all'
              ? 'Switch to All Portraits to review previously moderated member photos.'
              : 'Members who upload a portrait will appear here for visual review.'}
          </p>
          {filter !== 'all' && (
            <button
              type="button"
              onClick={() => setFilter('all')}
              className="min-h-[40px] px-4 rounded-xl bg-[#8C1C30] text-white text-xs font-medium cursor-pointer"
            >
              Show All Portraits
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((member) => {
            const status = member.photoModerationStatus ?? 'approved';
            const noteValue =
              notesByUid[member.uid] ?? member.photoModerationNote ?? '';
            const isSaving = savingUid === member.uid;

            return (
              <article
                key={member.uid}
                data-testid={`admin-photo-card-${member.uid}`}
                className="bg-white border border-[#E8DED4] rounded-2xl overflow-hidden flex flex-col"
              >
                <div className="relative aspect-[4/3] bg-[#FAF4F4] border-b border-[#E8DED4]">
                  <EditorialImage
                    src={member.photoUrl}
                    alt={`${member.name} portrait`}
                    monogram={member.name.slice(0, 2).toUpperCase()}
                    className="w-full h-full"
                  />
                  <span
                    className={`absolute top-3 right-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-[11px] font-semibold capitalize shadow-xs ${photoBadgeStyle(
                      status
                    )}`}
                  >
                    {status === 'pending' && <Clock className="w-3 h-3" />}
                    {status === 'approved' && <CheckCircle2 className="w-3 h-3" />}
                    {status === 'rejected' && <XCircle className="w-3 h-3" />}
                    <span>{status}</span>
                  </span>
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-editorial text-lg text-[#1E1B18] truncate">
                        {member.name}
                      </h3>
                      <span className="text-[11px] text-[#6B4C51] capitalize shrink-0">
                        {member.accountStatus.replace(/_/g, ' ')}
                      </span>
                    </div>
                    <p className="text-xs text-[#6B4C51] truncate">
                      {member.email || member.uid}
                    </p>
                    <p className="text-xs text-[#6B4C51]">
                      {member.city ? `${member.city}, ${member.country}` : member.country}
                    </p>
                  </div>

                  <div className="space-y-2.5">
                    <label className="block text-[11px] font-medium text-[#1E1B18]">
                      Moderation Note
                      <input
                        type="text"
                        maxLength={500}
                        data-testid={`admin-photo-note-${member.uid}`}
                        value={noteValue}
                        onChange={(e) =>
                          setNotesByUid((prev) => ({
                            ...prev,
                            [member.uid]: e.target.value,
                          }))
                        }
                        placeholder="Optional note (visible to member if rejected)..."
                        className="mt-1 w-full min-h-[38px] px-3 rounded-xl border border-[#E8DED4] bg-[#FBF9F5] text-xs text-[#1E1B18] font-normal"
                      />
                    </label>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        data-testid={`admin-photo-approve-${member.uid}`}
                        disabled={isSaving}
                        onClick={() => void handleModerate(member, 'approved')}
                        className="min-h-[40px] px-3 rounded-xl bg-[#1F7A52] text-white text-xs font-semibold hover:bg-[#175F3F] disabled:opacity-60 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{isSaving ? 'Saving...' : 'Approve'}</span>
                      </button>
                      <button
                        type="button"
                        data-testid={`admin-photo-reject-${member.uid}`}
                        disabled={isSaving}
                        onClick={() => void handleModerate(member, 'rejected')}
                        className="min-h-[40px] px-3 rounded-xl bg-[#B8001F] text-white text-xs font-semibold hover:bg-[#8F0018] disabled:opacity-60 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>{isSaving ? 'Saving...' : 'Reject'}</span>
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
