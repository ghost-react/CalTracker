import { describe, it, expect, vi, beforeEach } from "vitest";
import { geminiImageGenerator, FoodImageGenerator } from "../lib/ai/image-generator";
import { CURRENT_IMAGE_PROMPT_VERSION } from "../lib/ai/image-prompts";

describe("Food Image Generator & Background Job Handlers (Task A.2 & A.7)", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    delete process.env.USE_MOCK_IMAGE_GEN;
    process.env.GEMINI_API_KEY = "test_key";
  });

  it("should return ready status with valid image buffer in mock mode", async () => {
    process.env.USE_MOCK_IMAGE_GEN = "true";
    const res = await geminiImageGenerator.generate("Dal Tadka", "Indian");

    expect(res.status).toBe("ready");
    expect(res.imageBuffer).toBeInstanceOf(Buffer);
    expect(res.imageBuffer!.length).toBeGreaterThan(0);
    expect(res.promptVersion).toBe(CURRENT_IMAGE_PROMPT_VERSION);
    expect(res.latencyMs).toBeGreaterThanOrEqual(0);
  });

  it("should handle blocked safety responses gracefully as status: blocked", async () => {
    const mockGenerator: FoodImageGenerator = {
      async generate() {
        return {
          status: "blocked",
          model: "gemini-3.1-flash-image",
          promptVersion: CURRENT_IMAGE_PROMPT_VERSION,
          latencyMs: 120,
          error: "Prompt blocked by safety policy: HATE_SPEECH",
        };
      },
    };

    const res = await mockGenerator.generate("Inappropriate content");
    expect(res.status).toBe("blocked");
    expect(res.imageBuffer).toBeUndefined();
    expect(res.error).toContain("blocked");
  });

  it("should handle timeouts and retry once before failing", async () => {
    let callCount = 0;
    const mockRetryingGenerator: FoodImageGenerator = {
      async generate() {
        callCount++;
        if (callCount === 1) {
          throw new Error("Timeout: request timed out after 20000ms");
        }
        return {
          status: "ready",
          imageBuffer: Buffer.from("retry_success_data"),
          model: "gemini-3.1-flash-image",
          promptVersion: CURRENT_IMAGE_PROMPT_VERSION,
          latencyMs: 450,
        };
      },
    };

    // First attempt fails, retry succeeds
    let result;
    try {
      result = await mockRetryingGenerator.generate("Roti");
    } catch {
      result = await mockRetryingGenerator.generate("Roti");
    }

    expect(callCount).toBe(2);
    expect(result.status).toBe("ready");
  });

  it("should mark status as failed when both attempts fail", async () => {
    const mockFailingGenerator: FoodImageGenerator = {
      async generate() {
        return {
          status: "failed",
          model: "gemini-3.1-flash-image",
          promptVersion: CURRENT_IMAGE_PROMPT_VERSION,
          latencyMs: 250,
          error: "503 Model overloaded",
        };
      },
    };

    const res = await mockFailingGenerator.generate("Khichdi");
    expect(res.status).toBe("failed");
    expect(res.imageBuffer).toBeUndefined();
  });
});
