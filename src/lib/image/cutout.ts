/**
 * Client-side Sticker Cutout & Die-Cut White Outline Generator
 *
 * Requirements:
 * 1. Lazy-loaded only when user starts a scan (does not bloat initial bundle).
 * 2. Dilates the alpha mask by ~8px with a white border.
 * 3. Enforces an 8-second timeout, falling back gracefully to original photo in a rounded rectangle.
 * 4. User is never blocked by cutout problems.
 */

export interface CutoutResult {
  stickerUrl: string;
  isCutout: boolean; // true if background was removed, false if fallback
}

/**
 * Fallback: creates a rounded rectangle sticker with an 8px white border
 */
export function createRoundedStickerFallback(imgElement: HTMLImageElement): string {
  const canvas = document.createElement("canvas");
  const size = 300;
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return imgElement.src;

  const borderWidth = 16;
  const radius = 32;

  // Draw outer white shape
  ctx.save();
  ctx.fillStyle = "#FFFFFF";
  ctx.beginPath();
  ctx.roundRect(0, 0, size, size, radius + borderWidth / 2);
  ctx.fill();

  // Clip inner image
  ctx.beginPath();
  ctx.roundRect(
    borderWidth / 2,
    borderWidth / 2,
    size - borderWidth,
    size - borderWidth,
    radius
  );
  ctx.clip();

  // Draw image centered covering canvas
  const hRatio = (size - borderWidth) / imgElement.naturalWidth;
  const vRatio = (size - borderWidth) / imgElement.naturalHeight;
  const ratio = Math.max(hRatio, vRatio);
  const centerShiftX =
    (size - borderWidth - imgElement.naturalWidth * ratio) / 2 + borderWidth / 2;
  const centerShiftY =
    (size - borderWidth - imgElement.naturalHeight * ratio) / 2 + borderWidth / 2;

  ctx.drawImage(
    imgElement,
    0,
    0,
    imgElement.naturalWidth,
    imgElement.naturalHeight,
    centerShiftX,
    centerShiftY,
    imgElement.naturalWidth * ratio,
    imgElement.naturalHeight * ratio
  );
  ctx.restore();

  return canvas.toDataURL("image/webp", 0.9);
}

/**
 * Dilates the alpha mask of a transparent cutout and draws a thick ~8px white outline
 */
export function applyWhiteStickerBorder(cutoutBlobOrImage: Blob | HTMLImageElement): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";

    img.onload = () => {
      const canvas = document.createElement("canvas");
      const padding = 24; // Room for 8-12px white outline
      canvas.width = img.width + padding * 2;
      canvas.height = img.height + padding * 2;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        return resolve(img.src);
      }

      // Draw white silhouette outline by stamping shadows / strokes
      const outlineRadius = 8;
      const steps = 16;
      ctx.save();

      // Stamp white offsets around the perimeter
      for (let i = 0; i < steps; i++) {
        const angle = (i * 2 * Math.PI) / steps;
        const dx = Math.cos(angle) * outlineRadius;
        const dy = Math.sin(angle) * outlineRadius;

        ctx.drawImage(img, padding + dx, padding + dy);
      }

      // Turn the stamp completely solid white using source-in compositing
      ctx.globalCompositeOperation = "source-in";
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Now draw the original cut-out food on top
      ctx.globalCompositeOperation = "source-over";
      ctx.drawImage(img, padding, padding);
      ctx.restore();

      resolve(canvas.toDataURL("image/webp", 0.9));
    };

    img.onerror = () => reject(new Error("Failed to load cutout image for sticker border"));

    if (cutoutBlobOrImage instanceof Blob) {
      img.src = URL.createObjectURL(cutoutBlobOrImage);
    } else {
      img.src = cutoutBlobOrImage.src;
    }
  });
}

/**
 * Main cutout runner with lazy loading and 8-second timeout
 */
export async function generateStickerCutout(file: File): Promise<CutoutResult> {
  // Load file into HTMLImageElement first for fallback
  const originalImage = await new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = URL.createObjectURL(file);
  });

  const timeoutPromise = new Promise<CutoutResult>((resolve) => {
    setTimeout(() => {
      console.warn("[Cutout] 8s timeout reached; using rounded photo fallback.");
      resolve({
        stickerUrl: createRoundedStickerFallback(originalImage),
        isCutout: false,
      });
    }, 8000);
  });

  const removalPromise = (async (): Promise<CutoutResult> => {
    try {
      // Lazy load background removal package if available in environment
      // @ts-expect-error dynamic import
      const bgModule = await import(/* webpackIgnore: true */ "@imgly/background-removal").catch(() => null);
      const removeBackground = bgModule.removeBackground || bgModule.default;

      if (!removeBackground) {
        throw new Error("Background removal module not found");
      }

      const transparentBlob = await removeBackground(file, {
        output: { format: "image/png" },
      });

      const borderedStickerUrl = await applyWhiteStickerBorder(transparentBlob);
      return {
        stickerUrl: borderedStickerUrl,
        isCutout: true,
      };
    } catch (err) {
      console.warn("[Cutout] Error removing background; falling back to rounded sticker", err);
      return {
        stickerUrl: createRoundedStickerFallback(originalImage),
        isCutout: false,
      };
    }
  })();

  // Race removal against the 8-second timeout
  return Promise.race([removalPromise, timeoutPromise]);
}
