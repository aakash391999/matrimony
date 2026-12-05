import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { app } from '../../src/app.js';
import { User } from '../../src/models/User.js';
import { registerTestDatabaseHooks } from '../setup.js';

registerTestDatabaseHooks();

interface AuthBody {
  token: string;
  user: {
    _id: string;
    auth: {
      email: string;
      role: string;
      accountStatus: string;
    };
    personal: {
      fullName: string;
    };
  };
}

async function registerAndGetToken(payload: {
  email: string;
  password?: string;
  fullName: string;
  lookingFor?: 'Bride' | 'Groom';
  religion?: string;
  city?: string;
  dateOfBirth?: string;
}): Promise<AuthBody> {
  const res = await request(app)
    .post('/api/v1/member/auth/register')
    .send({
      password: 'Password123!',
      ...payload,
    })
    .expect(201);

  return res.body as AuthBody;
}

describe('Member Security & Privacy Integration Tests', () => {
  it('registers, logs in with JWT, and computes profile completion score', async () => {
    const registered = await registerAndGetToken({
      email: 'ananya@vowelle.test',
      fullName: 'Ananya Verma',
      lookingFor: 'Groom',
      religion: 'Hindu',
      city: 'Jaipur',
    });

    expect(registered.token).toBeTruthy();
    expect(registered.user.auth.email).toBe('ananya@vowelle.test');
    expect((registered.user.auth as Record<string, unknown>).passwordHash).toBeUndefined();

    // Duplicate registration rejected with 409
    await request(app)
      .post('/api/v1/member/auth/register')
      .send({
        email: 'ananya@vowelle.test',
        password: 'Password123!',
        fullName: 'Ananya Verma',
      })
      .expect(409);

    // Invalid password rejected with 401
    await request(app)
      .post('/api/v1/member/auth/login')
      .send({
        email: 'ananya@vowelle.test',
        password: 'WrongPassword!',
      })
      .expect(401);

    // Valid login returns JWT
    const loginRes = await request(app)
      .post('/api/v1/member/auth/login')
      .send({
        email: 'ananya@vowelle.test',
        password: 'Password123!',
      })
      .expect(200);

    const token = (loginRes.body as AuthBody).token;
    expect(token).toBeTruthy();

    // Initial completion score
    const initialCompletion = await request(app)
      .get('/api/v1/member/profile/completion')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    const initialPct = (initialCompletion.body as { percentage: number }).percentage;
    expect(initialPct).toBeGreaterThan(0);
    expect(initialPct).toBeLessThan(100);

    // Update profile and verify completion score increases
    await request(app)
      .patch('/api/v1/member/profile')
      .set('Authorization', `Bearer ${token}`)
      .send({
        professional: {
          educationDegree: 'B.Tech',
          university: 'IIT Delhi',
          profession: 'Software Engineer',
          employerOrIndustry: 'Tech',
          incomeRange: '20-30 LPA',
        },
        lifestyle: {
          diet: 'Vegetarian',
          drinking: 'Never',
          smoking: 'Never',
          personalInterests: ['Reading', 'Classical Music'],
        },
      })
      .expect(200);

    const updatedCompletion = await request(app)
      .get('/api/v1/member/profile/completion')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    const updatedBody = updatedCompletion.body as {
      percentage: number;
      completedSections: string[];
    };
    expect(updatedBody.percentage).toBeGreaterThan(initialPct);
    expect(updatedBody.completedSections).toContain('professional');
    expect(updatedBody.completedSections).toContain('lifestyle');
  });

  it('protects private photos until mutual match status is achieved', async () => {
    const userA = await registerAndGetToken({
      email: 'priya@vowelle.test',
      fullName: 'Priya Nair',
    });
    const userB = await registerAndGetToken({
      email: 'kabir@vowelle.test',
      fullName: 'Kabir Mehta',
    });

    await User.findByIdAndUpdate(userA.user._id, {
      $set: {
        media: [
          {
            url: 'https://cdn.vowelle.test/priya-public.jpg',
            publicId: 'priya_public',
            blurredUrl: 'https://cdn.vowelle.test/priya-public-blur.jpg',
            isPrimary: true,
            isPrivate: false,
            isApproved: true,
            watermarkApplied: true,
          },
          {
            url: 'https://cdn.vowelle.test/priya-private.jpg',
            publicId: 'priya_private',
            blurredUrl: 'https://cdn.vowelle.test/priya-private-blur.jpg',
            isPrimary: false,
            isPrivate: true,
            isApproved: true,
            watermarkApplied: true,
          },
        ],
      },
    });

    // Before mutual match: User B sees public url, but private photo is locked with blurredUrl only
    const beforeRes = await request(app)
      .get(`/api/v1/member/profiles/${userA.user._id}`)
      .set('Authorization', `Bearer ${userB.token}`)
      .expect(200);

    const beforeMedia = (
      beforeRes.body as {
        profile: {
          media: Array<{
            isPrivate: boolean;
            locked: boolean;
            url?: string;
            blurredUrl?: string;
          }>;
        };
      }
    ).profile.media;

    expect(beforeMedia).toHaveLength(2);
    const publicBefore = beforeMedia.find((m) => !m.isPrivate);
    const privateBefore = beforeMedia.find((m) => m.isPrivate);

    expect(publicBefore?.locked).toBe(false);
    expect(publicBefore?.url).toBe('https://cdn.vowelle.test/priya-public.jpg');

    expect(privateBefore?.locked).toBe(true);
    expect(privateBefore?.url).toBeUndefined();
    expect(privateBefore?.blurredUrl).toBe('https://cdn.vowelle.test/priya-private-blur.jpg');

    // User B sends interest -> User A accepts -> mutual match
    await request(app)
      .post('/api/v1/member/interests')
      .set('Authorization', `Bearer ${userB.token}`)
      .send({ targetUserId: userA.user._id })
      .expect(201);

    const acceptRes = await request(app)
      .patch(`/api/v1/member/interests/${userB.user._id}`)
      .set('Authorization', `Bearer ${userA.token}`)
      .send({ action: 'accept' })
      .expect(200);

    expect((acceptRes.body as { isMutual: boolean }).isMutual).toBe(true);

    // After mutual match: User B sees private photo url unlocked
    const afterRes = await request(app)
      .get(`/api/v1/member/profiles/${userA.user._id}`)
      .set('Authorization', `Bearer ${userB.token}`)
      .expect(200);

    const afterMedia = (
      afterRes.body as {
        profile: {
          media: Array<{
            isPrivate: boolean;
            locked: boolean;
            url?: string;
          }>;
        };
      }
    ).profile.media;

    const privateAfter = afterMedia.find((m) => m.isPrivate);
    expect(privateAfter?.locked).toBe(false);
    expect(privateAfter?.url).toBe('https://cdn.vowelle.test/priya-private.jpg');
  });

  it('filters search results accurately across multiple criteria', async () => {
    const searcher = await registerAndGetToken({
      email: 'searcher@vowelle.test',
      fullName: 'Vikram Singh',
    });

    const matchCandidate = await registerAndGetToken({
      email: 'match@vowelle.test',
      fullName: 'Meera Rajput',
      lookingFor: 'Groom',
      religion: 'Hindu',
      city: 'Udaipur',
      dateOfBirth: '1997-04-15',
    });

    await User.findByIdAndUpdate(matchCandidate.user._id, {
      $set: {
        isVerified: true,
        'lifestyle.diet': 'Vegetarian',
        'auth.accountStatus': 'active',
      },
    });

    const nonMatchCity = await registerAndGetToken({
      email: 'mumbai@vowelle.test',
      fullName: 'Rhea Kapoor',
      lookingFor: 'Groom',
      religion: 'Hindu',
      city: 'Mumbai',
      dateOfBirth: '1997-04-15',
    });
    await User.findByIdAndUpdate(nonMatchCity.user._id, {
      $set: { isVerified: true, 'lifestyle.diet': 'Vegetarian' },
    });

    const bannedCandidate = await registerAndGetToken({
      email: 'banned@vowelle.test',
      fullName: 'Banned User',
      lookingFor: 'Groom',
      religion: 'Hindu',
      city: 'Udaipur',
      dateOfBirth: '1997-04-15',
    });
    await User.findByIdAndUpdate(bannedCandidate.user._id, {
      $set: {
        isVerified: true,
        'lifestyle.diet': 'Vegetarian',
        'auth.accountStatus': 'banned',
      },
    });

    const res = await request(app)
      .get('/api/v1/member/search')
      .set('Authorization', `Bearer ${searcher.token}`)
      .query({
        lookingFor: 'Groom',
        religion: 'hindu',
        city: 'udaipur',
        diet: 'Vegetarian',
        verifiedOnly: 'true',
        ageMin: 24,
        ageMax: 35,
      })
      .expect(200);

    const body = res.body as {
      profiles: Array<{ _id: string; personal: { fullName: string } }>;
      pagination: { total: number };
    };

    expect(body.pagination.total).toBe(1);
    expect(body.profiles).toHaveLength(1);
    expect(body.profiles[0]?._id).toBe(matchCandidate.user._id);
    expect(body.profiles[0]?.personal.fullName).toBe('Meera Rajput');
  });
});
