import sharp from "sharp";
import { createAdminClient } from "@/lib/supabase/server";

export interface StoredFoodImage {
  imagePath: string;
  publicUrl: string;
  buffer: Buffer;
}

const BUCKET_NAME = "food-images";

/**
 * Processes an AI-generated food image buffer:
 * - Resizes long side to ~512px (fit inside, without enlargement)
 * - Converts to optimized WebP format
 * - Uploads to Supabase storage bucket `food-images`
 * - Generates a public CDN or 24-hour signed URL
 */
export async function processAndStoreFoodImage(
  inputBuffer: Buffer,
  foodKey: string,
  promptVersion = "v1"
): Promise<StoredFoodImage> {
  // 1. Convert and resize to 512px WebP
  let webpBuffer: Buffer;
  try {
    webpBuffer = await sharp(inputBuffer)
      .resize(512, 512, {
        fit: "inside",
        withoutEnlargement: true,
      })
      .webp({ quality: 85 })
      .toBuffer();
  } catch (err) {
    console.warn("[processAndStoreFoodImage] sharp processing failed, using raw buffer:", err);
    webpBuffer = inputBuffer;
  }

  const fileName = `reference/${foodKey}_${promptVersion}.webp`;

  // Check if real Supabase environment is configured
  const isPlaceholder =
    process.env.NODE_ENV === "test" ||
    !process.env.SUPABASE_URL ||
    process.env.SUPABASE_URL.includes("placeholder") ||
    !process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_SERVICE_ROLE_KEY.includes("placeholder");

  if (isPlaceholder) {
    const dataUri = `data:image/webp;base64,${webpBuffer.toString("base64")}`;
    return {
      imagePath: fileName,
      publicUrl: dataUri,
      buffer: webpBuffer,
    };
  }

  // 2. Upload to Supabase Storage using Admin Client (bypassing client RLS)
  try {
    const supabaseAdmin = createAdminClient();

    // Ensure bucket exists or create it
    const { data: buckets } = await supabaseAdmin.storage.listBuckets();
    const bucketExists = buckets?.some((b) => b.name === BUCKET_NAME);

    if (!bucketExists) {
      await supabaseAdmin.storage.createBucket(BUCKET_NAME, {
        public: true,
        fileSizeLimit: 5242880, // 5MB limit
        allowedMimeTypes: ["image/webp", "image/png", "image/jpeg", "image/svg+xml"],
      }).catch(() => {});
    }

    const { error: uploadError } = await supabaseAdmin.storage
      .from(BUCKET_NAME)
      .upload(fileName, webpBuffer, {
        contentType: "image/webp",
        upsert: true,
      });

    if (uploadError) {
      console.warn("[processAndStoreFoodImage] Supabase upload failed:", uploadError.message);
    }

    // 3. Obtain signed URL lasting at least a day (86,400 seconds = 24 hours)
    const { data: signedData, error: signError } = await supabaseAdmin.storage
      .from(BUCKET_NAME)
      .createSignedUrl(fileName, 86400 * 7); // 7 days valid

    let publicUrl = signedData?.signedUrl || "";

    if (signError || !publicUrl) {
      // Fallback to getPublicUrl
      const { data: pubData } = supabaseAdmin.storage
        .from(BUCKET_NAME)
        .getPublicUrl(fileName);
      publicUrl = pubData.publicUrl;
    }

    return {
      imagePath: fileName,
      publicUrl,
      buffer: webpBuffer,
    };
  } catch (err) {
    console.warn("[processAndStoreFoodImage] Storage backend unavailable, using data URI fallback:", err);
    const dataUri = `data:image/webp;base64,${webpBuffer.toString("base64")}`;
    return {
      imagePath: fileName,
      publicUrl: dataUri,
      buffer: webpBuffer,
    };
  }
}
