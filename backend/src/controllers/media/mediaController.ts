import { NextFunction, Request, Response } from 'express';
import { Types } from 'mongoose';
import { AppError } from '../../middlewares/errorHandler.js';
import { IMediaItem, User } from '../../models/User.js';
import {
  deleteMediaAsset,
  processAndUploadMedia,
} from '../../services/media/mediaService.js';

type MediaSubdocument = IMediaItem & { _id?: Types.ObjectId };

function parseBooleanField(value: unknown, fallback = false): boolean {
  if (typeof value === 'boolean') {
    return value;
  }
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase();
    if (normalized === 'true' || normalized === '1') {
      return true;
    }
    if (normalized === 'false' || normalized === '0') {
      return false;
    }
  }
  return fallback;
}

function extractUploadedFile(req: Request): Express.Multer.File | undefined {
  if (req.file) {
    return req.file;
  }

  const files = req.files;
  if (!files || Array.isArray(files)) {
    return Array.isArray(files) ? files[0] : undefined;
  }

  return files.photo?.[0] ?? files.image?.[0] ?? files.file?.[0];
}

export async function uploadMedia(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError(401, 'UNAUTHORIZED', 'Authentication is required');
    }

    const uploadedFile = extractUploadedFile(req);
    if (!uploadedFile) {
      throw new AppError(400, 'FILE_REQUIRED', 'An image file is required');
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    const isPrivate = parseBooleanField(body.isPrivate, false);
    const isPrimary = parseBooleanField(body.isPrimary, false);

    const user = await User.findById(req.user.userId);
    if (!user) {
      throw new AppError(404, 'USER_NOT_FOUND', 'User not found');
    }

    const processed = await processAndUploadMedia(
      uploadedFile.buffer,
      req.user.userId
    );

    if (isPrimary) {
      for (const existing of user.media) {
        existing.isPrimary = false;
      }
    }

    const newMediaItem: IMediaItem = {
      url: processed.url,
      publicId: processed.publicId,
      blurredUrl: processed.blurredUrl,
      isPrimary,
      isPrivate,
      isApproved: false,
      watermarkApplied: true,
    };

    user.media.push(newMediaItem);
    await user.save();

    const savedItem = user.media[user.media.length - 1];

    res.status(201).json({
      media: savedItem,
      items: user.media,
    });
  } catch (error) {
    next(error);
  }
}

export async function deleteMedia(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError(401, 'UNAUTHORIZED', 'Authentication is required');
    }

    const photoId = req.params.photoId;
    if (!photoId) {
      throw new AppError(400, 'INVALID_PHOTO_ID', 'Photo ID is required');
    }

    const user = await User.findById(req.user.userId);
    if (!user) {
      throw new AppError(404, 'USER_NOT_FOUND', 'User not found');
    }

    const targetIndex = user.media.findIndex((item) => {
      const subdoc = item as MediaSubdocument;
      return subdoc._id?.toString() === photoId || item.publicId === photoId;
    });

    if (targetIndex === -1) {
      throw new AppError(404, 'MEDIA_NOT_FOUND', 'Media item not found');
    }

    const targetItem = user.media[targetIndex];
    await deleteMediaAsset(targetItem.publicId);

    user.media.splice(targetIndex, 1);
    await user.save();

    res.status(200).json({
      message: 'Media deleted successfully',
      photoId,
      items: user.media,
    });
  } catch (error) {
    next(error);
  }
}
