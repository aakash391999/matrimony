import { NextFunction, Request, Response } from 'express';
import { introduceMatch } from '../../services/admin/index.js';
import { getAdminContext } from './helpers.js';

interface IntroduceMatchBody {
  userAId: string;
  userBId: string;
  note?: string;
}

export async function introduceMatchController(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { adminId, ipAddress } = getAdminContext(req);
    const body = req.body as IntroduceMatchBody;
    const result = await introduceMatch({
      userAId: body.userAId,
      userBId: body.userBId,
      note: body.note,
      adminId,
      ipAddress,
    });
    res.status(201).json({ data: result });
  } catch (error) {
    next(error);
  }
}
