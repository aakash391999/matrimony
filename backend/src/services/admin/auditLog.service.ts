import { FilterQuery, Types } from 'mongoose';
import { AdminAuditLog, IAdminAuditLog } from '../../models/index.js';
import { PaginationMeta } from './moderation.service.js';

export interface ListAuditLogsQuery {
  page: number;
  limit: number;
  action?: string;
  adminId?: string;
}

/**
 * Retrieves paginated admin audit logs ordered newest-first.
 */
export async function listAuditLogs(
  query: ListAuditLogsQuery
): Promise<{ logs: IAdminAuditLog[]; pagination: PaginationMeta }> {
  const filter: FilterQuery<IAdminAuditLog> = {};

  if (query.action) {
    filter.action = query.action;
  }

  if (query.adminId) {
    filter.adminId = new Types.ObjectId(query.adminId);
  }

  const skip = (query.page - 1) * query.limit;

  const [logs, total] = await Promise.all([
    AdminAuditLog.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(query.limit)
      .populate('adminId', 'personal.fullName auth.email auth.role')
      .lean<IAdminAuditLog[]>(),
    AdminAuditLog.countDocuments(filter),
  ]);

  return {
    logs,
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit) || 1,
    },
  };
}
