import sharp from 'sharp';
import { beforeEach, describe, expect, it } from 'vitest';
import { AppError } from '../../src/middlewares/errorHandler.js';
import { processAndUploadMedia } from '../../src/services/media/mediaService.js';

function decodeDataUri(dataUri: string): Buffer {
  const prefix = 'data:image/jpeg;base64,';
  expect(dataUri.startsWith(prefix)).toBe(true);
  return Buffer.from(dataUri.slice(prefix.length), 'base64');
}

describe('processAndUploadMedia (sharp watermarking & blurring)', () => {
  beforeEach(() => {
    delete process.env.CLOUDINARY_CLOUD_NAME;
    delete process.env.CLOUDINARY_API_KEY;
    delete process.env.CLOUDINARY_API_SECRET;
  });

  it('watermarks and creates a blurred 400px preview from a valid image buffer', async () => {
    const inputBuffer = await sharp({
      create: {
        width: 800,
        height: 600,
        channels: 3,
        background: { r: 180, g: 120, b: 90 },
      },
    })
      .png()
      .toBuffer();

    const result = await processAndUploadMedia(inputBuffer, 'user-123');

    expect(result.watermarkApplied).toBe(true);
    expect(result.publicId.startsWith('vowelle/local/user-123_')).toBe(true);

    const watermarkedMeta = await sharp(decodeDataUri(result.url)).metadata();
    expect(watermarkedMeta.format).toBe('jpeg');
    expect(watermarkedMeta.width).toBe(800);
    expect(watermarkedMeta.height).toBe(600);

    const blurredMeta = await sharp(decodeDataUri(result.blurredUrl)).metadata();
    expect(blurredMeta.format).toBe('jpeg');
    expect(blurredMeta.width).toBe(400);
    expect(blurredMeta.height).toBe(300);
  });

  it('resizes oversized images down to MAX_DIMENSION (1600px)', async () => {
    const largeBuffer = await sharp({
      create: {
        width: 2400,
        height: 1200,
        channels: 3,
        background: { r: 40, g: 80, b: 120 },
      },
    })
      .jpeg()
      .toBuffer();

    const result = await processAndUploadMedia(largeBuffer, 'user-large');
    const watermarkedMeta = await sharp(decodeDataUri(result.url)).metadata();

    expect(watermarkedMeta.width).toBe(1600);
    expect(watermarkedMeta.height).toBe(800);
  });

  it('rejects empty buffers with 400 EMPTY_FILE AppError', async () => {
    await expect(processAndUploadMedia(Buffer.alloc(0), 'user-empty')).rejects.toMatchObject({
      statusCode: 400,
      code: 'EMPTY_FILE',
    } satisfies Partial<AppError>);
  });
});
