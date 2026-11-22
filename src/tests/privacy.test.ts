import { describe, it, expect } from "vitest";
import { deleteUserAccount, exportUserData, cleanupUnsavedUploads } from "@/lib/privacy/account";
import { DEFAULT_KEEP_ORIGINAL_PHOTOS, UNSAVED_UPLOAD_RETENTION_HOURS } from "@/lib/privacy/constants";
import { calculateDietaryGoals } from "@/lib/nutrition/goals";

describe("Privacy and Data Rights (Task 4.6)", () => {
  describe("Default Privacy Settings & Named Constants", () => {
    it("should default to NOT keeping original photos (discard after cutout/thumbnail)", () => {
      expect(DEFAULT_KEEP_ORIGINAL_PHOTOS).toBe(false);
    });

    it("should specify 24 hours for unsaved upload lifecycle retention", () => {
      expect(UNSAVED_UPLOAD_RETENTION_HOURS).toBe(24);
    });
  });

  describe("Account Deletion Flow", () => {
    it("should successfully execute cascade purge across user records and media", async () => {
      const result = await deleteUserAccount("test-user-id-123");
      expect(result.success).toBe(true);
      expect(typeof result.purgedRecords).toBe("number");
    });
  });

  describe("Data Export Bundle", () => {
    it("should produce a complete, structured export of user profile, custom foods, and entries", async () => {
      const exportBundle = await exportUserData("test-user-id-123");
      expect(exportBundle.userId).toBe("test-user-id-123");
      expect(exportBundle.exportDate).toBeDefined();
      expect(exportBundle.profile).toBeDefined();
      expect(Array.isArray(exportBundle.customFoods)).toBe(true);
      expect(exportBundle.recentEntries).toBeDefined();
    });
  });

  describe("24-Hour Cleanup Job", () => {
    it("should execute cleanup job for orphaned photos without error", async () => {
      const cleanup = await cleanupUnsavedUploads();
      expect(cleanup.cleanedFiles).toBeGreaterThanOrEqual(0);
    });
  });

  describe("Minor Protection & Nutritional Safety", () => {
    it("strictly flags users under 18 and prevents automated deficit calorie targets", () => {
      const minorProfile = {
        age: 16,
        sex: "male" as const,
        heightCm: 170,
        weightKg: 65,
        activityLevel: "moderate" as const,
        goal: "lose" as const,
        units: "metric" as const,
      };

      const targets = calculateDietaryGoals(minorProfile);
      expect(targets.isUnder18).toBe(true);
      expect(targets.warningNotice).toContain("CalTracker does not automate calorie targets for minors under 18");
    });
  });
});
