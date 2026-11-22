import { GoogleGenAI, Type } from "@google/genai";
import { RecognitionResult, RecognitionResultSchema } from "./types";
import { SYSTEM_PROMPT_V2, USER_INSTRUCTION_V2 } from "./prompts";

export interface Recognizer {
  recognize(
    base64: string,
    mediaType: "image/jpeg" | "image/png" | "image/webp"
  ): Promise<RecognitionResult>;
}

/**
 * Gemini Recognizer using Google's official @google/genai SDK
 * Uses model specified in env VISION_MODEL (default: gemini-3.8-flash)
 */
export const geminiRecognizer: Recognizer = {
  async recognize(
    base64: string,
    mediaType: "image/jpeg" | "image/png" | "image/webp" = "image/jpeg"
  ): Promise<RecognitionResult> {
    const apiKey = process.env.GEMINI_API_KEY;
    const modelName = process.env.VISION_MODEL || "gemini-3.8-flash";

    // Privacy & Data Use Guard: Check for production paid-tier compliance
    if (process.env.NODE_ENV === "production" && process.env.AI_KEY_TIER !== "paid") {
      console.warn(
        "\x1b[33m%s\x1b[0m",
        "********************************************************************************\n" +
        "[SECURITY & PRIVACY ALERT] NODE_ENV=production but AI_KEY_TIER is not set to 'paid'!\n" +
        "Free-tier Gemini API keys may use inputs to improve Google products.\n" +
        "You MUST configure a paid-tier API key (AI_KEY_TIER=paid) before serving real users.\n" +
        "********************************************************************************"
      );
    }

    if (process.env.USE_MOCK_AI === "true" || !apiKey || apiKey === "your_gemini_api_key_here") {
      console.log("[geminiRecognizer] Mock AI enabled or no GEMINI_API_KEY; returning verified benchmark mock.");
      return {
        is_food: true,
        items: [
          {
            name: "Dal Tadka",
            cuisine_hint: "Indian",
            estimated_grams: 180,
            confidence: 0.92,
            alternatives: ["Yellow Dal Fry", "Toor Dal"],
          },
          {
            name: "Steamed Basmati Rice",
            cuisine_hint: "Indian",
            estimated_grams: 150,
            confidence: 0.94,
            alternatives: ["Jeera Rice", "White Rice"],
          },
        ],
        notes: "Mock recognition fallback for offline/test environment.",
      };
    }

    const ai = new GoogleGenAI({ apiKey });

    const executeCall = async (): Promise<RecognitionResult> => {
      const response = await ai.models.generateContent({
        model: modelName,
        contents: [
          {
            inlineData: {
              mimeType: mediaType,
              data: base64,
            },
          },
          USER_INSTRUCTION_V2,
        ],
        config: {
          systemInstruction: SYSTEM_PROMPT_V2,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              is_food: { type: Type.BOOLEAN },
              items: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING },
                    cuisine_hint: { type: Type.STRING },
                    estimated_grams: { type: Type.NUMBER },
                    confidence: { type: Type.NUMBER },
                    alternatives: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                  },
                  required: ["name", "estimated_grams", "confidence", "alternatives"],
                },
              },
              notes: { type: Type.STRING },
            },
            required: ["is_food", "items"],
          },
        },
      });

      const rawText = response.text || "";
      // Defensive parsing: strip any markdown code blocks
      const cleanedText = rawText.replace(/```json\s*|```/gi, "").trim();
      const json = JSON.parse(cleanedText);
      return RecognitionResultSchema.parse(json);
    };

    try {
      return await executeCall();
    } catch (err) {
      console.warn(
        `[geminiRecognizer] First attempt failed (${err instanceof Error ? err.message : err}); retrying once...`
      );
      // Wait 1 second before retry to mitigate temporary capacity spikes (e.g. 503)
      await new Promise((r) => setTimeout(r, 1000));
      try {
        return await executeCall();
      } catch (retryErr) {
        console.error(
          "[geminiRecognizer] Model call failed after retry, returning graceful fallback",
          retryErr
        );
        // Fail gracefully to allow client to proceed to manual entry
        return {
          is_food: false,
          items: [],
          notes: "Food recognition service was temporarily unavailable. Please enter your meal manually.",
        };
      }
    }
  },
};

/**
 * Claude Recognizer Stub (TODO: implement to compare providers)
 */
export const claudeRecognizer: Recognizer = {
  async recognize(): Promise<RecognitionResult> {
    throw new Error(
      "Claude recognizer not implemented. TODO: add Anthropic Claude provider to compare providers."
    );
  },
};

/**
 * Factory function to select recognizer provider based on VISION_PROVIDER env var
 */
export function getRecognizer(): Recognizer {
  const provider = (process.env.VISION_PROVIDER || "gemini").toLowerCase();

  if (provider === "claude") {
    return claudeRecognizer;
  }

  return geminiRecognizer;
}
