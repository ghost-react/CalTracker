import { describe, it, expect } from "vitest";
import { normalizeFoodName, getFoodCacheKey } from "../lib/image/normalize";

describe("Food Name Normalization (Task A.1 & A.7)", () => {
  it("should lowercase and trim food queries", () => {
    expect(normalizeFoodName("  MASALA DOSA  ")).toBe("masala dosa");
    expect(normalizeFoodName("Gulab Jamun")).toBe("gulab jamun");
  });

  it("should collapse multiple spaces and newlines into a single space", () => {
    expect(normalizeFoodName("Steamed    Basmati     Rice")).toBe("steamed rice");
    expect(normalizeFoodName("paneer\n\tbutter   masala")).toBe("paneer butter masala");
  });

  it("should strip punctuation symbols cleanly", () => {
    expect(normalizeFoodName("Dal Tadka (Yellow Lentils)!")).toBe("dal tadka yellow lentils");
    expect(normalizeFoodName("Roti / Chapati, whole-wheat...")).toBe("roti");
    expect(normalizeFoodName('"Chicken Biryani" #1')).toBe("chicken biryani 1");
  });

  it("should strip conversational prefixes and suffixes", () => {
    expect(normalizeFoodName("plate of poha")).toBe("poha");
    expect(normalizeFoodName("a bowl of fresh dahi")).toBe("dahi");
    expect(normalizeFoodName("homemade chicken curry")).toBe("chicken breast");
  });

  it("should resolve synonyms correctly", () => {
    expect(normalizeFoodName("dal fry")).toBe("dal tadka");
    expect(normalizeFoodName("yellow dal")).toBe("dal tadka");
    expect(normalizeFoodName("daal")).toBe("dal tadka");
    expect(normalizeFoodName("chapatti")).toBe("roti");
    expect(normalizeFoodName("phulka")).toBe("roti");
    expect(normalizeFoodName("sambhar")).toBe("sambar");
    expect(normalizeFoodName("boiled eggs")).toBe("boiled egg");
    expect(normalizeFoodName("white rice")).toBe("steamed rice");
    expect(normalizeFoodName("chole")).toBe("chana masala");
    expect(normalizeFoodName("rajmah")).toBe("rajma masala");
  });

  it("should produce a clean slug cache key", () => {
    expect(getFoodCacheKey("  Dal   Tadka!! ")).toBe("dal_tadka");
    expect(getFoodCacheKey("Masala Dosa (Crispy)")).toBe("masala_dosa_crispy");
  });
});
