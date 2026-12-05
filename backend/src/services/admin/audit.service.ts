import { Types } from 'mongoose';
import { AdminAuditLog, IAdminAuditLog } from '../../models/index.js';

export interface RecordAuditLogInput {
  adminId: string;
  action: string;
  targetId?: Types.ObjectId | string;
  metadata?: Record<string, unknown>;
  ipAddress?: string;
}

/**
 * Persists an administrative action in the AdminAuditLog collection.
 */
export async function recordAuditLog(
  input: RecordAuditLogInput
): Promise<IAdminAuditLog> {
  const targetObjectId =
    input.targetId !== undefined
      ? typeof input.targetId === 'string'
        ? new Types.ObjectId(input.targetId)
        : input.targetId
      : undefined;

  return AdminAuditLog.create({
    adminId: new Types.ObjectId(input.adminId),
    action: input.action,
    targetId: targetObjectId,
    metadata: input.metadata,
    ipAddress: input.ipAddress,
  });
}
