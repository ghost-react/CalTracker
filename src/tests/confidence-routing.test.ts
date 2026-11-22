import { describe, it, expect } from "vitest";

describe("Confidence State Routing", () => {
  function getConfidenceTier(avgConfidence: number, isFood: boolean): "high" | "medium" | "low" {
    if (!isFood || avgConfidence < 0.5) return "low";
    if (avgConfidence >= 0.8) return "high";
    return "medium";
  }

  it("should route high confidence (>= 0.80) to auto-fill", () => {
    expect(getConfidenceTier(0.92, true)).toBe("high");
    expect(getConfidenceTier(0.80, true)).toBe("high");
  });

  it("should route medium confidence (0.50 to 0.79) to candidate choices", () => {
    expect(getConfidenceTier(0.75, true)).toBe("medium");
    expect(getConfidenceTier(0.50, true)).toBe("medium");
  });

  it("should route low confidence (< 0.50) to manual fallback", () => {
    expect(getConfidenceTier(0.42, true)).toBe("low");
    expect(getConfidenceTier(0.20, true)).toBe("low");
  });

  it("should route non-food images to low confidence / manual fallback", () => {
    expect(getConfidenceTier(0.95, false)).toBe("low");
  });
});
