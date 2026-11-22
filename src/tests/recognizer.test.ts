import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { getRecognizer, claudeRecognizer, geminiRecognizer } from "@/lib/ai/recognizer";
import { RecognitionResultSchema } from "@/lib/ai/types";

describe("AI Recognizer Interface & Providers (Task 2.4)", () => {
  const originalEnv = process.env;

  beforeEach(() => {
    vi.resetModules();
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  describe("getRecognizer() factory", () => {
    it("should return geminiRecognizer by default when VISION_PROVIDER is not set", () => {
      delete process.env.VISION_PROVIDER;
      const recognizer = getRecognizer();
      expect(recognizer).toBe(geminiRecognizer);
    });

    it("should return geminiRecognizer when VISION_PROVIDER=gemini", () => {
      process.env.VISION_PROVIDER = "gemini";
      const recognizer = getRecognizer();
      expect(recognizer).toBe(geminiRecognizer);
    });

    it("should return claudeRecognizer when VISION_PROVIDER=claude", () => {
      process.env.VISION_PROVIDER = "claude";
      const recognizer = getRecognizer();
      expect(recognizer).toBe(claudeRecognizer);
    });
  });

  describe("claudeRecognizer stub", () => {
    it("should throw not implemented error with TODO message", async () => {
      await expect(
        claudeRecognizer.recognize("dummyBase64", "image/jpeg")
      ).rejects.toThrow(
        "Claude recognizer not implemented. TODO: add Anthropic Claude provider to compare providers."
      );
    });
  });

  describe("geminiRecognizer fallback behavior", () => {
    it("should return benchmark mock when GEMINI_API_KEY is not configured", async () => {
      delete process.env.GEMINI_API_KEY;
      const result = await geminiRecognizer.recognize("dummyBase64", "image/jpeg");

      expect(result.is_food).toBe(true);
      expect(result.items.length).toBeGreaterThan(0);
      expect(result.items[0].name).toBe("Dal Tadka");
      expect(RecognitionResultSchema.safeParse(result).success).toBe(true);
    });

    it("should return benchmark mock when GEMINI_API_KEY is placeholder", async () => {
      process.env.GEMINI_API_KEY = "your_gemini_api_key_here";
      const result = await geminiRecognizer.recognize("dummyBase64", "image/jpeg");

      expect(result.is_food).toBe(true);
      expect(result.items.length).toBe(2);
      expect(RecognitionResultSchema.safeParse(result).success).toBe(true);
    });
  });

  describe("RecognitionResult Zod Schema validation", () => {
    it("validates well-formed food recognition output", () => {
      const valid = {
        is_food: true,
        items: [
          {
            name: "Paneer Butter Masala",
            cuisine_hint: "Indian",
            estimated_grams: 220,
            confidence: 0.91,
            alternatives: ["Shahi Paneer"],
          },
        ],
        notes: "Rich tomato gravy with paneer cubes.",
      };
      const parsed = RecognitionResultSchema.safeParse(valid);
      expect(parsed.success).toBe(true);
    });

    it("validates well-formed non-food recognition output", () => {
      const validNonFood = {
        is_food: false,
        items: [],
        notes: "No food detected in this image.",
      };
      const parsed = RecognitionResultSchema.safeParse(validNonFood);
      expect(parsed.success).toBe(true);
    });

    it("rejects output missing required confidence or alternatives", () => {
      const invalid = {
        is_food: true,
        items: [
          {
            name: "Biryani",
            estimated_grams: 300,
            // missing confidence and alternatives
          },
        ],
      };
      const parsed = RecognitionResultSchema.safeParse(invalid);
      expect(parsed.success).toBe(false);
    });
  });
});
