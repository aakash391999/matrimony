import { NextFunction, Request, Response, Router } from 'express';
import { AppError } from '../middlewares/errorHandler.js';
import {
  IMasterData,
  MASTER_DATA_TYPES,
  MasterData,
  MasterDataType,
} from '../models/MasterData.js';

const LOOKUP_TYPE_MAP: Readonly<Record<string, MasterDataType>> = {
  cities: 'city',
  city: 'city',
  religions: 'religion',
  religion: 'religion',
  communities: 'community',
  community: 'community',
  'mother-tongues': 'mother_tongue',
  'mother-tongue': 'mother_tongue',
  mother_tongue: 'mother_tongue',
  mother_tongues: 'mother_tongue',
  educations: 'education',
  education: 'education',
  professions: 'profession',
  profession: 'profession',
  'lifestyle-tags': 'lifestyle_tag',
  'lifestyle-tag': 'lifestyle_tag',
  lifestyle_tag: 'lifestyle_tag',
  lifestyle_tags: 'lifestyle_tag',
};

export const lookupsRouter: Router = Router();

lookupsRouter.get('/', async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const items = await MasterData.find({
      isActive: true,
      isDeleted: false,
    })
      .sort({ sortOrder: 1, value: 1 })
      .select('type value sortOrder')
      .lean();

    const lookups: Record<MasterDataType, Array<Pick<IMasterData, '_id' | 'type' | 'value' | 'sortOrder'>>> = {
      religion: [],
      community: [],
      city: [],
      mother_tongue: [],
      education: [],
      profession: [],
      lifestyle_tag: [],
    };

    for (const item of items) {
      if (MASTER_DATA_TYPES.includes(item.type)) {
        lookups[item.type].push(item);
      }
    }

    res.status(200).json({ lookups });
  } catch (error) {
    next(error);
  }
});

lookupsRouter.get('/:type', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const rawType = String(req.params.type).toLowerCase().trim();
    const mappedType = LOOKUP_TYPE_MAP[rawType];

    if (!mappedType) {
      next(
        new AppError(
          400,
          'INVALID_LOOKUP_TYPE',
          `Unsupported lookup type '${rawType}'. Valid types: ${Object.keys(LOOKUP_TYPE_MAP).join(', ')}`
        )
      );
      return;
    }

    const items = await MasterData.find({
      type: mappedType,
      isActive: true,
      isDeleted: false,
    })
      .sort({ sortOrder: 1, value: 1 })
      .select('type value sortOrder')
      .lean();

    res.status(200).json({
      type: mappedType,
      items,
    });
  } catch (error) {
    next(error);
  }
});
