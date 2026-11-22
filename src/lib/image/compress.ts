import imageCompression from "browser-image-compression";

/**
 * Client-side photo compression utility
 * Resizes to max 1024px long side, strips EXIF/GPS, reduces payload
 */
export async function compressMealPhoto(file: File): Promise<File> {
  const options = {
    maxSizeMB: 1.5,
    maxWidthOrHeight: 1024,
    useWebWorker: true,
    fileType: "image/webp",
  };

  try {
    const compressedBlob = await imageCompression(file, options);
    return new File([compressedBlob], `photo_${Date.now()}.webp`, {
      type: "image/webp",
      lastModified: Date.now(),
    });
  } catch (err) {
    console.warn("Client compression failed, returning original file", err);
    return file;
  }
}
