import sharp from "sharp";
import { createClient } from "@/lib/supabase/server";

export interface ProcessedImage {
  fullBuffer: Buffer;
  thumbnailBuffer: Buffer;
  fullPath: string;
  thumbnailPath: string;
  mimeType: string;
}

/**
 * Validates image magic bytes to ensure file is genuinely a supported image format
 * (JPEG, PNG, WEBP, HEIC/HEIF) and not a renamed executable or script.
 */
export function validateImageMagicBytes(buffer: Buffer): { valid: boolean; format?: string } {
  if (!buffer || buffer.length < 12) {
    return { valid: false };
  }

  // JPEG: Starts with FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { valid: true, format: "jpeg" };
  }

  // PNG: Starts with 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return { valid: true, format: "png" };
  }

  // WEBP: Starts with RIFF .... WEBP (bytes 0-3 are RIFF, bytes 8-11 are WEBP)
  if (
    buffer.toString("ascii", 0, 4) === "RIFF" &&
    buffer.toString("ascii", 8, 12) === "WEBP"
  ) {
    return { valid: true, format: "webp" };
  }

  // HEIC / HEIF: Bytes 4-8 are 'ftyp', and bytes 8-12 contain heic, heix, mif1, etc.
  if (buffer.toString("ascii", 4, 8) === "ftyp") {
    const brand = buffer.toString("ascii", 8, 12).toLowerCase();
    if (["heic", "heix", "mif1", "msf1", "hevc"].includes(brand)) {
      return { valid: true, format: "heic" };
    }
  }

  return { valid: false };
}

/**
 * Strip EXIF/GPS metadata, protect against decompression bombs, and create a 1024px main image & 400px thumbnail
 */
export async function processMealImage(
  inputBuffer: Buffer,
  userId: string,
  fileNamePrefix = Date.now().toString()
): Promise<ProcessedImage> {
  // 1. Verify Magic Bytes
  const magic = validateImageMagicBytes(inputBuffer);
  if (!magic.valid) {
    throw new Error("Invalid image format: file contents do not match expected image signatures (JPEG, PNG, WEBP, HEIC).");
  }

  // 2. Prevent Decompression Bombs (cap max dimensions)
  const metadata = await sharp(inputBuffer).metadata();
  const MAX_ALLOWED_DIMENSION = 4096;
  if ((metadata.width && metadata.width > MAX_ALLOWED_DIMENSION) || (metadata.height && metadata.height > MAX_ALLOWED_DIMENSION)) {
    throw new Error(`Image dimensions (${metadata.width}x${metadata.height}) exceed maximum allowed dimension of ${MAX_ALLOWED_DIMENSION}px.`);
  }

  // 3. Strip all EXIF / GPS tags and resize main photo to 1024px max side
  const fullBuffer = await sharp(inputBuffer)
    .rotate() // Auto-orient based on EXIF before stripping
    .withMetadata({ orientation: 1 }) // Strips GPS and other private metadata
    .resize(1024, 1024, {
      fit: "inside",
      withoutEnlargement: true,
    })
    .webp({ quality: 85 })
    .toBuffer();

  // 4. Create 400px thumbnail
  const thumbnailBuffer = await sharp(inputBuffer)
    .rotate()
    .withMetadata({ orientation: 1 })
    .resize(400, 400, {
      fit: "inside",
      withoutEnlargement: true,
    })
    .webp({ quality: 80 })
    .toBuffer();

  const fullPath = `${userId}/${fileNamePrefix}_1024.webp`;
  const thumbnailPath = `${userId}/${fileNamePrefix}_thumb.webp`;

  return {
    fullBuffer,
    thumbnailBuffer,
    fullPath,
    thumbnailPath,
    mimeType: "image/webp",
  };
}

/**
 * Generate a short-lived signed URL for a private meal image (1 hour expiration)
 */
export async function getSignedMealImageUrl(
  storagePath: string,
  expiresInSeconds = 3600
): Promise<string> {
  const supabase = await createClient();
  const { data, error } = await supabase.storage
    .from("meal-photos")
    .createSignedUrl(storagePath, expiresInSeconds);

  if (error || !data) {
    throw new Error(`Failed to generate signed URL: ${error?.message || "Unknown error"}`);
  }

  return data.signedUrl;
}
