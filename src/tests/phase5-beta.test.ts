import { describe, it, expect, beforeEach } from "vitest";
import { NextRequest } from "next/server";
import {
  hashInviteCode,
  verifyInviteCode,
  claimInviteCode,
  registerInviteCode,
  inMemoryBetaInvites,
} from "../lib/invites/invites";
import { POST as verifyInvitePost } from "../app/api/auth/verify-invite/route";
import { POST as feedbackPost } from "../app/api/feedback/route";
import { inMemoryFeedback } from "../lib/feedback/store";
import { GET as adminMetricsGet } from "../app/api/admin/metrics/route";

describe("Phase 5 Beta Launch Suite (Tasks 5.1 - 5.4)", () => {
  beforeEach(() => {
    inMemoryBetaInvites.clear();
    inMemoryFeedback.clear();
  });

  describe("Beta Invite System (Task 5.3)", () => {
    it("should hash invite codes with SHA-256 and normalize casing/whitespace", () => {
      const code1 = "  beta-7k2m-9p4x  ";
      const code2 = "BETA-7K2M-9P4X";
      expect(hashInviteCode(code1)).toBe(hashInviteCode(code2));
      expect(hashInviteCode(code1)).toMatch(/^[a-f0-9]{64}$/);
    });

    it("should verify valid registered invite codes", async () => {
      const testCode = "BETA-VALID-CODE";
      await registerInviteCode(testCode, 30);

      const result = await verifyInviteCode(testCode);
      expect(result.valid).toBe(true);
      expect(result.error).toBeUndefined();
    });

    it("should reject invalid, unformed, or unregistered codes", async () => {
      const badCode = "INVALID-CODE";
      const result = await verifyInviteCode(badCode);
      expect(result.valid).toBe(false);
      expect(result.error).toBeDefined();
    });

    it("should reject expired invite codes", async () => {
      const expiredCode = "BETA-OLD-EXPIRED";
      await registerInviteCode(expiredCode, -1); // expired 1 day ago

      const result = await verifyInviteCode(expiredCode);
      expect(result.valid).toBe(false);
      expect(result.error).toContain("expired");
    });

    it("should prevent double redemption of claimed invite codes", async () => {
      const singleUseCode = "BETA-ONCE-ONLY";
      await registerInviteCode(singleUseCode, 30);

      // 1st claim succeeds
      const claim1 = await claimInviteCode(singleUseCode, "user-123");
      expect(claim1.success).toBe(true);

      // 2nd claim fails
      const claim2 = await claimInviteCode(singleUseCode, "user-456");
      expect(claim2.success).toBe(false);
      expect(claim2.error).toContain("already been redeemed");
    });

    it("should verify invite code via /api/auth/verify-invite route", async () => {
      const apiCode = "BETA-ROUTE-TEST";
      await registerInviteCode(apiCode, 15);

      const req = new NextRequest("http://localhost:3000/api/auth/verify-invite", {
        method: "POST",
        body: JSON.stringify({ code: apiCode }),
      });
      const res = await verifyInvitePost(req);
      expect(res.status).toBe(200);

      const data = await res.json();
      expect(data.valid).toBe(true);
    });
  });

  describe("In-App Feedback System (Task 5.3)", () => {
    it("should accept valid feedback and record submission", async () => {
      const payload = {
        activity: "Scanning a meal photo",
        rating: 5,
        comment: "Recognized dal tadka and roti with perfect portion sizes!",
      };

      const req = new NextRequest("http://localhost:3000/api/feedback", {
        method: "POST",
        body: JSON.stringify(payload),
      });

      const res = await feedbackPost(req);
      expect(res.status).toBe(200);

      const data = await res.json();
      expect(data.success).toBe(true);
      expect(inMemoryFeedback.size).toBe(1);
    });

    it("should reject feedback with ratings outside 1-5 or empty comments", async () => {
      const invalidPayload = {
        activity: "General",
        rating: 6, // invalid
        comment: "", // too short
      };

      const req = new NextRequest("http://localhost:3000/api/feedback", {
        method: "POST",
        body: JSON.stringify(invalidPayload),
      });

      const res = await feedbackPost(req);
      expect(res.status).toBe(400);
      expect(inMemoryFeedback.size).toBe(0);
    });
  });

  describe("Admin Telemetry & Aggregation (Task 5.3)", () => {
    it("should return aggregated counts without personal data or images", async () => {
      // Seed sample feedback
      inMemoryFeedback.set("fb-1", {
        id: "fb-1",
        user_id: "user-1",
        activity: "General",
        rating: 4,
        comment: "Great UI design",
        screenshot_path: null,
        created_at: new Date().toISOString(),
      });

      const req = new NextRequest("http://localhost:3000/api/admin/metrics", {
        headers: { "x-admin-key": "caltracker_beta_admin_key" },
      });

      const res = await adminMetricsGet(req);
      expect(res.status).toBe(200);

      const data = await res.json();
      expect(data.totalSignups).toBeDefined();
      expect(data.totalScans).toBeDefined();
      expect(data.fallbackRate).toMatch(/^[0-9.]+%$/);
      expect(data.feedbackReceived).toBe(1);

      // Strict privacy check: confirm no emails or user objects exist in response
      expect(data.users).toBeUndefined();
      expect(data.emails).toBeUndefined();
      expect(data.images).toBeUndefined();
    });
  });
});
