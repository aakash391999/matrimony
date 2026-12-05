import crypto from 'node:crypto';
import type { UploadApiResponse } from 'cloudinary';
import sharp from 'sharp';
import { cloudinary } from '../../config/cloudinary.js';
import { env } from '../../config/env.js';
import { AppError } from '../../middlewares/errorHandler.js';

export interface ProcessedMediaResult {
  url: string;
  publicId: string;
  blurredUrl: string;
  watermarkApplied: boolean;
}

const MAX_DIMENSION = 1600;
const BLUR_PREVIEW_WIDTH = 400;
const BLUR_SIGMA = 24;

function isCloudinaryConfigured(): boolean {
  return Boolean(
    env.CLOUDINARY_CLOUD_NAME &&
      env.CLOUDINARY_API_KEY &&
      env.CLOUDINARY_API_SECRET
  );
}

/**
 * Builds a 22K-gold (#D4AF37) & crimson (#8B1E2F) SVG "PARINAY" watermark
 * sized proportionally to the target image dimensions.
 */
function buildParinayWatermarkSvg(width: number, height: number): Buffer {
  const safeWidth = Math.max(width, 200);
  const safeHeight = Math.max(height, 200);
  const badgeWidth = Math.round(Math.min(safeWidth * 0.34, 260));
  const badgeHeight = Math.round(badgeWidth * 0.28);
  const fontSize = Math.max(12, Math.round(badgeHeight * 0.48));
  const padding = Math.max(12, Math.round(safeWidth * 0.025));

  const svg = `
<svg xmlns="http://www.w3.org/2000/svg" width="${safeWidth}" height="${safeHeight}" viewBox="0 0 ${safeWidth} ${safeHeight}">
  <defs>
    <linearGradient id="parinayGold" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#F5D061" />
      <stop offset="50%" stop-color="#D4AF37" />
      <stop offset="100%" stop-color="#AA821C" />
    </linearGradient>
    <linearGradient id="parinayCrimson" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#8B1E2F" stop-opacity="0.88" />
      <stop offset="100%" stop-color="#6B1422" stop-opacity="0.92" />
    </linearGradient>
  </defs>
  <text
    x="50%"
    y="50%"
    text-anchor="middle"
    dominant-baseline="middle"
    transform="rotate(-24 ${safeWidth / 2} ${safeHeight / 2})"
    font-family="Georgia, 'Times New Roman', serif"
    font-size="${Math.max(24, Math.round(safeWidth * 0.09))}"
    font-weight="700"
    letter-spacing="8"
    fill="#D4AF37"
    fill-opacity="0.18"
    stroke="#8B1E2F"
    stroke-opacity="0.16"
    stroke-width="1"
  >PARINAY</text>
  <g transform="translate(${safeWidth - badgeWidth - padding}, ${safeHeight - badgeHeight - padding})">
    <rect
      x="0"
      y="0"
      width="${badgeWidth}"
      height="${badgeHeight}"
      rx="${Math.round(badgeHeight * 0.2)}"
      fill="url(#parinayCrimson)"
      stroke="url(#parinayGold)"
      stroke-width="2.5"
    />
    <text
      x="${badgeWidth / 2}"
      y="${badgeHeight / 2 + fontSize * 0.34}"
      text-anchor="middle"
      font-family="Georgia, 'Times New Roman', serif"
      font-size="${fontSize}"
      font-weight="700"
      letter-spacing="3"
      fill="url(#parinayGold)"
    >PARINAY</text>
  </g>
</svg>`.trim();

  return Buffer.from(svg, 'utf-8');
}

function uploadBufferToCloudinary(
  buffer: Buffer,
  publicId: string
): Promise<UploadApiResponse> {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: 'vowelle/media',
        public_id: publicId,
        resource_type: 'image',
        overwrite: true,
      },
      (error, result) => {
        if (error || !result) {
          reject(
            error ?? new AppError(502, 'CLOUDINARY_UPLOAD_FAILED', 'Cloudinary upload returned empty result')
          );
          return;
        }
        resolve(result);
      }
    );

    stream.end(buffer);
  });
}

function toDataUri(buffer: Buffer, mime = 'image/jpeg'): string {
  return `data:${mime};base64,${buffer.toString('base64')}`;
}

export async function processAndUploadMedia(
  inputBuffer: Buffer,
  userId: string
): Promise<ProcessedMediaResult> {
  if (!inputBuffer || inputBuffer.length === 0) {
    throw new AppError(400, 'EMPTY_FILE', 'Uploaded image buffer is empty');
  }

  let basePipeline = sharp(inputBuffer).rotate();
  const metadata = await basePipeline.metadata();

  if (!metadata.width || !metadata.height) {
    throw new AppError(400, 'INVALID_IMAGE', 'Unable to read image dimensions');
  }

  if (metadata.width > MAX_DIMENSION || metadata.height > MAX_DIMENSION) {
    basePipeline = basePipeline.resize({
      width: MAX_DIMENSION,
      height: MAX_DIMENSION,
      fit: 'inside',
      withoutEnlargement: true,
    });
  }

  const normalizedBuffer = await basePipeline.jpeg({ quality: 88 }).toBuffer();
  const normalizedMeta = await sharp(normalizedBuffer).metadata();
  const width = normalizedMeta.width ?? metadata.width;
  const height = normalizedMeta.height ?? metadata.height;

  const watermarkSvg = buildParinayWatermarkSvg(width, height);

  const watermarkedBuffer = await sharp(normalizedBuffer)
    .composite([{ input: watermarkSvg, top: 0, left: 0 }])
    .jpeg({ quality: 88 })
    .toBuffer();

  const blurredBuffer = await sharp(watermarkedBuffer)
    .blur(BLUR_SIGMA)
    .resize(BLUR_PREVIEW_WIDTH)
    .jpeg({ quality: 75 })
    .toBuffer();

  const uniqueSuffix = crypto.randomUUID();
  const basePublicId = `${userId}_${uniqueSuffix}`;

  if (isCloudinaryConfigured()) {
    const [mainUpload, blurredUpload] = await Promise.all([
      uploadBufferToCloudinary(watermarkedBuffer, basePublicId),
      uploadBufferToCloudinary(blurredBuffer, `${basePublicId}_blurred`),
    ]);

    return {
      url: mainUpload.secure_url,
      publicId: mainUpload.public_id,
      blurredUrl: blurredUpload.secure_url,
      watermarkApplied: true,
    };
  }

  return {
    url: toDataUri(watermarkedBuffer),
    publicId: `vowelle/local/${basePublicId}`,
    blurredUrl: toDataUri(blurredBuffer),
    watermarkApplied: true,
  };
}

export async function deleteMediaAsset(publicId: string): Promise<void> {
  if (!publicId || publicId.startsWith('vowelle/local/')) {
    return;
  }

  if (!isCloudinaryConfigured()) {
    return;
  }

  await Promise.all([
    cloudinary.uploader.destroy(publicId, { resource_type: 'image' }),
    cloudinary.uploader.destroy(`${publicId}_blurred`, { resource_type: 'image' }),
  ]);
}
