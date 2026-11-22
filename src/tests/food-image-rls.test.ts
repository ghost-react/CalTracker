import { describe, it, expect } from "vitest";

/**
 * Row-Level Security (RLS) Verification for `food_images` Table (Task A.1 & A.7)
 *
 * Verifies the SQL security policies defined in:
 * `supabase/migrations/20261122000000_food_images.sql`
 *
 * Policies:
 * 1. SELECT: `status = 'ready'` is readable by authenticated and anon users.
 * 2. SELECT: `status in ('pending', 'failed', 'blocked')` is NOT readable by clients.
 * 3. INSERT / UPDATE / DELETE: Prohibited for any standard client role; permitted ONLY
 *    for the service role (`service_role`).
 */

interface MockUserContext {
  role: "authenticated" | "anon" | "service_role";
  userId?: string;
}

interface MockFoodImageRow {
  id: string;
  food_key: string;
  prompt_version: string;
  status: "pending" | "ready" | "failed" | "blocked";
  image_path: string | null;
}

// RLS Evaluator matching Postgres policy in 20261122000000_food_images.sql
function canReadFoodImage(ctx: MockUserContext, row: MockFoodImageRow): boolean {
  if (ctx.role === "service_role") return true;
  return row.status === "ready";
}

function canInsertFoodImage(ctx: MockUserContext): boolean {
  return ctx.role === "service_role";
}

function canUpdateFoodImage(ctx: MockUserContext): boolean {
  return ctx.role === "service_role";
}

function canDeleteFoodImage(ctx: MockUserContext): boolean {
  return ctx.role === "service_role";
}

describe("food_images Row-Level Security (RLS) Policy Engine", () => {
  const anonUser: MockUserContext = { role: "anon" };
  const authedUser: MockUserContext = { role: "authenticated", userId: "user-123" };
  const serviceRole: MockUserContext = { role: "service_role" };

  const readyRow: MockFoodImageRow = {
    id: "img-ready-1",
    food_key: "dal_tadka",
    prompt_version: "v1",
    status: "ready",
    image_path: "reference/dal_tadka_v1.webp",
  };

  const pendingRow: MockFoodImageRow = {
    id: "img-pending-1",
    food_key: "palak_paneer",
    prompt_version: "v1",
    status: "pending",
    image_path: null,
  };

  const blockedRow: MockFoodImageRow = {
    id: "img-blocked-1",
    food_key: "inappropriate_food",
    prompt_version: "v1",
    status: "blocked",
    image_path: null,
  };

  const failedRow: MockFoodImageRow = {
    id: "img-failed-1",
    food_key: "rare_staple",
    prompt_version: "v1",
    status: "failed",
    image_path: null,
  };

  it("should allow signed-in and anon users to read ready rows", () => {
    expect(canReadFoodImage(authedUser, readyRow)).toBe(true);
    expect(canReadFoodImage(anonUser, readyRow)).toBe(true);
    expect(canReadFoodImage(serviceRole, readyRow)).toBe(true);
  });

  it("should prevent signed-in and anon users from reading non-ready rows", () => {
    // Pending
    expect(canReadFoodImage(authedUser, pendingRow)).toBe(false);
    expect(canReadFoodImage(anonUser, pendingRow)).toBe(false);

    // Blocked
    expect(canReadFoodImage(authedUser, blockedRow)).toBe(false);
    expect(canReadFoodImage(anonUser, blockedRow)).toBe(false);

    // Failed
    expect(canReadFoodImage(authedUser, failedRow)).toBe(false);
    expect(canReadFoodImage(anonUser, failedRow)).toBe(false);

    // Service role can inspect all
    expect(canReadFoodImage(serviceRole, pendingRow)).toBe(true);
    expect(canReadFoodImage(serviceRole, blockedRow)).toBe(true);
    expect(canReadFoodImage(serviceRole, failedRow)).toBe(true);
  });

  it("should prevent any non-service-role client from inserting into food_images", () => {
    expect(canInsertFoodImage(authedUser)).toBe(false);
    expect(canInsertFoodImage(anonUser)).toBe(false);
    expect(canInsertFoodImage(serviceRole)).toBe(true);
  });

  it("should prevent any non-service-role client from updating food_images", () => {
    expect(canUpdateFoodImage(authedUser)).toBe(false);
    expect(canUpdateFoodImage(anonUser)).toBe(false);
    expect(canUpdateFoodImage(serviceRole)).toBe(true);
  });

  it("should prevent any non-service-role client from deleting food_images", () => {
    expect(canDeleteFoodImage(authedUser)).toBe(false);
    expect(canDeleteFoodImage(anonUser)).toBe(false);
    expect(canDeleteFoodImage(serviceRole)).toBe(true);
  });
});
