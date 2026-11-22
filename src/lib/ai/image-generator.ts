import { GoogleGenAI } from "@google/genai";
import { buildFoodImagePrompt, CURRENT_IMAGE_PROMPT_VERSION } from "./image-prompts";

export interface FoodImageResult {
  status: "ready" | "failed" | "blocked";
  imageBuffer?: Buffer;
  mimeType?: string;
  model: string;
  promptVersion: string;
  latencyMs: number;
  error?: string;
}

export interface FoodImageGenerator {
  generate(foodName: string, cuisineHint?: string): Promise<FoodImageResult>;
}

/**
 * Creates a synthetic SVG placeholder buffer for tests and offline/mock mode
 */
function createMockFoodIllustrationBuffer(foodName: string): Buffer {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
    <rect width="512" height="512" fill="#FFFFFF"/>
    <circle cx="256" cy="256" r="210" fill="#E8F5E9" stroke="#2E7D32" stroke-width="8"/>
    <circle cx="256" cy="256" r="180" fill="#C8E6C9"/>
    <text x="256" y="240" font-family="sans-serif" font-size="28" font-weight="bold" fill="#1B5E20" text-anchor="middle">
      ${foodName.slice(0, 20)}
    </text>
    <text x="256" y="280" font-family="sans-serif" font-size="18" fill="#388E3C" text-anchor="middle">
      AI-generated illustration
    </text>
  </svg>`;
  return Buffer.from(svg, "utf-8");
}

/**
 * Gemini Image Generator using Google's official @google/genai SDK
 * Uses model specified in env IMAGE_MODEL (default: gemini-3.1-flash-image)
 */
export const geminiImageGenerator: FoodImageGenerator = {
  async generate(foodName: string, cuisineHint?: string): Promise<FoodImageResult> {
    const startTime = Date.now();
    const apiKey = process.env.GEMINI_API_KEY;
    const model = process.env.IMAGE_MODEL || "gemini-3.1-flash-image";
    const prompt = buildFoodImagePrompt(foodName, cuisineHint);

    // Mock bypass for tests and offline / quota-limited environments
    if (
      process.env.USE_MOCK_IMAGE_GEN === "true" ||
      !apiKey ||
      apiKey === "your_gemini_api_key_here"
    ) {
      console.log(`[geminiImageGenerator] Using mock image generation for: "${foodName}"`);
      const mockBuffer = createMockFoodIllustrationBuffer(foodName);
      return {
        status: "ready",
        imageBuffer: mockBuffer,
        mimeType: "image/svg+xml",
        model: "mock-image-generator",
        promptVersion: CURRENT_IMAGE_PROMPT_VERSION,
        latencyMs: Date.now() - startTime,
      };
    }

    const ai = new GoogleGenAI({ apiKey });

    // Single attempt executor with 20s timeout
    const executeAttempt = async (): Promise<FoodImageResult> => {
      let timeoutId: NodeJS.Timeout | undefined;
      const timeoutPromise = new Promise<never>((_, reject) => {
        timeoutId = setTimeout(() => {
          reject(new Error("Image generation timed out after 20s"));
        }, 20000);
      });

      try {
        const generatePromise = ai.models.generateContent({
          model,
          contents: prompt,
          config: {
            responseModalities: ["TEXT", "IMAGE"],
          },
        });

        const response = await Promise.race([generatePromise, timeoutPromise]);
        if (timeoutId) clearTimeout(timeoutId);

        // Check for safety or prompt blocking
        const candidate = response.candidates?.[0];
        if (!candidate) {
          const blockReason = response.promptFeedback?.blockReason;
          if (blockReason) {
            console.warn(`[geminiImageGenerator] Prompt blocked by safety policy: ${blockReason}`);
            return {
              status: "blocked",
              model,
              promptVersion: CURRENT_IMAGE_PROMPT_VERSION,
              latencyMs: Date.now() - startTime,
              error: `Prompt blocked: ${blockReason}`,
            };
          }
          return {
            status: "failed",
            model,
            promptVersion: CURRENT_IMAGE_PROMPT_VERSION,
            latencyMs: Date.now() - startTime,
            error: "No candidate returned by model",
          };
        }

        if (candidate.finishReason === "SAFETY" || candidate.finishReason === "BLOCKLIST") {
          console.warn(`[geminiImageGenerator] Candidate blocked due to safety finishReason: ${candidate.finishReason}`);
          return {
            status: "blocked",
            model,
            promptVersion: CURRENT_IMAGE_PROMPT_VERSION,
            latencyMs: Date.now() - startTime,
            error: `Candidate blocked: ${candidate.finishReason}`,
          };
        }

        // Search candidate parts for inlineData image bytes
        const parts = candidate.content?.parts || [];
        const imagePart = parts.find((p) => !!p.inlineData?.data);

        if (imagePart && imagePart.inlineData?.data) {
          const rawBase64 = imagePart.inlineData.data;
          const mimeType = imagePart.inlineData.mimeType || "image/png";
          const imageBuffer = Buffer.from(rawBase64, "base64");

          console.log(
            `[geminiImageGenerator] Image successfully generated for "${foodName}" using ${model} (${imageBuffer.length} bytes, ${Date.now() - startTime}ms)`
          );

          return {
            status: "ready",
            imageBuffer,
            mimeType,
            model,
            promptVersion: CURRENT_IMAGE_PROMPT_VERSION,
            latencyMs: Date.now() - startTime,
          };
        }

        // Response returned text only or no image
        console.warn(`[geminiImageGenerator] Model returned text-only response without image for "${foodName}"`);
        return {
          status: "failed",
          model,
          promptVersion: CURRENT_IMAGE_PROMPT_VERSION,
          latencyMs: Date.now() - startTime,
          error: "Model returned text-only response without image",
        };
      } catch (err: unknown) {
        if (timeoutId) clearTimeout(timeoutId);
        const errMsg = err instanceof Error ? err.message : String(err);

        // Check if blocked by quota, safety, or network error
        if (errMsg.includes("SAFETY") || errMsg.includes("BLOCKED")) {
          return {
            status: "blocked",
            model,
            promptVersion: CURRENT_IMAGE_PROMPT_VERSION,
            latencyMs: Date.now() - startTime,
            error: errMsg,
          };
        }

        throw err;
      }
    };

    // Attempt 1 with 1 retry on transient failure
    try {
      return await executeAttempt();
    } catch (firstErr) {
      console.warn(`[geminiImageGenerator] Attempt 1 failed for "${foodName}", retrying once:`, firstErr instanceof Error ? firstErr.message : firstErr);
      try {
        return await executeAttempt();
      } catch (retryErr) {
        const errorMsg = retryErr instanceof Error ? retryErr.message : String(retryErr);
        console.error(`[geminiImageGenerator] Generation failed after 1 retry for "${foodName}":`, errorMsg);
        return {
          status: "failed",
          model,
          promptVersion: CURRENT_IMAGE_PROMPT_VERSION,
          latencyMs: Date.now() - startTime,
          error: errorMsg,
        };
      }
    }
  },
};

/**
 * Returns the default FoodImageGenerator instance
 */
export function getFoodImageGenerator(): FoodImageGenerator {
  return geminiImageGenerator;
}
