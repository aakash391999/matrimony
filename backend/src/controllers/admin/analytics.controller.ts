import { NextFunction, Request, Response } from 'express';
import { getDashboardAnalytics } from '../../services/admin/index.js';

export async function getAnalyticsController(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const analytics = await getDashboardAnalytics();
    res.status(200).json({ data: analytics });
  } catch (error) {
    next(error);
  }
}
