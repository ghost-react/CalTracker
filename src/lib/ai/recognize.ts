import { RecognitionResult } from "./types";
import { getRecognizer } from "./recognizer";

/**
 * Recognize food items in an image using the configured vision provider (Gemini / Claude)
 * Delegates to getRecognizer() based on VISION_PROVIDER environment variable.
 */
export async function recognizeFoodInImage(
  base64Data: string,
  mediaType: "image/jpeg" | "image/png" | "image/webp" = "image/jpeg"
): Promise<RecognitionResult> {
  const recognizer = getRecognizer();
  return recognizer.recognize(base64Data, mediaType);
}
