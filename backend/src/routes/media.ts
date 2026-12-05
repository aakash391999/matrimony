import { NextFunction, Request, Response, Router } from 'express';
import multer, { FileFilterCallback } from 'multer';
import { z } from 'zod';
import {
  deleteMedia,
  uploadMedia,
} from '../controllers/media/mediaController.js';
import { authenticateJWT } from '../middlewares/auth.js';
import { AppError } from '../middlewares/errorHandler.js';
import { validate } from '../middlewares/validate.js';

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;

const ALLOWED_IMAGE_MIME_TYPES = new Set<string>([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/avif',
]);

const storage = multer.memoryStorage();

function imageFileFilter(
  _req: Request,
  file: Express.Multer.File,
  cb: FileFilterCallback
): void {
  if (!ALLOWED_IMAGE_MIME_TYPES.has(file.mimetype.toLowerCase())) {
    cb(
      new AppError(
        400,
        'INVALID_FILE_TYPE',
        'Only image files (JPEG, PNG, WebP, GIF, AVIF) are allowed'
      )
    );
    return;
  }

  cb(null, true);
}

const upload = multer({
  storage,
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
    files: 1,
  },
  fileFilter: imageFileFilter,
});

const multerFieldsMiddleware = upload.fields([
  { name: 'photo', maxCount: 1 },
  { name: 'image', maxCount: 1 },
  { name: 'file', maxCount: 1 },
]);

function handleMediaUpload(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  multerFieldsMiddleware(req, res, (err: unknown) => {
    if (!err) {
      next();
      return;
    }

    if (err instanceof AppError) {
      next(err);
      return;
    }

    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        next(
          new AppError(
            400,
            'FILE_TOO_LARGE',
            'Image file size must not exceed 5MB'
          )
        );
        return;
      }

      next(new AppError(400, 'UPLOAD_ERROR', err.message));
      return;
    }

    next(err);
  });
}

const deletePhotoParamsSchema = z.object({
  photoId: z.string().trim().min(1, 'Photo ID is required'),
});

export const mediaRouter = Router();

mediaRouter.post('/upload', authenticateJWT, handleMediaUpload, uploadMedia);

mediaRouter.delete(
  '/:photoId',
  authenticateJWT,
  validate({ params: deletePhotoParamsSchema }),
  deleteMedia
);

export default mediaRouter;
