import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import {
  adminMemberToUserProfile,
  clampString,
  db,
  getCanonicalConversationId,
  handleFirestoreError,
  OperationType,
  sanitizeUserRole,
  timestampToMs,
  userProfileToPublicDoc,
} from '../firebase';
import type {
  AdminAnalyticsSnapshot,
  AdminAuditLogRecord,
  AdminMemberRecord,
  ConciergeIntroductionRecord,
  MasterDataType,
  UserRole,
} from '../types/vowelle';
import { DEFAULT_MASTER_DATA_SEED } from './masterDataService';

function safeAdminEmail(email?: string | null): string {
  return clampString(email ?? '', 180) || 'staff@parinay.example';
}

function makeSeedDocId(type: MasterDataType, value: string): string {
  const slug = value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 80);
  return `seed_${type}_${slug || 'item'}`.slice(0, 128);
}

export async function updateAdminMemberRole(params: {
  targetMember: AdminMemberRecord;
  role: UserRole;
  adminUid: string;
  adminEmail?: string | null;
}): Promise<void> {
  const { targetMember, role, adminUid, adminEmail } = params;
  const targetUid = targetMember.uid;
  if (targetUid === adminUid) {
    throw new Error('You cannot change your own staff role.');
  }

  const sanitizedRole = sanitizeUserRole(role);
  const batch = writeBatch(db);
  batch.update(doc(db, 'users', targetUid), {
    role: sanitizedRole,
    updatedAt: serverTimestamp(),
    adminUpdatedAt: serverTimestamp(),
    adminUpdatedBy: adminUid,
  });
  batch.set(doc(collection(db, 'adminAuditLogs')), {
    adminId: adminUid,
    adminEmail: safeAdminEmail(adminEmail),
    action: 'assign_role',
    targetUid,
    metadata: {
      previousRole: targetMember.role,
      role: sanitizedRole,
    },
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${targetUid}`);
  }
}

export async function moderateMemberPhoto(params: {
  targetMember: AdminMemberRecord;
  decision: 'approved' | 'rejected';
  note?: string;
  adminUid: string;
  adminEmail?: string | null;
}): Promise<void> {
  const { targetMember, decision, note, adminUid, adminEmail } = params;
  const targetUid = targetMember.uid;
  const sanitizedNote = clampString(note, 500);

  const publicProjection = userProfileToPublicDoc(
    targetUid,
    adminMemberToUserProfile(targetMember),
    {
      includeModerationFields: true,
      photoModerationStatus: decision,
      verifications: targetMember.verifications,
      accountStatus: targetMember.accountStatus,
      verificationStatus: targetMember.verificationStatus,
      isVerified: targetMember.isVerified,
    }
  );

  const batch = writeBatch(db);
  batch.update(doc(db, 'users', targetUid), {
    photoModerationStatus: decision,
    photoModerationNote: sanitizedNote,
    photoModeratedAt: serverTimestamp(),
    photoModeratedBy: adminUid,
    updatedAt: serverTimestamp(),
    adminUpdatedAt: serverTimestamp(),
    adminUpdatedBy: adminUid,
  });
  batch.set(doc(db, 'publicProfiles', targetUid), publicProjection, { merge: true });
  batch.set(doc(collection(db, 'adminAuditLogs')), {
    adminId: adminUid,
    adminEmail: safeAdminEmail(adminEmail),
    action: decision === 'approved' ? 'approve_photo' : 'reject_photo',
    targetUid,
    metadata: {
      previousStatus: targetMember.photoModerationStatus ?? 'approved',
      photoModerationStatus: decision,
      photoModerationNote: sanitizedNote,
    },
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${targetUid}`);
  }
}

export async function createMasterDataItem(params: {
  type: MasterDataType;
  value: string;
  sortOrder?: number;
  isActive?: boolean;
  adminUid: string;
  adminEmail?: string | null;
}): Promise<string> {
  const { type, value, sortOrder = 100, isActive = true, adminUid, adminEmail } = params;
  const cleanValue = clampString(value, 80);
  if (!cleanValue) {
    throw new Error('Value is required for master data entry.');
  }
  const safeSortOrder = Math.max(0, Math.min(10000, Math.round(Number(sortOrder) || 0)));
  const itemRef = doc(collection(db, 'masterData'));

  const batch = writeBatch(db);
  batch.set(itemRef, {
    type,
    value: cleanValue,
    isActive: Boolean(isActive),
    sortOrder: safeSortOrder,
    isDeleted: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    updatedBy: adminUid,
  });
  batch.set(doc(collection(db, 'adminAuditLogs')), {
    adminId: adminUid,
    adminEmail: safeAdminEmail(adminEmail),
    action: 'add_master_data',
    targetUid: itemRef.id,
    metadata: {
      type,
      value: cleanValue,
      sortOrder: safeSortOrder,
      isActive: Boolean(isActive),
    },
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    return itemRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `masterData/${itemRef.id}`);
  }
}

export async function updateMasterDataItem(params: {
  itemId: string;
  type: MasterDataType;
  value: string;
  isActive: boolean;
  sortOrder: number;
  adminUid: string;
  adminEmail?: string | null;
}): Promise<void> {
  const { itemId, type, value, isActive, sortOrder, adminUid, adminEmail } = params;
  const cleanValue = clampString(value, 80);
  if (!cleanValue) {
    throw new Error('Value is required for master data entry.');
  }
  const safeSortOrder = Math.max(0, Math.min(10000, Math.round(Number(sortOrder) || 0)));

  const batch = writeBatch(db);
  batch.update(doc(db, 'masterData', itemId), {
    type,
    value: cleanValue,
    isActive: Boolean(isActive),
    sortOrder: safeSortOrder,
    isDeleted: false,
    updatedAt: serverTimestamp(),
    updatedBy: adminUid,
  });
  batch.set(doc(collection(db, 'adminAuditLogs')), {
    adminId: adminUid,
    adminEmail: safeAdminEmail(adminEmail),
    action: 'update_master_data',
    targetUid: itemId,
    metadata: {
      type,
      value: cleanValue,
      isActive: Boolean(isActive),
      sortOrder: safeSortOrder,
    },
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `masterData/${itemId}`);
  }
}

export async function deleteMasterDataItem(params: {
  itemId: string;
  type: MasterDataType;
  value: string;
  adminUid: string;
  adminEmail?: string | null;
}): Promise<void> {
  const { itemId, type, value, adminUid, adminEmail } = params;
  const batch = writeBatch(db);
  batch.update(doc(db, 'masterData', itemId), {
    isActive: false,
    isDeleted: true,
    updatedAt: serverTimestamp(),
    updatedBy: adminUid,
  });
  batch.set(doc(collection(db, 'adminAuditLogs')), {
    adminId: adminUid,
    adminEmail: safeAdminEmail(adminEmail),
    action: 'delete_master_data',
    targetUid: itemId,
    metadata: {
      type,
      value: clampString(value, 80),
    },
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `masterData/${itemId}`);
  }
}

export async function seedDefaultMasterData(
  adminUid: string,
  adminEmail?: string | null
): Promise<number> {
  try {
    const existingSnap = await getDocs(collection(db, 'masterData'));
    const existingIds = new Set<string>();
    const existingKeys = new Set<string>();
    existingSnap.forEach((d) => {
      existingIds.add(d.id);
      const data = d.data() as { type?: string; value?: string; isDeleted?: boolean };
      if (!data.isDeleted && data.type && data.value) {
        existingKeys.add(`${data.type}::${data.value.trim().toLowerCase()}`);
      }
    });

    const toCreate = DEFAULT_MASTER_DATA_SEED.filter((entry) => {
      const id = makeSeedDocId(entry.type, entry.value);
      const key = `${entry.type}::${entry.value.trim().toLowerCase()}`;
      return !existingIds.has(id) && !existingKeys.has(key);
    });

    if (toCreate.length === 0) return 0;

    const CHUNK_SIZE = 400;
    for (let i = 0; i < toCreate.length; i += CHUNK_SIZE) {
      const chunk = toCreate.slice(i, i + CHUNK_SIZE);
      const batch = writeBatch(db);
      for (const entry of chunk) {
        const id = makeSeedDocId(entry.type, entry.value);
        batch.set(doc(db, 'masterData', id), {
          type: entry.type,
          value: clampString(entry.value, 80),
          isActive: true,
          sortOrder: entry.sortOrder,
          isDeleted: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
          updatedBy: adminUid,
        });
      }
      if (i + CHUNK_SIZE >= toCreate.length) {
        batch.set(doc(collection(db, 'adminAuditLogs')), {
          adminId: adminUid,
          adminEmail: safeAdminEmail(adminEmail),
          action: 'add_master_data',
          targetUid: 'seed_default_taxonomy',
          metadata: {
            seededCount: toCreate.length,
          },
          createdAt: serverTimestamp(),
        });
      }
      await batch.commit();
    }

    return toCreate.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'masterData');
  }
}

export async function introduceConciergeMatch(params: {
  memberA: AdminMemberRecord;
  memberB: AdminMemberRecord;
  note?: string;
  adminUid: string;
  adminEmail?: string | null;
}): Promise<{ conversationId: string; introId: string }> {
  const { memberA, memberB, note, adminUid, adminEmail } = params;
  if (memberA.uid === memberB.uid) {
    throw new Error('Cannot introduce a member to themselves.');
  }
  if (
    memberA.accountStatus === 'suspended' ||
    memberA.accountStatus === 'banned' ||
    memberB.accountStatus === 'suspended' ||
    memberB.accountStatus === 'banned'
  ) {
    throw new Error('Cannot introduce suspended or banned members.');
  }

  const [p0, p1] = [memberA.uid, memberB.uid].sort();
  const conversationId = getCanonicalConversationId(p0, p1);
  const convRef = doc(db, 'conversations', conversationId);
  const fwdRef = doc(db, 'interests', `${p0}_${p1}`);
  const revRef = doc(db, 'interests', `${p1}_${p0}`);
  const cleanNote = clampString(note, 500);
  const email = safeAdminEmail(adminEmail);

  try {
    const [convSnap, fwdSnap, revSnap] = await Promise.all([
      getDoc(convRef),
      getDoc(fwdRef),
      getDoc(revRef),
    ]);

    const batch = writeBatch(db);

    if (fwdSnap.exists()) {
      batch.update(fwdRef, {
        status: 'mutual',
        introducedBy: adminUid,
        conciergeNote: cleanNote,
        updatedAt: serverTimestamp(),
      });
    } else if (revSnap.exists()) {
      batch.update(revRef, {
        status: 'mutual',
        introducedBy: adminUid,
        conciergeNote: cleanNote,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(fwdRef, {
        senderId: p0,
        receiverId: p1,
        status: 'mutual',
        introducedBy: adminUid,
        conciergeNote: cleanNote,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    if (convSnap.exists()) {
      batch.update(convRef, {
        updatedAt: serverTimestamp(),
        introducedBy: adminUid,
        conciergeNote: cleanNote,
      });
    } else {
      batch.set(convRef, {
        participants: [p0, p1],
        introducedBy: adminUid,
        conciergeNote: cleanNote,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    const introText = cleanNote
      ? `PARINAY Concierge Introduction (${memberA.name} & ${memberB.name}): ${cleanNote}`
      : `PARINAY Concierge has introduced ${memberA.name} and ${memberB.name}. Wishing you a warm conversation.`;
    const msgRef = doc(collection(db, 'conversations', conversationId, 'messages'));
    batch.set(msgRef, {
      senderId: adminUid,
      text: clampString(introText, 2000),
      type: 'intro',
      createdAt: serverTimestamp(),
    });

    const introRef = doc(collection(db, 'conciergeIntroductions'));
    batch.set(introRef, {
      userAId: memberA.uid,
      userBId: memberB.uid,
      conversationId,
      note: cleanNote,
      adminId: adminUid,
      adminEmail: email,
      createdAt: serverTimestamp(),
    });

    batch.set(doc(collection(db, 'adminAuditLogs')), {
      adminId: adminUid,
      adminEmail: email,
      action: 'concierge_introduce',
      targetUid: conversationId,
      metadata: {
        userAId: memberA.uid,
        userBId: memberB.uid,
        conversationId,
        introId: introRef.id,
        note: cleanNote,
      },
      createdAt: serverTimestamp(),
    });

    await batch.commit();
    return { conversationId, introId: introRef.id };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `conversations/${conversationId}`);
  }
}

export function subscribeToAdminAuditLogs(
  onUpdate: (logs: AdminAuditLogRecord[]) => void,
  onError?: (err: Error) => void
): () => void {
  const q = query(
    collection(db, 'adminAuditLogs'),
    orderBy('createdAt', 'desc'),
    limit(100)
  );
  return onSnapshot(
    q,
    (snap) => {
      const logs: AdminAuditLogRecord[] = snap.docs.map((d) => {
        const data = d.data() as {
          adminId?: string;
          adminEmail?: string;
          action?: string;
          targetUid?: string;
          metadata?: Record<string, unknown>;
          createdAt?: unknown;
        };
        return {
          id: d.id,
          adminId: data.adminId || '',
          adminEmail: data.adminEmail || '',
          action: data.action || '',
          targetUid: data.targetUid || '',
          metadata: data.metadata && typeof data.metadata === 'object' ? data.metadata : {},
          createdAtMs: timestampToMs(data.createdAt),
        };
      });
      onUpdate(logs);
    },
    (err) => {
      console.error('Admin audit logs subscription error:', err);
      onError?.(err instanceof Error ? err : new Error(String(err)));
    }
  );
}

export function subscribeToConciergeIntroductions(
  onUpdate: (items: ConciergeIntroductionRecord[]) => void,
  onError?: (err: Error) => void
): () => void {
  const q = query(
    collection(db, 'conciergeIntroductions'),
    orderBy('createdAt', 'desc'),
    limit(100)
  );
  return onSnapshot(
    q,
    (snap) => {
      const items: ConciergeIntroductionRecord[] = snap.docs.map((d) => {
        const data = d.data() as {
          userAId?: string;
          userBId?: string;
          conversationId?: string;
          note?: string;
          adminId?: string;
          adminEmail?: string;
          createdAt?: unknown;
        };
        return {
          id: d.id,
          userAId: data.userAId || '',
          userBId: data.userBId || '',
          conversationId: data.conversationId || '',
          note: data.note || '',
          adminId: data.adminId || '',
          adminEmail: data.adminEmail || '',
          createdAtMs: timestampToMs(data.createdAt),
        };
      });
      onUpdate(items);
    },
    (err) => {
      console.error('Concierge introductions subscription error:', err);
      onError?.(err instanceof Error ? err : new Error(String(err)));
    }
  );
}

export function computeAnalyticsFromSnapshots(params: {
  members: AdminMemberRecord[];
  interests: Array<{ status?: string; introducedBy?: string }>;
  conversations: Array<{ updatedAtMs?: number; createdAtMs?: number; introducedBy?: string }>;
  conciergeIntroductionsCount?: number;
  nowMs?: number;
}): AdminAnalyticsSnapshot {
  const { members, interests, conversations, conciergeIntroductionsCount, nowMs = Date.now() } = params;

  let activeMembers = 0;
  let pendingVerification = 0;
  let verifiedMembers = 0;
  let suspendedOrBanned = 0;
  let pendingPhotoModeration = 0;
  let rejectedPhotos = 0;
  const tierDistribution: AdminAnalyticsSnapshot['tierDistribution'] = {
    essential: 0,
    premium: 0,
    elite: 0,
  };

  for (const m of members) {
    if (m.accountStatus === 'active') activeMembers += 1;
    if (m.accountStatus === 'suspended' || m.accountStatus === 'banned') {
      suspendedOrBanned += 1;
    }
    if (m.verificationStatus === 'pending' || m.accountStatus === 'pending_verification') {
      pendingVerification += 1;
    }
    if (m.isVerified) verifiedMembers += 1;
    if (m.photoUrl.trim().length > 0 && m.photoModerationStatus === 'pending') {
      pendingPhotoModeration += 1;
    }
    if (m.photoModerationStatus === 'rejected') {
      rejectedPhotos += 1;
    }
    tierDistribution[m.membershipTier] = (tierDistribution[m.membershipTier] ?? 0) + 1;
  }

  let totalInterests = 0;
  let mutualInterests = 0;
  let conciergeInterestCount = 0;
  for (const item of interests) {
    if (item.status === 'withdrawn') continue;
    totalInterests += 1;
    if (item.status === 'mutual') mutualInterests += 1;
    if (item.introducedBy) conciergeInterestCount += 1;
  }

  const cutoff24h = nowMs - 86_400_000;
  let activeConversations24h = 0;
  let conciergeConvCount = 0;
  for (const c of conversations) {
    const ts = c.updatedAtMs || c.createdAtMs || 0;
    if (ts >= cutoff24h) activeConversations24h += 1;
    if (c.introducedBy) conciergeConvCount += 1;
  }

  const conciergeIntroductions =
    conciergeIntroductionsCount !== undefined
      ? conciergeIntroductionsCount
      : Math.max(conciergeConvCount, conciergeInterestCount);

  return {
    totalMembers: members.length,
    activeMembers,
    pendingVerification,
    verifiedMembers,
    suspendedOrBanned,
    pendingPhotoModeration,
    rejectedPhotos,
    tierDistribution,
    totalInterests,
    mutualInterests,
    mutualMatchRatePct: totalInterests > 0 ? Math.round((mutualInterests / totalInterests) * 100) : 0,
    conciergeIntroductions,
    totalConversations: conversations.length,
    activeConversations24h,
  };
}

export async function fetchAdminAnalytics(
  members: AdminMemberRecord[]
): Promise<AdminAnalyticsSnapshot> {
  try {
    const [interestsSnap, convsSnap, introsSnap] = await Promise.all([
      getDocs(collection(db, 'interests')),
      getDocs(collection(db, 'conversations')),
      getDocs(collection(db, 'conciergeIntroductions')),
    ]);

    const interests = interestsSnap.docs.map(
      (d) => d.data() as { status?: string; introducedBy?: string }
    );
    const conversations = convsSnap.docs.map((d) => {
      const data = d.data() as {
        updatedAt?: unknown;
        createdAt?: unknown;
        introducedBy?: string;
      };
      return {
        updatedAtMs: timestampToMs(data.updatedAt),
        createdAtMs: timestampToMs(data.createdAt),
        introducedBy: data.introducedBy,
      };
    });

    return computeAnalyticsFromSnapshots({
      members,
      interests,
      conversations,
      conciergeIntroductionsCount: introsSnap.size,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'adminAnalytics');
  }
}
