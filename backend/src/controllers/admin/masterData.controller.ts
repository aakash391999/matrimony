import { NextFunction, Request, Response } from 'express';
import { MasterDataType } from '../../models/index.js';
import {
  createMasterData,
  deleteMasterData,
  listMasterData,
  updateMasterData,
} from '../../services/admin/index.js';
import { getAdminContext } from './helpers.js';

interface CreateMasterDataBody {
  type: MasterDataType;
  value: string;
  sortOrder?: number;
  isActive?: boolean;
}

interface UpdateMasterDataBody {
  value?: string;
  sortOrder?: number;
  isActive?: boolean;
}

export async function listMasterDataController(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const type =
      typeof req.query.type === 'string'
        ? (req.query.type as MasterDataType)
        : undefined;
    const items = await listMasterData(type);
    res.status(200).json({ data: items });
  } catch (error) {
    next(error);
  }
}

export async function createMasterDataController(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { adminId, ipAddress } = getAdminContext(req);
    const body = req.body as CreateMasterDataBody;
    const item = await createMasterData({
      type: body.type,
      value: body.value,
      sortOrder: body.sortOrder,
      isActive: body.isActive,
      adminId,
      ipAddress,
    });
    res.status(201).json({ data: item });
  } catch (error) {
    next(error);
  }
}

export async function updateMasterDataController(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { adminId, ipAddress } = getAdminContext(req);
    const body = req.body as UpdateMasterDataBody;
    const item = await updateMasterData({
      id: String(req.params.id),
      value: body.value,
      sortOrder: body.sortOrder,
      isActive: body.isActive,
      adminId,
      ipAddress,
    });
    res.status(200).json({ data: item });
  } catch (error) {
    next(error);
  }
}

export async function deleteMasterDataController(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { adminId, ipAddress } = getAdminContext(req);
    const item = await deleteMasterData({
      id: String(req.params.id),
      adminId,
      ipAddress,
    });
    res.status(200).json({ data: item });
  } catch (error) {
    next(error);
  }
}
