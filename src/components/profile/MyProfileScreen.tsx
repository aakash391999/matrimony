import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Crown,
  Edit3,
  HelpCircle,
  Loader2,
  Lock,
  LogOut,
  ShieldCheck,
  Sparkles,
  Upload,
  UserX,
  Users,
} from 'lucide-react';
import { auth } from '../../firebase';
import { uploadProfilePhotoToCloudinary } from '../../utils/cloudinaryUpload';
import { useLanguage } from '../../i18n/LanguageContext';
import type {
  MasterDataMap,
  Profile,
  SubView,
  UserProfile,
  UserRole,
} from '../../types/vowelle';
import { calculateProfileCompletion, formatHeightDisplay } from '../../utils/matchmaking';
import {
  ConfirmationDialog,
  EditorialImage,
  FormField,
  Modal,
  ProfileCompletionCard,
  VerificationBadge,
} from '../ui/Primitives';

interface MyProfileScreenProps {
  user: UserProfile;
  profiles: Profile[];
  masterDataMap?: MasterDataMap;
  isSignedInWithGoogle?: boolean;
  canAccessAdmin?: boolean;
  staffRole?: UserRole;
  autoOpenEdit?: boolean;
  onAutoOpenHandled?: () => void;
  onUpdateUser: (next: UserProfile) => void;
  onUpdatePhoto?: (photoUrl: string) => Promise<void> | void;
  onUnblockProfile: (profileId: string) => void;
  onOpenSubView: (view: SubView) => void;
  onLogout: () => void;
}

function mergeSelectOptions(masterValues: string[], currentValue?: string): string[] {
  const result: string[] = [];
  const seen = new Set<string>();
  const add = (val?: string) => {
    const clean = (val ?? '').trim();
    if (!clean) return;
    const key = clean.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      result.push(clean);
    }
  };
  add(currentValue);
  for (const v of masterValues) add(v);
  return result;
}

export const MyProfileScreen: React.FC<MyProfileScreenProps> = ({
  user,
  profiles,
  masterDataMap,
  isSignedInWithGoogle = false,
  canAccessAdmin = false,
  staffRole = 'member',
  autoOpenEdit = false,
  onAutoOpenHandled,
  onUpdateUser,
  onUpdatePhoto,
  onUnblockProfile,
  onOpenSubView,
  onLogout,
}) => {
  const { t } = useLanguage();
  const [editOpen, setEditOpen] = useState(false);
  const [editDraft, setEditDraft] = useState<UserProfile>(user);
  const [helpOpen, setHelpOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [logoutConfirm, setLogoutConfirm] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);

  const completion = calculateProfileCompletion(user);
  const blockedProfiles = profiles.filter((p) => user.blockedProfileIds.includes(p.id));

  const lifestyleTags = useMemo(() => {
    const result: string[] = [];
    const seen = new Set<string>();
    const add = (tag: string) => {
      const clean = tag.trim();
      if (!clean) return;
      const key = clean.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        result.push(clean);
      }
    };
    for (const tag of masterDataMap?.lifestyle_tag ?? []) add(tag);
    for (const tag of editDraft.lifestyle ?? []) add(tag);
    return result;
  }, [editDraft.lifestyle, masterDataMap?.lifestyle_tag]);

  const religionOptions = useMemo(
    () => mergeSelectOptions(masterDataMap?.religion ?? [], editDraft.religion),
    [editDraft.religion, masterDataMap?.religion]
  );
  const motherTongueOptions = useMemo(
    () => mergeSelectOptions(masterDataMap?.mother_tongue ?? [], editDraft.motherTongue),
    [editDraft.motherTongue, masterDataMap?.mother_tongue]
  );
  const dietOptions = useMemo(
    () => mergeSelectOptions(masterDataMap?.diet ?? [], editDraft.diet),
    [editDraft.diet, masterDataMap?.diet]
  );
  const maritalStatusOptions = useMemo(
    () => mergeSelectOptions(masterDataMap?.marital_status ?? [], editDraft.maritalStatus),
    [editDraft.maritalStatus, masterDataMap?.marital_status]
  );

  useEffect(() => {
    if (autoOpenEdit) {
      setEditDraft(user);
      setEditOpen(true);
      onAutoOpenHandled?.();
    }
  }, [autoOpenEdit, onAutoOpenHandled, user]);

  const openEditor = () => {
    setEditDraft(user);
    setEditOpen(true);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateUser(editDraft);
    setEditOpen(false);
  };

  const toggleLifestyle = (item: string) => {
    const exists = editDraft.lifestyle.includes(item);
    setEditDraft({
      ...editDraft,
      lifestyle: exists
        ? editDraft.lifestyle.filter((v) => v !== item)
        : [...editDraft.lifestyle, item].slice(0, 15),
    });
  };

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setPhotoError(null);

    const uid = auth.currentUser?.uid;
    if (uid) {
      setUploadingPhoto(true);
      try {
        const result = await uploadProfilePhotoToCloudinary(file, uid);
        if (onUpdatePhoto) {
          await onUpdatePhoto(result.url);
        } else {
          onUpdateUser({ ...user, photoUrl: result.url, photoModerationStatus: 'pending' });
        }
      } catch (err) {
        setPhotoError(
          err instanceof Error ? err.message : 'Unable to upload image right now.'
        );
      } finally {
        setUploadingPhoto(false);
      }
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        if (onUpdatePhoto) {
          void onUpdatePhoto(reader.result);
        } else {
          onUpdateUser({ ...user, photoUrl: reader.result });
        }
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-6">
      {/* Cover & Identity Hero */}
      <section className="bg-white border border-[#F0E2E4] rounded-2xl overflow-hidden">
        <div className="relative h-36 sm:h-48 bg-[#8F0018]">
          <EditorialImage
            src={user.coverUrl}
            alt="Editorial cover backdrop"
            monogram="PARINAY"
            className="w-full h-full object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#240A0E]/65 via-transparent to-transparent" />
          {isSignedInWithGoogle && (
            <span className="absolute top-3 right-3 px-3 py-1 rounded-full bg-[#FFFDFD]/95 border border-[#D4AF37]/50 text-[11px] font-semibold text-[#B8001F] inline-flex items-center gap-1.5 shadow-xs">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#1F7A52]" />
              {t('myProfile.googleSynced')}
            </span>
          )}
        </div>

        <div className="px-5 sm:px-7 pb-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 -mt-12 sm:-mt-14 relative z-10">
            <div className="flex items-end gap-4">
              <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl overflow-hidden border-4 border-white bg-[#FAF4F4] shadow-xs shrink-0">
                <EditorialImage
                  src={user.photoUrl}
                  alt={user.name}
                  monogram={(user.name || 'V').slice(0, 2).toUpperCase()}
                />
              </div>
              <div className="pb-1">
                <h1 className="font-editorial text-2xl sm:text-3xl text-[#B8001F] leading-tight">
                  {user.name}, <span className="tabular-nums">{user.age}</span>
                </h1>
                <p className="text-xs sm:text-sm text-[#6B4C51] mt-0.5">
                  {user.city ? `${user.city}, ${user.country}` : t('myProfile.addCity')} ·{' '}
                  {formatHeightDisplay(user.heightCm).split(' ')[0]}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={openEditor}
              className="self-start sm:self-auto min-h-[44px] px-4 rounded-xl bg-[#B8001F] text-white text-xs sm:text-sm font-medium inline-flex items-center gap-2 hover:bg-[#8F0018] cursor-pointer whitespace-nowrap"
            >
              <Edit3 className="w-4 h-4" />
              <span>{t('myProfile.editProfile')}</span>
            </button>
          </div>

          <div className="mt-4 pt-4 border-t border-[#F0E2E4] flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
            {user.verifications.map((v) => (
              <VerificationBadge key={v} label={v} />
            ))}
          </div>
        </div>
      </section>

      {/* Completion Card */}
      <ProfileCompletionCard
        percentage={completion.percentage}
        missingItems={completion.missingItems}
        onEditClick={openEditor}
        highlightBanner={completion.percentage < 100}
      />

      {/* Quick Access to Luxury Suites */}
      <section
        className={`grid grid-cols-1 gap-3.5 ${
          canAccessAdmin ? 'sm:grid-cols-2 lg:grid-cols-4' : 'sm:grid-cols-3'
        }`}
      >
        <button
          type="button"
          onClick={() => onOpenSubView({ kind: 'membership' })}
          className="text-left p-4 rounded-2xl bg-white border border-[#F0E2E4] hover:border-[#D4AF37] transition-colors space-y-1 cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#B8001F] capitalize">
              {t('myProfile.tierLabel', { tier: user.membershipTier })}
            </span>
            <Crown className="w-4 h-4 text-[#D4AF37]" />
          </div>
          <p className="font-editorial text-lg text-[#240A0E]">{t('sidebar.membership')}</p>
          <p className="text-xs text-[#6B4C51]">{t('myProfile.membershipDesc')}</p>
        </button>

        <button
          type="button"
          onClick={() => onOpenSubView({ kind: 'family-connect' })}
          className="text-left p-4 rounded-2xl bg-white border border-[#F0E2E4] hover:border-[#D4AF37] transition-colors space-y-1 cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#B8001F]">{t('discover.familySubtitle')}</span>
            <Users className="w-4 h-4 text-[#D4AF37]" />
          </div>
          <p className="font-editorial text-lg text-[#240A0E]">{t('sidebar.familyConnect')}</p>
          <p className="text-xs text-[#6B4C51]">{t('myProfile.familyDesc')}</p>
        </button>

        <button
          type="button"
          onClick={() => onOpenSubView({ kind: 'ai-assistant' })}
          className="text-left p-4 rounded-2xl bg-white border border-[#F0E2E4] hover:border-[#D4AF37] transition-colors space-y-1 cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#B8001F]">{t('myProfile.insightsLabel')}</span>
            <Sparkles className="w-4 h-4 text-[#D4AF37]" />
          </div>
          <p className="font-editorial text-lg text-[#240A0E]">{t('sidebar.aiAssistant')}</p>
          <p className="text-xs text-[#6B4C51]">{t('myProfile.aiDesc')}</p>
        </button>

        {canAccessAdmin && (
          <button
            type="button"
            data-testid="profile-admin-console-card"
            onClick={() => onOpenSubView({ kind: 'admin' })}
            className="text-left p-4 rounded-2xl bg-[#1E1B18] text-[#FBF9F5] border border-[#C5A059] hover:bg-[#2C2723] transition-colors space-y-1 cursor-pointer"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#E5C55C] capitalize">
                {t('myProfile.adminEyebrow')} · {staffRole}
              </span>
              <ShieldCheck className="w-4 h-4 text-[#E5C55C]" />
            </div>
            <p className="font-editorial text-lg text-white">{t('myProfile.adminTitle')}</p>
            <p className="text-xs text-[#FBF9F5]/75">{t('myProfile.adminDesc')}</p>
          </button>
        )}
      </section>

      {/* Dossier Sections */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white border border-[#F0E2E4] rounded-2xl p-6 space-y-3">
          <h2 className="font-editorial text-xl text-[#B8001F]">{t('myProfile.aboutMe')}</h2>
          <p className="text-sm text-[#240A0E]/85 leading-relaxed">
            {user.about || t('myProfile.aboutPlaceholder')}
          </p>
        </section>

        <section className="bg-white border border-[#F0E2E4] rounded-2xl p-6 space-y-3">
          <h2 className="font-editorial text-xl text-[#B8001F]">{t('detail.educationCareer')}</h2>
          <dl className="space-y-2.5 text-sm">
            <div>
              <dt className="text-xs text-[#6B4C51]">{t('myProfile.education')}</dt>
              <dd className="font-medium text-[#240A0E]">
                {user.education || t('common.notAddedYet')}
                {user.institution ? ` · ${user.institution}` : ''}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#6B4C51]">{t('myProfile.careerLabel')}</dt>
              <dd className="font-medium text-[#240A0E]">
                {user.profession || t('common.notAddedYet')}
                {user.company ? ` · ${user.company}` : ''}
              </dd>
            </div>
          </dl>
        </section>

        <section className="bg-white border border-[#F0E2E4] rounded-2xl p-6 space-y-3">
          <h2 className="font-editorial text-xl text-[#B8001F]">{t('myProfile.familyBackground')}</h2>
          <p className="text-sm text-[#240A0E]/85 leading-relaxed">
            {user.familySummary || t('myProfile.familyPlaceholder')}
          </p>
          <p className="text-xs text-[#6B4C51]">{t('detail.managedBy', { role: user.managedBy })}</p>
        </section>

        <section className="bg-white border border-[#F0E2E4] rounded-2xl p-6 space-y-3">
          <h2 className="font-editorial text-xl text-[#B8001F]">{t('search.lifestyle')}</h2>
          <p className="text-xs text-[#6B4C51]">
            {user.diet} · {user.motherTongue} · {user.maritalStatus}
            {user.religion ? ` · ${user.religion}` : ''}
          </p>
          <p className="text-sm text-[#240A0E] leading-relaxed">
            {user.lifestyle.length > 0
              ? user.lifestyle.join('  ·  ')
              : t('myProfile.lifestyleInterests')}
          </p>
        </section>

        <section className="bg-white border border-[#F0E2E4] rounded-2xl p-6 space-y-3">
          <h2 className="font-editorial text-xl text-[#B8001F]">{t('myProfile.partnerPreferences')}</h2>
          <p className="text-sm text-[#240A0E]/85 leading-relaxed">
            {user.partnerPreferencesSummary || t('myProfile.partnerPlaceholder')}
          </p>
        </section>

        <section className="bg-white border border-[#F0E2E4] rounded-2xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="font-editorial text-xl text-[#B8001F]">Photos & Videos</h2>
              {(user.photoUrl || user.photoModerationStatus) && (
                <span
                  data-testid="photo-moderation-badge"
                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                    user.photoModerationStatus === 'rejected'
                      ? 'bg-[#FDF0F2] text-[#B8001F] border-[#B8001F]/30'
                      : user.photoModerationStatus === 'pending'
                      ? 'bg-[#FBF0D1] text-[#8C6B14] border-[#D4AF37]/50'
                      : 'bg-[#EBF7F0] text-[#1F7A52] border-[#1F7A52]/25'
                  }`}
                >
                  {user.photoModerationStatus === 'rejected' ? (
                    <>
                      <AlertTriangle className="w-3 h-3" aria-hidden="true" />
                      <span>Photo Rejected</span>
                    </>
                  ) : user.photoModerationStatus === 'pending' ? (
                    <>
                      <Clock className="w-3 h-3" aria-hidden="true" />
                      <span>Pending Review</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                      <span>Photo Approved</span>
                    </>
                  )}
                </span>
              )}
            </div>
            <label className="min-h-[40px] px-3.5 rounded-lg border border-[#F0E2E4] bg-[#FFFDFD] text-xs font-medium text-[#B8001F] inline-flex items-center gap-1.5 hover:bg-[#FAF4F4] cursor-pointer">
              {uploadingPhoto ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#B8001F]" />
              ) : (
                <Upload className="w-3.5 h-3.5 text-[#D4AF37]" />
              )}
              <span>{uploadingPhoto ? 'Uploading...' : 'Update Portrait'}</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                disabled={uploadingPhoto}
                onChange={handlePhotoChange}
                className="sr-only"
              />
            </label>
          </div>
          {user.photoModerationStatus === 'rejected' && (
            <div
              role="status"
              data-testid="photo-moderation-note"
              className="p-3 rounded-xl bg-[#FDF0F2] border border-[#B8001F]/25 text-xs text-[#7D0015] leading-relaxed"
            >
              <strong>Portrait requires update:</strong>{' '}
              {user.photoModerationNote ||
                'Your previous portrait was not approved by moderation. Please upload a clear, recent solo portrait.'}
            </div>
          )}
          {photoError && (
            <p role="alert" className="text-xs text-[#B8001F]">
              {photoError}
            </p>
          )}
          <div className="grid grid-cols-3 gap-3">
            <div className="aspect-[3/4] rounded-xl overflow-hidden border border-[#F0E2E4] bg-[#FAF4F4]">
              <EditorialImage
                src={user.photoUrl}
                alt="Primary portrait"
                monogram={(user.name || 'V').slice(0, 2).toUpperCase()}
              />
            </div>
            <div className="aspect-[3/4] rounded-xl overflow-hidden border border-[#F0E2E4] bg-[#FAF4F4]">
              <EditorialImage
                alt="Private family gallery slot"
                monogram="02"
                subtitle="Private Album"
                isPrivate
              />
            </div>
            <div className="aspect-[3/4] rounded-xl overflow-hidden border border-dashed border-[#D4AF37] bg-[#FFFDFD] flex flex-col items-center justify-center p-2 text-center">
              <span className="text-xs font-medium text-[#240A0E]">Voice / Video Intro</span>
              <span className="text-[11px] text-[#6B4C51] mt-1">Optional</span>
            </div>
          </div>
        </section>
      </div>

      {/* Settings & Privacy */}
      <section className="bg-white border border-[#F0E2E4] rounded-2xl p-6 space-y-5">
        <div className="flex items-center gap-2">
          <Lock className="w-4 h-4 text-[#D4AF37]" />
          <h2 className="font-editorial text-2xl text-[#B8001F]">{t('myProfile.privacyTitle')}</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label
              htmlFor="privacy-visibility"
              className="block text-xs font-medium text-[#240A0E] mb-1.5"
            >
              {t('myProfile.profileVisibility')}
            </label>
            <select
              id="privacy-visibility"
              value={user.privacy.profileVisibility}
              onChange={(e) =>
                onUpdateUser({
                  ...user,
                  privacy: {
                    ...user.privacy,
                    profileVisibility: e.target.value as UserProfile['privacy']['profileVisibility'],
                  },
                })
              }
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#F0E2E4] bg-[#FFFDFD] text-sm text-[#240A0E]"
            >
              <option value="Verified Members Only">Verified Members Only</option>
              <option value="Mutual Matches Only">Mutual Matches Only</option>
              <option value="All Members">All Members</option>
            </select>
          </div>

          <div className="space-y-2">
            <label className="flex items-center justify-between gap-3 min-h-[44px] cursor-pointer">
              <span className="text-sm text-[#240A0E]">{t('myProfile.photoProtectionLabel')}</span>
              <input
                type="checkbox"
                checked={user.privacy.photoProtection}
                onChange={(e) =>
                  onUpdateUser({
                    ...user,
                    privacy: { ...user.privacy, photoProtection: e.target.checked },
                  })
                }
                className="w-5 h-5 accent-[#B8001F] cursor-pointer"
              />
            </label>
            <label className="flex items-center justify-between gap-3 min-h-[44px] cursor-pointer">
              <span className="text-sm text-[#240A0E]">{t('myProfile.hideLastActive')}</span>
              <input
                type="checkbox"
                checked={user.privacy.hideLastActive}
                onChange={(e) =>
                  onUpdateUser({
                    ...user,
                    privacy: { ...user.privacy, hideLastActive: e.target.checked },
                  })
                }
                className="w-5 h-5 accent-[#B8001F] cursor-pointer"
              />
            </label>
          </div>
        </div>

        {/* Blocked Users */}
        <div className="pt-4 border-t border-[#F0E2E4] space-y-2.5">
          <div className="flex items-center gap-2 text-sm font-medium text-[#240A0E]">
            <UserX className="w-4 h-4 text-[#6B4C51]" />
            <span>{t('myProfile.blockedProfiles')} ({blockedProfiles.length})</span>
          </div>
          {blockedProfiles.length === 0 ? (
            <p className="text-xs text-[#6B4C51]">You have not blocked any profiles.</p>
          ) : (
            <div className="space-y-2">
              {blockedProfiles.map((bp) => (
                <div
                  key={bp.id}
                  className="flex items-center justify-between p-3 rounded-xl bg-[#FFFDFD] border border-[#F0E2E4]"
                >
                  <span className="text-sm text-[#240A0E]">
                    {bp.name} · {bp.city}
                  </span>
                  <button
                    type="button"
                    onClick={() => onUnblockProfile(bp.id)}
                    className="min-h-[36px] px-3 text-xs font-semibold text-[#B8001F] hover:underline cursor-pointer"
                  >
                    {t('myProfile.unblock')}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Utility Links */}
        <div className="pt-4 border-t border-[#F0E2E4] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <button
            type="button"
            onClick={() => onOpenSubView({ kind: 'membership' })}
            className="min-h-[44px] px-4 rounded-xl border border-[#F0E2E4] bg-[#FFFDFD] text-sm font-medium text-[#240A0E] hover:bg-[#FAF4F4] inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Crown className="w-4 h-4 text-[#D4AF37]" />
            <span>{t('sidebar.membership')}</span>
          </button>

          <button
            type="button"
            onClick={() => setAccountOpen(true)}
            className="min-h-[44px] px-4 rounded-xl border border-[#F0E2E4] bg-[#FFFDFD] text-sm font-medium text-[#240A0E] hover:bg-[#FAF4F4] inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4 text-[#D4AF37]" />
            <span>{t('myProfile.accountSettings')}</span>
          </button>

          <button
            type="button"
            onClick={() => setHelpOpen(true)}
            className="min-h-[44px] px-4 rounded-xl border border-[#F0E2E4] bg-[#FFFDFD] text-sm font-medium text-[#240A0E] hover:bg-[#FAF4F4] inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <HelpCircle className="w-4 h-4 text-[#D4AF37]" />
            <span>{t('myProfile.helpGuidance')}</span>
          </button>

          <button
            type="button"
            onClick={() => setLogoutConfirm(true)}
            className="min-h-[44px] px-4 rounded-xl border border-[#B8001F]/35 bg-white text-sm font-medium text-[#B8001F] hover:bg-[#B8001F] hover:text-white transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>{t('myProfile.signOut')}</span>
          </button>
        </div>
      </section>

      {/* Complete / Edit Profile Modal */}
      <Modal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title={t('myProfile.editModalTitle')}
        subtitle={t('myProfile.editModalSubtitle')}
        maxWidthClass="max-w-xl"
      >
        <form onSubmit={handleSaveEdit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <FormField id="edit-name" label={t('myProfile.fullName')}>
              <input
                id="edit-name"
                type="text"
                required
                value={editDraft.name}
                onChange={(e) => setEditDraft({ ...editDraft, name: e.target.value })}
                className="w-full min-h-[44px] px-3.5 rounded-lg border border-[#F0E2E4] bg-white text-sm"
              />
            </FormField>
            <FormField id="edit-age" label={t('myProfile.age')}>
              <input
                id="edit-age"
                type="number"
                min={18}
                max={90}
                value={editDraft.age}
                onChange={(e) =>
                  setEditDraft({ ...editDraft, age: Number(e.target.value) || 28 })
                }
                className="w-full min-h-[44px] px-3.5 rounded-lg border border-[#F0E2E4] bg-white text-sm tabular-nums"
              />
            </FormField>
            <FormField id="edit-city" label={t('myProfile.city')}>
              <input
                id="edit-city"
                type="text"
                list="myprofile-city-options"
                value={editDraft.city}
                onChange={(e) => setEditDraft({ ...editDraft, city: e.target.value })}
                className="w-full min-h-[44px] px-3.5 rounded-lg border border-[#F0E2E4] bg-white text-sm"
              />
              <datalist id="myprofile-city-options">
                {(masterDataMap?.city ?? []).map((item) => (
                  <option key={item} value={item} />
                ))}
              </datalist>
            </FormField>
            <FormField id="edit-country" label={t('myProfile.country')}>
              <input
                id="edit-country"
                type="text"
                list="myprofile-country-options"
                value={editDraft.country}
                onChange={(e) => setEditDraft({ ...editDraft, country: e.target.value })}
                className="w-full min-h-[44px] px-3.5 rounded-lg border border-[#F0E2E4] bg-white text-sm"
              />
              <datalist id="myprofile-country-options">
                {(masterDataMap?.country ?? []).map((item) => (
                  <option key={item} value={item} />
                ))}
              </datalist>
            </FormField>
            <FormField id="edit-religion" label={t('myProfile.religion')}>
              <select
                id="edit-religion"
                value={editDraft.religion ?? ''}
                onChange={(e) => setEditDraft({ ...editDraft, religion: e.target.value })}
                className="w-full min-h-[44px] px-3 rounded-lg border border-[#F0E2E4] bg-white text-sm"
              >
                {!editDraft.religion && <option value="">Select religion...</option>}
                {religionOptions.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField id="edit-community" label={t('myProfile.community')}>
              <input
                id="edit-community"
                type="text"
                list="myprofile-community-options"
                value={editDraft.community ?? ''}
                onChange={(e) => setEditDraft({ ...editDraft, community: e.target.value })}
                placeholder="e.g., Cosmopolitan, Iyer..."
                className="w-full min-h-[44px] px-3.5 rounded-lg border border-[#F0E2E4] bg-white text-sm"
              />
              <datalist id="myprofile-community-options">
                {(masterDataMap?.community ?? []).map((item) => (
                  <option key={item} value={item} />
                ))}
              </datalist>
            </FormField>
            <FormField id="edit-tongue" label={t('myProfile.motherTongue')}>
              <select
                id="edit-tongue"
                value={editDraft.motherTongue}
                onChange={(e) => setEditDraft({ ...editDraft, motherTongue: e.target.value })}
                className="w-full min-h-[44px] px-3 rounded-lg border border-[#F0E2E4] bg-white text-sm"
              >
                {!editDraft.motherTongue && <option value="">Select mother tongue...</option>}
                {motherTongueOptions.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField id="edit-marital" label={t('myProfile.maritalStatus')}>
              <select
                id="edit-marital"
                value={editDraft.maritalStatus}
                onChange={(e) => setEditDraft({ ...editDraft, maritalStatus: e.target.value })}
                className="w-full min-h-[44px] px-3 rounded-lg border border-[#F0E2E4] bg-white text-sm"
              >
                {!editDraft.maritalStatus && <option value="">Select status...</option>}
                {maritalStatusOptions.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField id="edit-diet" label={t('myProfile.diet')}>
              <select
                id="edit-diet"
                value={editDraft.diet}
                onChange={(e) => setEditDraft({ ...editDraft, diet: e.target.value })}
                className="w-full min-h-[44px] px-3 rounded-lg border border-[#F0E2E4] bg-white text-sm"
              >
                {!editDraft.diet && <option value="">Select diet...</option>}
                {dietOptions.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField id="edit-edu" label={t('myProfile.education')}>
              <input
                id="edit-edu"
                type="text"
                list="myprofile-education-options"
                value={editDraft.education}
                onChange={(e) => setEditDraft({ ...editDraft, education: e.target.value })}
                placeholder="e.g., MBA, MArch, MD"
                className="w-full min-h-[44px] px-3.5 rounded-lg border border-[#F0E2E4] bg-white text-sm"
              />
              <datalist id="myprofile-education-options">
                {(masterDataMap?.education ?? []).map((item) => (
                  <option key={item} value={item} />
                ))}
              </datalist>
            </FormField>
            <FormField id="edit-inst" label={t('myProfile.institution')}>
              <input
                id="edit-inst"
                type="text"
                value={editDraft.institution}
                onChange={(e) => setEditDraft({ ...editDraft, institution: e.target.value })}
                placeholder="e.g., University of Oxford"
                className="w-full min-h-[44px] px-3.5 rounded-lg border border-[#F0E2E4] bg-white text-sm"
              />
            </FormField>
            <FormField id="edit-prof" label={t('myProfile.profession')}>
              <input
                id="edit-prof"
                type="text"
                list="myprofile-profession-options"
                value={editDraft.profession}
                onChange={(e) => setEditDraft({ ...editDraft, profession: e.target.value })}
                placeholder="e.g., Senior Architect"
                className="w-full min-h-[44px] px-3.5 rounded-lg border border-[#F0E2E4] bg-white text-sm"
              />
              <datalist id="myprofile-profession-options">
                {(masterDataMap?.profession ?? []).map((item) => (
                  <option key={item} value={item} />
                ))}
              </datalist>
            </FormField>
            <FormField id="edit-comp" label={t('myProfile.company')}>
              <input
                id="edit-comp"
                type="text"
                value={editDraft.company}
                onChange={(e) => setEditDraft({ ...editDraft, company: e.target.value })}
                placeholder="e.g., Mayfair Studio"
                className="w-full min-h-[44px] px-3.5 rounded-lg border border-[#F0E2E4] bg-white text-sm"
              />
            </FormField>
          </div>

          <FormField id="edit-about" label={t('myProfile.aboutMe')}>
            <textarea
              id="edit-about"
              rows={3}
              value={editDraft.about}
              onChange={(e) => setEditDraft({ ...editDraft, about: e.target.value })}
              placeholder="Share your values, passions, and what a fulfilling life looks like to you..."
              className="w-full p-3.5 rounded-lg border border-[#F0E2E4] bg-white text-sm"
            />
          </FormField>

          <FormField id="edit-family" label={t('myProfile.familyBackground')}>
            <textarea
              id="edit-family"
              rows={2}
              value={editDraft.familySummary}
              onChange={(e) => setEditDraft({ ...editDraft, familySummary: e.target.value })}
              placeholder="Share a note about your family roots and values..."
              className="w-full p-3.5 rounded-lg border border-[#F0E2E4] bg-white text-sm"
            />
          </FormField>

          <div className="space-y-2">
            <span className="block text-xs font-medium text-[#240A0E]">
              {t('myProfile.lifestyleInterests')}
            </span>
            <div className="flex flex-wrap gap-2">
              {lifestyleTags.length === 0 ? (
                <p className="text-xs text-[#6B4C51]">
                  No lifestyle tags available right now.
                </p>
              ) : (
                lifestyleTags.map((item) => {
                  const active = editDraft.lifestyle.includes(item);
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() => toggleLifestyle(item)}
                      aria-pressed={active}
                      className={`min-h-[38px] px-3 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#B8001F] text-white border-[#B8001F]'
                          : 'bg-white text-[#240A0E] border-[#F0E2E4] hover:border-[#D4AF37]'
                      }`}
                    >
                      {item}
                    </button>
                  );
                })
              )}
            </div>
          </div>

          <FormField id="edit-prefs" label={t('myProfile.partnerPreferences')}>
            <textarea
              id="edit-prefs"
              rows={2}
              value={editDraft.partnerPreferencesSummary}
              onChange={(e) =>
                setEditDraft({ ...editDraft, partnerPreferencesSummary: e.target.value })
              }
              placeholder="Preferred age range, city, values, and family outlook..."
              className="w-full p-3.5 rounded-lg border border-[#F0E2E4] bg-white text-sm"
            />
          </FormField>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setEditOpen(false)}
              className="min-h-[44px] px-5 rounded-xl border border-[#F0E2E4] bg-white text-sm font-medium text-[#240A0E] cursor-pointer"
            >
              {t('common.cancel')}
            </button>
            <button
              type="submit"
              className="min-h-[44px] px-6 rounded-xl bg-[#B8001F] text-white text-sm font-semibold hover:bg-[#8F0018] cursor-pointer"
            >
              {t('myProfile.saveChanges')}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={accountOpen}
        onClose={() => setAccountOpen(false)}
        title={t('myProfile.accountSettings')}
        maxWidthClass="max-w-md"
      >
        <div className="space-y-3 text-sm text-[#6B4C51]">
          <p>
            <strong className="text-[#240A0E]">Registered Email:</strong> {user.email}
          </p>
          <p>
            <strong className="text-[#240A0E]">Registered Phone:</strong>{' '}
            {user.phone || 'Not provided'}
          </p>
          <p>
            <strong className="text-[#240A0E]">Authentication:</strong>{' '}
            {isSignedInWithGoogle ? 'Verified Google Sign-In (Cloud Synced)' : 'Demo Session'}
          </p>
        </div>
      </Modal>

      <Modal
        open={helpOpen}
        onClose={() => setHelpOpen(false)}
        title={t('myProfile.helpTitle')}
        subtitle={t('myProfile.helpSubtitle')}
        maxWidthClass="max-w-md"
      >
        <div className="space-y-3 text-sm text-[#6B4C51] leading-relaxed">
          <p>
            Our Member Care & Trust desk responds within 4 hours for verification updates, privacy
            requests, or family introduction guidance.
          </p>
          <p className="text-xs text-[#240A0E] font-medium">
            Concierge Email (Illustrative): care@parinay.example
          </p>
        </div>
      </Modal>

      <ConfirmationDialog
        open={logoutConfirm}
        title={t('myProfile.signOutTitle')}
        description={t('myProfile.signOutDesc')}
        confirmLabel={t('myProfile.signOut')}
        tone="burgundy"
        onConfirm={() => {
          setLogoutConfirm(false);
          onLogout();
        }}
        onCancel={() => setLogoutConfirm(false)}
      />
    </div>
  );
};
