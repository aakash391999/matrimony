import {
  Interest,
  MEMBERSHIP_TIERS,
  MembershipTier,
  Message,
  User,
} from '../../models/index.js';

export type TierDistribution = Record<MembershipTier, number>;

export interface DashboardAnalytics {
  totalRegisteredMembers: number;
  activeSessionsToday: number;
  pendingVerificationQueue: number;
  mutualMatchRate: number;
  totalInterests: number;
  mutualInterests: number;
  dailyMessageVolume: number;
  membershipTierDistribution: TierDistribution;
}

interface TierAggregationResult {
  _id: MembershipTier;
  count: number;
}

/**
 * Computes platform-wide analytics for the admin dashboard.
 */
export async function getDashboardAnalytics(): Promise<DashboardAnalytics> {
  const startOfDay = new Date();
  startOfDay.setUTCHours(0, 0, 0, 0);

  const [
    totalRegisteredMembers,
    activeSessionsToday,
    pendingVerificationQueue,
    totalInterests,
    mutualInterests,
    dailyMessageVolume,
    tierCounts,
  ] = await Promise.all([
    User.countDocuments({ 'auth.role': 'member' }),
    User.countDocuments({
      'auth.role': 'member',
      'auth.lastActiveAt': { $gte: startOfDay },
    }),
    User.countDocuments({
      verifications: { $elemMatch: { status: 'pending' } },
    }),
    Interest.countDocuments(),
    Interest.countDocuments({ status: 'mutual' }),
    Message.countDocuments({ createdAt: { $gte: startOfDay } }),
    User.aggregate<TierAggregationResult>([
      { $match: { 'auth.role': 'member' } },
      { $group: { _id: '$membershipTier', count: { $sum: 1 } } },
    ]),
  ]);

  const membershipTierDistribution: TierDistribution = {
    essential: 0,
    premium: 0,
    elite: 0,
  };

  for (const entry of tierCounts) {
    if (MEMBERSHIP_TIERS.includes(entry._id)) {
      membershipTierDistribution[entry._id] = entry.count;
    }
  }

  const mutualMatchRate =
    totalInterests > 0
      ? Number(((mutualInterests / totalInterests) * 100).toFixed(2))
      : 0;

  return {
    totalRegisteredMembers,
    activeSessionsToday,
    pendingVerificationQueue,
    mutualMatchRate,
    totalInterests,
    mutualInterests,
    dailyMessageVolume,
    membershipTierDistribution,
  };
}
