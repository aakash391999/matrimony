import http from 'node:http';
import type { AddressInfo } from 'node:net';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { io as createClient, Socket } from 'socket.io-client';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { app } from '../../src/app.js';
import { env } from '../../src/config/env.js';
import { AdminAuditLog } from '../../src/models/AdminAuditLog.js';
import { Conversation } from '../../src/models/Conversation.js';
import { Interest } from '../../src/models/Interest.js';
import { MasterData } from '../../src/models/MasterData.js';
import { User } from '../../src/models/User.js';
import { initSocketServer } from '../../src/sockets/index.js';
import { registerTestDatabaseHooks } from '../setup.js';

registerTestDatabaseHooks();

let httpServer: http.Server;
let baseUrl: string;

beforeAll(async () => {
  httpServer = http.createServer(app);
  initSocketServer(httpServer);
  await new Promise<void>((resolve) => {
    httpServer.listen(0, '127.0.0.1', () => resolve());
  });
  const addr = httpServer.address() as AddressInfo;
  baseUrl = `http://127.0.0.1:${addr.port}`;
});

afterAll(async () => {
  await new Promise<void>((resolve, reject) => {
    httpServer.close((err) => (err ? reject(err) : resolve()));
  });
});

async function createUserWithToken(opts: {
  email: string;
  fullName: string;
  role?: 'member' | 'concierge' | 'moderator' | 'admin' | 'superadmin';
  accountStatus?: 'active' | 'pending_verification' | 'suspended' | 'banned';
  isVerified?: boolean;
  verificationStatus?: 'unverified' | 'pending' | 'verified' | 'rejected';
  verificationNote?: string;
  phone?: string;
  city?: string;
  lookingFor?: 'Bride' | 'Groom';
  membershipTier?: 'essential' | 'premium' | 'elite';
  validUntil?: Date;
}) {
  const passwordHash = await bcrypt.hash('Password123!', 10);
  const user = await User.create({
    auth: {
      email: opts.email,
      ...(opts.phone ? { phone: opts.phone } : {}),
      passwordHash,
      role: opts.role ?? 'member',
      accountStatus: opts.accountStatus ?? 'active',
      lastActiveAt: new Date(),
    },
    personal: {
      fullName: opts.fullName,
      ...(opts.lookingFor ? { lookingFor: opts.lookingFor } : {}),
    },
    ...(opts.city ? { location: { city: opts.city, country: 'India' } } : {}),
    isVerified: opts.isVerified ?? false,
    ...(opts.verificationStatus ? { verificationStatus: opts.verificationStatus } : {}),
    ...(opts.verificationNote ? { verificationNote: opts.verificationNote } : {}),
    ...(opts.membershipTier ? { membershipTier: opts.membershipTier } : {}),
    ...(opts.validUntil ? { validUntil: opts.validUntil } : {}),
  });

  const token = jwt.sign(
    {
      userId: user._id.toString(),
      role: user.auth.role,
      email: user.auth.email,
    },
    env.JWT_SECRET,
    { expiresIn: '1d' }
  );

  return { user, token };
}

describe('Admin Suite & RBAC Integration Tests', () => {
  it('returns 403 Forbidden when a regular member calls /api/v1/admin/* endpoints', async () => {
    const { token: memberToken } = await createUserWithToken({
      email: 'regular@vowelle.test',
      fullName: 'Regular Member',
      role: 'member',
    });

    await request(app)
      .get('/api/v1/admin/analytics')
      .set('Authorization', `Bearer ${memberToken}`)
      .expect(403);

    await request(app)
      .get('/api/v1/admin/users')
      .set('Authorization', `Bearer ${memberToken}`)
      .expect(403);

    await request(app)
      .post('/api/v1/admin/master-data')
      .set('Authorization', `Bearer ${memberToken}`)
      .send({ type: 'city', value: 'Jaipur' })
      .expect(403);
  });

  it('approves pending govt_id verification, sets isVerified=true, and records AdminAuditLog', async () => {
    const { user: adminUser, token: adminToken } = await createUserWithToken({
      email: 'admin@vowelle.test',
      fullName: 'Admin User',
      role: 'admin',
    });

    const { user: pendingUser } = await createUserWithToken({
      email: 'pending@vowelle.test',
      fullName: 'Pending Member',
      accountStatus: 'pending_verification',
      isVerified: false,
    });

    pendingUser.verifications.push({
      docType: 'govt_id',
      status: 'pending',
    });
    await pendingUser.save();

    const pendingRes = await request(app)
      .get('/api/v1/admin/verifications/pending')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    const pendingItems = (pendingRes.body as { data: { items: Array<{ _id: string }> } }).data
      .items;
    expect(pendingItems.some((item) => item._id === pendingUser._id.toString())).toBe(true);

    const reviewRes = await request(app)
      .post(`/api/v1/admin/verifications/${pendingUser._id.toString()}/review`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ docType: 'govt_id', decision: 'verified' })
      .expect(200);

    expect((reviewRes.body as { data: { isVerified: boolean } }).data.isVerified).toBe(true);

    const refreshed = await User.findById(pendingUser._id).lean();
    expect(refreshed?.isVerified).toBe(true);

    const auditLog = await AdminAuditLog.findOne({
      adminId: adminUser._id,
      action: 'verify_document',
      targetId: pendingUser._id,
    }).lean();
    expect(auditLog).not.toBeNull();
  });

  it('hides unapproved photos from search results until admin approves them', async () => {
    const { token: adminToken } = await createUserWithToken({
      email: 'admin-photo@vowelle.test',
      fullName: 'Photo Admin',
      role: 'admin',
    });

    const { token: searcherToken } = await createUserWithToken({
      email: 'searcher-photo@vowelle.test',
      fullName: 'Searcher Member',
    });

    const { user: targetUser } = await createUserWithToken({
      email: 'model-photo@vowelle.test',
      fullName: 'Target Member',
    });

    targetUser.media.push({
      url: 'https://cdn.vowelle.test/unapproved.jpg',
      publicId: 'unapproved_1',
      blurredUrl: 'https://cdn.vowelle.test/unapproved-blur.jpg',
      isPrimary: true,
      isPrivate: false,
      isApproved: false,
      watermarkApplied: true,
    });
    await targetUser.save();

    const photoId = (targetUser.media[0] as unknown as { _id: { toString(): string } })._id.toString();

    // Before approval: unapproved photo is hidden from search results
    const searchBefore = await request(app)
      .get('/api/v1/member/search')
      .set('Authorization', `Bearer ${searcherToken}`)
      .expect(200);

    const targetBefore = (
      searchBefore.body as { profiles: Array<{ _id: string; media: unknown[] }> }
    ).profiles.find((p) => p._id === targetUser._id.toString());
    expect(targetBefore).toBeDefined();
    expect(targetBefore?.media).toHaveLength(0);

    // Admin approves photo
    await request(app)
      .post(`/api/v1/admin/photos/${targetUser._id.toString()}/${photoId}/approve`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ decision: 'approve' })
      .expect(200);

    // After approval: photo appears in search results
    const searchAfter = await request(app)
      .get('/api/v1/member/search')
      .set('Authorization', `Bearer ${searcherToken}`)
      .expect(200);

    const targetAfter = (
      searchAfter.body as {
        profiles: Array<{ _id: string; media: Array<{ url?: string; isApproved: boolean }> }>;
      }
    ).profiles.find((p) => p._id === targetUser._id.toString());
    expect(targetAfter?.media).toHaveLength(1);
    expect(targetAfter?.media[0]?.isApproved).toBe(true);
    expect(targetAfter?.media[0]?.url).toBe('https://cdn.vowelle.test/unapproved.jpg');
  });

  it('supports Master Data CRUD (add Udaipur -> visible in /lookups/cities, update, soft delete)', async () => {
    const { token: adminToken } = await createUserWithToken({
      email: 'admin-master@vowelle.test',
      fullName: 'Master Data Admin',
      role: 'admin',
    });

    // Create Udaipur
    const createRes = await request(app)
      .post('/api/v1/admin/master-data')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ type: 'city', value: 'Udaipur', sortOrder: 1 })
      .expect(201);

    const createdId = (createRes.body as { data: { _id: string } }).data._id;

    // Verify in public lookups
    const lookupAfterCreate = await request(app)
      .get('/api/v1/lookups/cities')
      .expect(200);
    const citiesAfterCreate = (lookupAfterCreate.body as { items: Array<{ value: string }> })
      .items;
    expect(citiesAfterCreate.some((c) => c.value === 'Udaipur')).toBe(true);

    // Update
    const updateRes = await request(app)
      .put(`/api/v1/admin/master-data/${createdId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ value: 'Udaipur City', sortOrder: 2 })
      .expect(200);
    expect((updateRes.body as { data: { value: string } }).data.value).toBe('Udaipur City');

    // Soft delete
    await request(app)
      .delete(`/api/v1/admin/master-data/${createdId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    const deletedDoc = await MasterData.findById(createdId).lean();
    expect(deletedDoc?.isDeleted).toBe(true);

    const lookupAfterDelete = await request(app)
      .get('/api/v1/lookups/cities')
      .expect(200);
    const citiesAfterDelete = (lookupAfterDelete.body as { items: Array<{ _id: string }> })
      .items;
    expect(citiesAfterDelete.some((c) => c._id === createdId)).toBe(false);
  });

  it('bans a user: rejects active JWT on HTTP and disconnects active Socket.io immediately', async () => {
    const { token: adminToken } = await createUserWithToken({
      email: 'admin-ban@vowelle.test',
      fullName: 'Ban Admin',
      role: 'admin',
    });

    const { user: targetUser, token: targetToken } = await createUserWithToken({
      email: 'badactor@vowelle.test',
      fullName: 'Bad Actor',
      role: 'member',
    });

    // Connect target user via Socket.io
    const socket: Socket = createClient(baseUrl, {
      auth: { token: targetToken },
      transports: ['websocket'],
      forceNew: true,
    });

    await new Promise<void>((resolve, reject) => {
      socket.on('connect', () => resolve());
      socket.on('connect_error', (err) => reject(err));
    });

    const statusEventPromise = new Promise<{ status: string }>((resolve) => {
      socket.on('account_status_changed', (payload: { status: string }) => resolve(payload));
    });

    const disconnectPromise = new Promise<string>((resolve) => {
      socket.on('disconnect', (reason: string) => resolve(reason));
    });

    // Admin bans user
    await request(app)
      .patch(`/api/v1/admin/users/${targetUser._id.toString()}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'banned', reason: 'Policy violation' })
      .expect(200);

    const [statusPayload, disconnectReason] = await Promise.all([
      statusEventPromise,
      disconnectPromise,
    ]);

    expect(statusPayload.status).toBe('banned');
    expect(disconnectReason).toBeTruthy();
    expect(socket.connected).toBe(false);
    socket.close();

    // Subsequent HTTP request with the active JWT is rejected with 403
    const httpAfterBan = await request(app)
      .get('/api/v1/member/profile')
      .set('Authorization', `Bearer ${targetToken}`)
      .expect(403);

    expect((httpAfterBan.body as { error: { code: string } }).error.code).toBe(
      'ACCOUNT_BANNED'
    );
  });

  it('returns dashboard analytics and facilitates concierge introductions', async () => {
    const { user: adminUser, token: adminToken } = await createUserWithToken({
      email: 'admin-concierge@vowelle.test',
      fullName: 'Concierge Admin',
      role: 'admin',
    });

    const { user: userA } = await createUserWithToken({
      email: 'concierge-a@vowelle.test',
      fullName: 'Aarav',
    });

    const { user: userB } = await createUserWithToken({
      email: 'concierge-b@vowelle.test',
      fullName: 'Diya',
    });

    const introRes = await request(app)
      .post('/api/v1/admin/concierge/introduce')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        userAId: userA._id.toString(),
        userBId: userB._id.toString(),
        note: 'Curated Elite Match',
      })
      .expect(201);

    const introData = (
      introRes.body as {
        data: {
          interests: Array<{ status: string }>;
          conversation: { _id: string; participants: string[] };
        };
      }
    ).data;

    expect(introData.interests).toHaveLength(2);
    expect(introData.interests.every((i) => i.status === 'mutual')).toBe(true);
    expect(introData.conversation._id).toBeTruthy();

    const mutualCount = await Interest.countDocuments({ status: 'mutual' });
    expect(mutualCount).toBe(2);

    const conv = await Conversation.findById(introData.conversation._id).lean();
    expect(conv).not.toBeNull();

    const auditLog = await AdminAuditLog.findOne({
      adminId: adminUser._id,
      action: 'concierge_introduce',
    }).lean();
    expect(auditLog).not.toBeNull();

    const analyticsRes = await request(app)
      .get('/api/v1/admin/analytics')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    const analytics = (
      analyticsRes.body as {
        data: {
          totalRegisteredMembers: number;
          pendingVerificationQueue: number;
          mutualMatchRate: number;
          dailyMessageVolume: number;
          membershipTierDistribution: Record<string, number>;
        };
      }
    ).data;

    expect(analytics.totalRegisteredMembers).toBeGreaterThanOrEqual(2);
    expect(typeof analytics.pendingVerificationQueue).toBe('number');
    expect(typeof analytics.mutualMatchRate).toBe('number');
    expect(typeof analytics.dailyMessageVolume).toBe('number');
    expect(analytics.membershipTierDistribution).toBeDefined();
  });

  it('supports search, filter aliases, and expanded AdminUserSummary on GET /users and GET /users/:userId', async () => {
    const { token: adminToken } = await createUserWithToken({
      email: 'admin-list@vowelle.test',
      fullName: 'List Admin',
      role: 'admin',
    });

    const { user: matchUser } = await createUserWithToken({
      email: 'ananya.sharma@vowelle.test',
      fullName: 'Ananya Sharma',
      phone: '+919876543210',
      city: 'Mumbai',
      lookingFor: 'Groom',
      accountStatus: 'pending_verification',
      membershipTier: 'elite',
      isVerified: false,
      verificationStatus: 'pending',
    });

    await createUserWithToken({
      email: 'rohan.verma@vowelle.test',
      fullName: 'Rohan Verma',
      phone: '+911122334455',
      city: 'Delhi',
      lookingFor: 'Bride',
      accountStatus: 'active',
      membershipTier: 'essential',
      isVerified: true,
    });

    // Search by phone + status alias + tier alias + verificationStatus + isVerified
    const listRes = await request(app)
      .get('/api/v1/admin/users')
      .query({
        search: '9876543210',
        status: 'pending_verification',
        tier: 'elite',
        verificationStatus: 'pending',
        isVerified: 'false',
        city: 'Mumbai',
      })
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    const listData = (
      listRes.body as {
        data: {
          users: Array<{
            _id: string;
            id: string;
            phone?: string;
            lookingFor?: string;
            verificationStatus: string;
            verifications: unknown[];
            updatedAt: string;
          }>;
        };
      }
    ).data;

    expect(listData.users).toHaveLength(1);
    const listed = listData.users[0];
    expect(listed._id).toBe(matchUser._id.toString());
    expect(listed.id).toBe(matchUser._id.toString());
    expect(listed.phone).toBe('+919876543210');
    expect(listed.lookingFor).toBe('Groom');
    expect(listed.verificationStatus).toBe('pending');
    expect(Array.isArray(listed.verifications)).toBe(true);
    expect(listed.updatedAt).toBeTruthy();

    // GET /users/:userId (200, 404, 400)
    const detailRes = await request(app)
      .get(`/api/v1/admin/users/${matchUser._id.toString()}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    const detail = (detailRes.body as { data: { id: string; email: string } }).data;
    expect(detail.id).toBe(matchUser._id.toString());
    expect(detail.email).toBe('ananya.sharma@vowelle.test');

    await request(app)
      .get('/api/v1/admin/users/507f1f77bcf86cd799439011')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(404);

    await request(app)
      .get('/api/v1/admin/users/not-an-object-id')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(400);
  });

  it('syncs verificationStatus, isVerified, verificationNote, and accountStatus via PATCH /verification and POST /review', async () => {
    const { user: modUser, token: modToken } = await createUserWithToken({
      email: 'mod-verify@vowelle.test',
      fullName: 'Verification Moderator',
      role: 'moderator',
    });

    const { user: memberUser } = await createUserWithToken({
      email: 'verify-target@vowelle.test',
      fullName: 'Verify Target',
      accountStatus: 'pending_verification',
      isVerified: false,
    });
    memberUser.verifications.push({ docType: 'govt_id', status: 'pending' });
    await memberUser.save();
    expect(memberUser.verificationStatus).toBe('pending');

    // Moderator verifies via PATCH /verification with docType
    const verifyRes = await request(app)
      .patch(`/api/v1/admin/users/${memberUser._id.toString()}/verification`)
      .set('Authorization', `Bearer ${modToken}`)
      .send({
        verificationStatus: 'verified',
        note: 'Passport matched',
        docType: 'govt_id',
      })
      .expect(200);

    const verifyData = (
      verifyRes.body as {
        data: {
          userId: string;
          isVerified: boolean;
          verificationStatus: string;
          verificationNote?: string;
          accountStatus: string;
          user: { isVerified: boolean; verificationStatus: string; accountStatus: string };
        };
      }
    ).data;

    expect(verifyData.isVerified).toBe(true);
    expect(verifyData.verificationStatus).toBe('verified');
    expect(verifyData.verificationNote).toBe('Passport matched');
    expect(verifyData.accountStatus).toBe('active');
    expect(verifyData.user.isVerified).toBe(true);
    expect(verifyData.user.accountStatus).toBe('active');

    // Moderator rejects via PATCH /verification
    const rejectRes = await request(app)
      .patch(`/api/v1/admin/users/${memberUser._id.toString()}/verification`)
      .set('Authorization', `Bearer ${modToken}`)
      .send({
        verificationStatus: 'rejected',
        note: 'Document expired',
        docType: 'govt_id',
      })
      .expect(200);

    const rejectData = (
      rejectRes.body as {
        data: {
          isVerified: boolean;
          verificationStatus: string;
          verificationNote?: string;
        };
      }
    ).data;
    expect(rejectData.isVerified).toBe(false);
    expect(rejectData.verificationStatus).toBe('rejected');
    expect(rejectData.verificationNote).toBe('Document expired');

    const auditLog = await AdminAuditLog.findOne({
      adminId: modUser._id,
      action: 'update_verification',
      targetId: memberUser._id,
    }).lean();
    expect(auditLog).not.toBeNull();

    // POST /verifications/:userId/review rejection syncs verificationStatus & verificationNote
    const { user: reviewTarget } = await createUserWithToken({
      email: 'review-reject@vowelle.test',
      fullName: 'Review Reject Target',
      accountStatus: 'pending_verification',
      isVerified: false,
    });
    reviewTarget.verifications.push({ docType: 'passport', status: 'pending' });
    await reviewTarget.save();

    const reviewRejectRes = await request(app)
      .post(`/api/v1/admin/verifications/${reviewTarget._id.toString()}/review`)
      .set('Authorization', `Bearer ${modToken}`)
      .send({
        docType: 'passport',
        decision: 'rejected',
        rejectionReason: 'Image unreadable',
      })
      .expect(200);

    const reviewRejectData = (
      reviewRejectRes.body as {
        data: {
          isVerified: boolean;
          verificationStatus: string;
          verificationNote?: string;
        };
      }
    ).data;
    expect(reviewRejectData.isVerified).toBe(false);
    expect(reviewRejectData.verificationStatus).toBe('rejected');
    expect(reviewRejectData.verificationNote).toBe('Image unreadable');
  });

  it('handles PATCH /tier validUntil Date, undefined preservation, and null unset while restricting moderator to 403', async () => {
    const { token: adminToken } = await createUserWithToken({
      email: 'admin-tier@vowelle.test',
      fullName: 'Tier Admin',
      role: 'admin',
    });

    const { token: modToken } = await createUserWithToken({
      email: 'mod-tier@vowelle.test',
      fullName: 'Tier Mod',
      role: 'moderator',
    });

    const { user: targetUser } = await createUserWithToken({
      email: 'tier-member@vowelle.test',
      fullName: 'Tier Member',
      membershipTier: 'essential',
    });

    // Moderator forbidden on PATCH /tier
    await request(app)
      .patch(`/api/v1/admin/users/${targetUser._id.toString()}/tier`)
      .set('Authorization', `Bearer ${modToken}`)
      .send({ membershipTier: 'elite' })
      .expect(403);

    // Admin sets tier + validUntil Date
    const expiryIso = '2027-06-15T00:00:00.000Z';
    const setRes = await request(app)
      .patch(`/api/v1/admin/users/${targetUser._id.toString()}/tier`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ membershipTier: 'elite', validUntil: expiryIso })
      .expect(200);

    const setData = (
      setRes.body as {
        data: {
          membershipTier: string;
          validUntil?: string;
          user: { membershipTier: string; validUntil?: string };
        };
      }
    ).data;
    expect(setData.membershipTier).toBe('elite');
    expect(setData.validUntil).toBe(expiryIso);
    expect(setData.user.membershipTier).toBe('elite');

    // Admin omits validUntil -> preserves existing validUntil
    const preserveRes = await request(app)
      .patch(`/api/v1/admin/users/${targetUser._id.toString()}/tier`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ membershipTier: 'premium' })
      .expect(200);

    const preserveData = (
      preserveRes.body as {
        data: { membershipTier: string; validUntil?: string };
      }
    ).data;
    expect(preserveData.membershipTier).toBe('premium');
    expect(preserveData.validUntil).toBe(expiryIso);

    // Admin passes validUntil: null -> $unset (does NOT coerce to 1970-01-01)
    const unsetRes = await request(app)
      .patch(`/api/v1/admin/users/${targetUser._id.toString()}/tier`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ membershipTier: 'essential', validUntil: null })
      .expect(200);

    const unsetData = (
      unsetRes.body as {
        data: { membershipTier: string; validUntil?: string | null; user: { validUntil?: string } };
      }
    ).data;
    expect(unsetData.membershipTier).toBe('essential');
    expect(unsetData.validUntil).toBeUndefined();
    expect(unsetData.user.validUntil).toBeUndefined();

    const refreshed = await User.findById(targetUser._id).lean();
    expect(refreshed?.validUntil).toBeUndefined();
  });

  it('allows moderator PATCH /status, rejects self-suspension/ban with 400, and enforces concierge read-only vs non-admin 403', async () => {
    const { user: modUser, token: modToken } = await createUserWithToken({
      email: 'mod-status@vowelle.test',
      fullName: 'Status Moderator',
      role: 'moderator',
    });

    const { token: conciergeToken } = await createUserWithToken({
      email: 'concierge-staff@vowelle.test',
      fullName: 'Concierge Staff',
      role: 'concierge',
    });

    const { token: memberToken } = await createUserWithToken({
      email: 'non-admin@vowelle.test',
      fullName: 'Regular Member 2',
      role: 'member',
    });

    const { user: targetMember } = await createUserWithToken({
      email: 'status-target@vowelle.test',
      fullName: 'Status Target',
      role: 'member',
    });

    // Moderator suspends member -> 200 with user summary
    const suspendRes = await request(app)
      .patch(`/api/v1/admin/users/${targetMember._id.toString()}/status`)
      .set('Authorization', `Bearer ${modToken}`)
      .send({ status: 'suspended', reason: 'Manual review' })
      .expect(200);

    const suspendData = (
      suspendRes.body as {
        data: { userId: string; accountStatus: string; user: { accountStatus: string } };
      }
    ).data;
    expect(suspendData.accountStatus).toBe('suspended');
    expect(suspendData.user.accountStatus).toBe('suspended');

    // Moderator self-ban rejected with 400
    await request(app)
      .patch(`/api/v1/admin/users/${modUser._id.toString()}/status`)
      .set('Authorization', `Bearer ${modToken}`)
      .send({ status: 'banned' })
      .expect(400);

    // Concierge read-only routes succeed (200)
    await request(app)
      .get('/api/v1/admin/analytics')
      .set('Authorization', `Bearer ${conciergeToken}`)
      .expect(200);
    await request(app)
      .get('/api/v1/admin/users')
      .set('Authorization', `Bearer ${conciergeToken}`)
      .expect(200);
    await request(app)
      .get(`/api/v1/admin/users/${targetMember._id.toString()}`)
      .set('Authorization', `Bearer ${conciergeToken}`)
      .expect(200);
    await request(app)
      .get('/api/v1/admin/master-data')
      .set('Authorization', `Bearer ${conciergeToken}`)
      .expect(200);

    // Concierge blocked from moderation, tier, master-data mutations, and audit logs (403)
    await request(app)
      .get('/api/v1/admin/verifications/pending')
      .set('Authorization', `Bearer ${conciergeToken}`)
      .expect(403);
    await request(app)
      .get('/api/v1/admin/audit-logs')
      .set('Authorization', `Bearer ${conciergeToken}`)
      .expect(403);
    await request(app)
      .patch(`/api/v1/admin/users/${targetMember._id.toString()}/status`)
      .set('Authorization', `Bearer ${conciergeToken}`)
      .send({ status: 'active' })
      .expect(403);
    await request(app)
      .patch(`/api/v1/admin/users/${targetMember._id.toString()}/tier`)
      .set('Authorization', `Bearer ${conciergeToken}`)
      .send({ membershipTier: 'elite' })
      .expect(403);
    await request(app)
      .patch(`/api/v1/admin/users/${targetMember._id.toString()}/verification`)
      .set('Authorization', `Bearer ${conciergeToken}`)
      .send({ verificationStatus: 'verified' })
      .expect(403);
    await request(app)
      .post('/api/v1/admin/master-data')
      .set('Authorization', `Bearer ${conciergeToken}`)
      .send({ type: 'city', value: 'Pune' })
      .expect(403);

    // Non-admin member rejected with 403 on new routes too
    await request(app)
      .get(`/api/v1/admin/users/${targetMember._id.toString()}`)
      .set('Authorization', `Bearer ${memberToken}`)
      .expect(403);
    await request(app)
      .patch(`/api/v1/admin/users/${targetMember._id.toString()}/verification`)
      .set('Authorization', `Bearer ${memberToken}`)
      .send({ verificationStatus: 'verified' })
      .expect(403);
    await request(app)
      .patch(`/api/v1/admin/users/${targetMember._id.toString()}/status`)
      .set('Authorization', `Bearer ${memberToken}`)
      .send({ status: 'suspended' })
      .expect(403);
    await request(app)
      .patch(`/api/v1/admin/users/${targetMember._id.toString()}/tier`)
      .set('Authorization', `Bearer ${memberToken}`)
      .send({ membershipTier: 'elite' })
      .expect(403);
  });

  it('preserves verificationStatus="rejected" across unrelated saves and syncs isVerified=false when verificationStatus becomes rejected', async () => {
    const { user } = await createUserWithToken({
      email: 'presave-regression@vowelle.test',
      fullName: 'Presave Regression',
      isVerified: true,
    });
    expect(user.verificationStatus).toBe('verified');

    // Add a pending verification subdoc and reject overall verificationStatus without touching isVerified directly
    user.verifications.push({ docType: 'govt_id', status: 'pending' });
    user.verificationStatus = 'rejected';
    await user.save();

    expect(user.verificationStatus).toBe('rejected');
    expect(user.isVerified).toBe(false);

    // Saving an unrelated field must NOT overwrite verificationStatus='rejected' back to 'pending'
    user.personal.fullName = 'Presave Regression Updated';
    await user.save();

    const reloaded = await User.findById(user._id).lean();
    expect(reloaded?.personal.fullName).toBe('Presave Regression Updated');
    expect(reloaded?.verificationStatus).toBe('rejected');
    expect(reloaded?.isVerified).toBe(false);
  });

  it('ignores empty query params on GET /users, normalizes 1/0 for isVerified, and rejects boolean/numeric validUntil on PATCH /tier', async () => {
    const { token: adminToken } = await createUserWithToken({
      email: 'query-validuntil-admin@vowelle.test',
      fullName: 'Query Admin',
      role: 'admin',
    });

    const { user: verifiedMember } = await createUserWithToken({
      email: 'verified-filter@vowelle.test',
      fullName: 'Verified Filter',
      isVerified: true,
    });

    await createUserWithToken({
      email: 'unverified-filter@vowelle.test',
      fullName: 'Unverified Filter',
      isVerified: false,
    });

    // Empty query strings should succeed with 200 and omit empty optional filters
    const emptyQueryRes = await request(app)
      .get(
        '/api/v1/admin/users?isVerified=&accountStatus=&status=&membershipTier=&tier=&verificationStatus=&role=&page=&limit='
      )
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    expect(
      (emptyQueryRes.body as { data: { users: unknown[] } }).data.users.length
    ).toBeGreaterThanOrEqual(2);

    // isVerified=1 / 0 normalization
    const verifiedRes = await request(app)
      .get('/api/v1/admin/users?isVerified=1')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    const verifiedUsers = (
      verifiedRes.body as { data: { users: Array<{ id: string; isVerified: boolean }> } }
    ).data.users;
    expect(verifiedUsers.some((u) => u.id === verifiedMember._id.toString())).toBe(true);
    expect(verifiedUsers.every((u) => u.isVerified === true)).toBe(true);

    // Reject boolean and raw number validUntil with 400
    await request(app)
      .patch(`/api/v1/admin/users/${verifiedMember._id.toString()}/tier`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ membershipTier: 'premium', validUntil: false })
      .expect(400);

    await request(app)
      .patch(`/api/v1/admin/users/${verifiedMember._id.toString()}/tier`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ membershipTier: 'premium', validUntil: true })
      .expect(400);

    await request(app)
      .patch(`/api/v1/admin/users/${verifiedMember._id.toString()}/tier`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ membershipTier: 'premium', validUntil: 0 })
      .expect(400);
  });
});
