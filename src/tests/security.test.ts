import { describe, it, expect } from "vitest";
import { validateImageMagicBytes } from "@/lib/storage/image";
import { CustomFoodFormSchema, SaveMealEntrySchema } from "@/lib/entries/types";

describe("Security Review & Protections (Task 4.2)", () => {
  describe("Magic Byte Image Validation", () => {
    it("should accept valid JPEG header (FF D8 FF)", () => {
      const jpegBuffer = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01]);
      const res = validateImageMagicBytes(jpegBuffer);
      expect(res.valid).toBe(true);
      expect(res.format).toBe("jpeg");
    });

    it("should accept valid PNG header (89 50 4E 47)", () => {
      const pngBuffer = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d]);
      const res = validateImageMagicBytes(pngBuffer);
      expect(res.valid).toBe(true);
      expect(res.format).toBe("png");
    });

    it("should accept valid WEBP header (RIFF ... WEBP)", () => {
      const webpBuffer = Buffer.from([
        0x52, 0x49, 0x46, 0x46, // RIFF
        0x20, 0x00, 0x00, 0x00, // Size
        0x57, 0x45, 0x42, 0x50, // WEBP
      ]);
      const res = validateImageMagicBytes(webpBuffer);
      expect(res.valid).toBe(true);
      expect(res.format).toBe("webp");
    });

    it("should reject malicious disguise (e.g. executable or shell script named .jpg)", () => {
      const exeBuffer = Buffer.from("MZ\x90\x00\x03\x00\x00\x00\x04\x00\x00\x00\xff\xff\x00\x00", "ascii");
      const res = validateImageMagicBytes(exeBuffer);
      expect(res.valid).toBe(false);

      const scriptBuffer = Buffer.from("#!/bin/bash\nrm -rf /", "utf8");
      expect(validateImageMagicBytes(scriptBuffer).valid).toBe(false);
    });
  });

  describe("Strict Input Validation (Prevent Mass Assignment / Parameter Tampering)", () => {
    it("should reject CustomFood input containing unknown or injected parameters", () => {
      const maliciousPayload = {
        name: "Malicious Food",
        servingLabel: "1 bowl",
        servingGrams: 150,
        caloriesPerServing: 200,
        proteinPerServing: 10,
        carbsPerServing: 20,
        fatPerServing: 5,
        isAdmin: true, // Injected unexpected property
        sqlInjection: "DROP TABLE foods;--",
      };

      const parsed = CustomFoodFormSchema.safeParse(maliciousPayload);
      expect(parsed.success).toBe(false);
    });

    it("should reject SaveMealEntry input with unexpected fields", () => {
      const payloadWithInjectedRole = {
        mealType: "lunch",
        source: "manual",
        items: [
          {
            name: "Dal Tadka",
            grams: 180,
            kcal: 209,
            protein: 12.2,
            carbs: 26.1,
            fat: 6.5,
          },
        ],
        role: "superuser", // Injected
      };

      const parsed = SaveMealEntrySchema.safeParse(payloadWithInjectedRole);
      expect(parsed.success).toBe(false);
    });
  });
});
