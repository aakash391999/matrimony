import {
  collection,
  doc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  writeBatch,
} from 'firebase/firestore';
import { db } from '../firebase';
import type {
  AppNotification,
  ChatConversation,
  FamilyIntroRequest,
  InterestRecord,
  Profile,
} from '../types/vowelle';

const VALID_ID_REGEX = /^[a-zA-Z0-9_-]{1,128}$/;

export function sanitizeNotificationId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  return cleaned || 'notif_default';
}

function formatNotificationTimestamp(ms?: number, fallback?: string): string {
  if (!ms || !Number.isFinite(ms) || ms <= 0) {
    return fallback || 'Recently';
  }
  const diffMs = Math.max(0, Date.now() - ms);
  const diffMins = Math.floor(diffMs / 60_000);
  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  try {
    return new Date(ms).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  } catch {
    return fallback || 'Recently';
  }
}

export function deriveLiveNotifications(params: {
  uid: string;
  interestRecords: InterestRecord[];
  conversations: ChatConversation[];
  familyIntros: FamilyIntroRequest[];
  profiles: Profile[];
  readIds: Set<string>;
}): AppNotification[] {
  const { uid, interestRecords, conversations, familyIntros, profiles, readIds } = params;
  if (!uid) return [];

  const profileMap = new Map<string, Profile>();
  for (const p of profiles) {
    profileMap.set(p.id, p);
  }
  const getPartnerName = (partnerId: string) =>
    profileMap.get(partnerId)?.name || 'PARINAY Member';

  const notifications: AppNotification[] = [];

  for (const rec of interestRecords) {
    const partnerName = getPartnerName(rec.partnerId);
    if (rec.status === 'received') {
      const id = sanitizeNotificationId(`int_recv_${rec.id}`);
      notifications.push({
        id,
        title: 'New Interest Received',
        body: `${partnerName} expressed interest in connecting with you.`,
        timestamp: formatNotificationTimestamp(rec.updatedAtMs),
        read: readIds.has(id),
        targetTab: 'matches',
        targetProfileId: rec.partnerId,
        createdAtMs: rec.updatedAtMs,
        category: 'interest',
      });
    } else if (rec.status === 'mutual') {
      if (rec.introducedBy) {
        const id = sanitizeNotificationId(`concierge_${rec.id}`);
        notifications.push({
          id,
          title: 'Concierge Introduction',
          body: rec.conciergeNote
            ? `PARINAY Concierge introduced you and ${partnerName}: ${rec.conciergeNote}`
            : `PARINAY Concierge introduced you and ${partnerName}.`,
          timestamp: formatNotificationTimestamp(rec.updatedAtMs),
          read: readIds.has(id),
          targetTab: 'chats',
          targetProfileId: rec.partnerId,
          createdAtMs: rec.updatedAtMs,
          category: 'concierge',
        });
      } else {
        const id = sanitizeNotificationId(`int_mutual_${rec.id}`);
        notifications.push({
          id,
          title: 'Mutual Match Confirmed',
          body: `You and ${partnerName} are now mutually connected.`,
          timestamp: formatNotificationTimestamp(rec.updatedAtMs),
          read: readIds.has(id),
          targetTab: 'matches',
          targetProfileId: rec.partnerId,
          createdAtMs: rec.updatedAtMs,
          category: 'interest',
        });
      }
    }
  }

  for (const conv of conversations) {
    const incomingMsgs = conv.messages.filter((m) => m.senderId !== 'me');
    if (incomingMsgs.length === 0) continue;
    const latestMsg = incomingMsgs[incomingMsgs.length - 1];
    const partnerName = getPartnerName(conv.profileId);
    const id = sanitizeNotificationId(`msg_${conv.id}_${latestMsg.id}`);
    const createdAtMs = latestMsg.createdAtMs ?? conv.updatedAtMs ?? 0;
    const isConciergeIntroMsg =
      latestMsg.type === 'intro' && latestMsg.senderId !== conv.profileId;

    notifications.push({
      id,
      title: isConciergeIntroMsg
        ? 'Concierge Introduction Note'
        : `New Message from ${partnerName}`,
      body: latestMsg.text.slice(0, 140),
      timestamp: formatNotificationTimestamp(createdAtMs, latestMsg.timestamp),
      read: readIds.has(id),
      targetTab: 'chats',
      targetProfileId: conv.profileId,
      createdAtMs,
      category: isConciergeIntroMsg ? 'concierge' : 'message',
    });
  }

  for (const intro of familyIntros) {
    if (intro.status !== 'Pending') continue;
    const partnerName = getPartnerName(intro.profileId);
    const id = sanitizeNotificationId(`fam_intro_${intro.id}`);
    notifications.push({
      id,
      title: 'Family Introduction Request',
      body: `${intro.requestedBy} proposed ${intro.format} with ${partnerName} (${intro.proposedDate}).`,
      timestamp: intro.proposedDate || 'Pending',
      read: readIds.has(id),
      targetTab: 'profile',
      targetProfileId: intro.profileId,
      createdAtMs: 0,
      category: 'family',
    });
  }

  return notifications.sort((a, b) => {
    const diff = (b.createdAtMs ?? 0) - (a.createdAtMs ?? 0);
    if (diff !== 0) return diff;
    return a.id.localeCompare(b.id);
  });
}

export function subscribeToNotificationReadIds(
  uid: string,
  onUpdate: (readIds: Set<string>) => void
): () => void {
  return onSnapshot(
    collection(db, 'users', uid, 'notifications'),
    (snap) => {
      const next = new Set<string>();
      snap.forEach((docSnap) => {
        const data = docSnap.data() as { read?: boolean } | undefined;
        if (data?.read !== false) {
          next.add(docSnap.id);
        }
      });
      onUpdate(next);
    },
    (err) => console.warn('Notifications subscription error:', err)
  );
}

export async function markNotificationReadInFirestore(
  uid: string,
  notifId: string
): Promise<void> {
  const safeId = VALID_ID_REGEX.test(notifId) ? notifId : sanitizeNotificationId(notifId);
  await setDoc(
    doc(db, 'users', uid, 'notifications', safeId),
    {
      id: safeId,
      read: true,
      readAt: serverTimestamp(),
    },
    { merge: true }
  );
}

export async function markAllNotificationsReadInFirestore(
  uid: string,
  notifIds: string[]
): Promise<void> {
  const uniqueIds = Array.from(
    new Set(
      notifIds
        .map((id) => (VALID_ID_REGEX.test(id) ? id : sanitizeNotificationId(id)))
        .filter(Boolean)
    )
  );
  if (uniqueIds.length === 0) return;

  const CHUNK_SIZE = 400;
  for (let i = 0; i < uniqueIds.length; i += CHUNK_SIZE) {
    const chunk = uniqueIds.slice(i, i + CHUNK_SIZE);
    const batch = writeBatch(db);
    for (const safeId of chunk) {
      batch.set(
        doc(db, 'users', uid, 'notifications', safeId),
        {
          id: safeId,
          read: true,
          readAt: serverTimestamp(),
        },
        { merge: true }
      );
    }
    await batch.commit();
  }
}
