import { FilterQuery } from 'mongoose';
import { AppError } from '../../middlewares/index.js';
import {
  IMasterData,
  MasterData,
  MasterDataType,
} from '../../models/index.js';
import { recordAuditLog } from './audit.service.js';

export interface CreateMasterDataInput {
  type: MasterDataType;
  value: string;
  sortOrder?: number;
  isActive?: boolean;
  adminId: string;
  ipAddress?: string;
}

export interface UpdateMasterDataInput {
  id: string;
  value?: string;
  sortOrder?: number;
  isActive?: boolean;
  adminId: string;
  ipAddress?: string;
}

export interface DeleteMasterDataInput {
  id: string;
  adminId: string;
  ipAddress?: string;
}

/**
 * Fetches all non-deleted master data items, optionally filtered by type.
 */
export async function listMasterData(
  type?: MasterDataType
): Promise<IMasterData[]> {
  const filter: FilterQuery<IMasterData> = { isDeleted: false };
  if (type) {
    filter.type = type;
  }

  return MasterData.find(filter)
    .sort({ type: 1, sortOrder: 1, value: 1 })
    .lean<IMasterData[]>();
}

/**
 * Creates a new master data lookup entry and records an audit log.
 */
export async function createMasterData(
  input: CreateMasterDataInput
): Promise<IMasterData> {
  const existing = await MasterData.findOne({
    type: input.type,
    value: input.value,
    isDeleted: false,
  }).lean();

  if (existing) {
    throw new AppError(
      409,
      'DUPLICATE_MASTER_DATA',
      `Master data '${input.value}' already exists for type '${input.type}'`
    );
  }

  const item = await MasterData.create({
    type: input.type,
    value: input.value,
    sortOrder: input.sortOrder ?? 0,
    isActive: input.isActive ?? true,
    isDeleted: false,
  });

  await recordAuditLog({
    adminId: input.adminId,
    action: 'add_master_data',
    targetId: item._id,
    metadata: {
      type: item.type,
      value: item.value,
      sortOrder: item.sortOrder,
      isActive: item.isActive,
    },
    ipAddress: input.ipAddress,
  });

  return item;
}

/**
 * Updates an existing non-deleted master data entry and records an audit log.
 */
export async function updateMasterData(
  input: UpdateMasterDataInput
): Promise<IMasterData> {
  const item = await MasterData.findOne({ _id: input.id, isDeleted: false });
  if (!item) {
    throw new AppError(404, 'MASTER_DATA_NOT_FOUND', 'Master data item not found');
  }

  const updates: Record<string, unknown> = {};

  if (input.value !== undefined && input.value !== item.value) {
    const duplicate = await MasterData.findOne({
      _id: { $ne: item._id },
      type: item.type,
      value: input.value,
      isDeleted: false,
    }).lean();

    if (duplicate) {
      throw new AppError(
        409,
        'DUPLICATE_MASTER_DATA',
        `Master data '${input.value}' already exists for type '${item.type}'`
      );
    }

    updates.value = input.value;
    item.value = input.value;
  }

  if (input.sortOrder !== undefined) {
    updates.sortOrder = input.sortOrder;
    item.sortOrder = input.sortOrder;
  }

  if (input.isActive !== undefined) {
    updates.isActive = input.isActive;
    item.isActive = input.isActive;
  }

  await item.save();

  await recordAuditLog({
    adminId: input.adminId,
    action: 'update_master_data',
    targetId: item._id,
    metadata: {
      type: item.type,
      updates,
    },
    ipAddress: input.ipAddress,
  });

  return item;
}

/**
 * Soft-deletes a master data entry and records an audit log.
 */
export async function deleteMasterData(
  input: DeleteMasterDataInput
): Promise<IMasterData> {
  const item = await MasterData.findOne({ _id: input.id, isDeleted: false });
  if (!item) {
    throw new AppError(404, 'MASTER_DATA_NOT_FOUND', 'Master data item not found');
  }

  item.isDeleted = true;
  item.isActive = false;
  await item.save();

  await recordAuditLog({
    adminId: input.adminId,
    action: 'delete_master_data',
    targetId: item._id,
    metadata: {
      type: item.type,
      value: item.value,
    },
    ipAddress: input.ipAddress,
  });

  return item;
}
