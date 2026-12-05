import { NextFunction, Request, Response } from 'express';
import { listAuditLogs } from '../../services/admin/index.js';
import { parsePagination } from './helpers.js';

export async function listAuditLogsController(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { page, limit } = parsePagination(req.query);
    const result = await listAuditLogs({
      page,
      limit,
      action: typeof req.query.action === 'string' ? req.query.action : undefined,
      adminId:
        typeof req.query.adminId === 'string' ? req.query.adminId : undefined,
    });
    res.status(200).json({ data: result });
  } catch (error) {
    next(error);
  }
}
