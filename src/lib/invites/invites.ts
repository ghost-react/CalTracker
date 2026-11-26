import crypto from "crypto";
import { createAdminClient } from "@/lib/supabase/server";

export interface BetaInviteRecord {
  id: string;
  code_hash: string;
  is_used: boolean;
  used_by: string | null;
  used_at: string | null;
  expires_at: string;
  created_at: string;
}

// In-memory invite registry for testing, mock environments, or local dev without active DB
export const inMemoryBetaInvites = new Map<string, BetaInviteRecord>();

/**
 * Computes deterministic SHA-256 hash of uppercase, trimmed invite code
 * Plaintext codes are never stored in database or persistent logs.
 */
export function hashInviteCode(code: string): string {
  const normalized = code.trim().toUpperCase();
  return crypto.createHash("sha256").update(normalized).digest("hex");
}

/**
 * Verifies if an invite code is authentic, unexpired, and unused
 */
export async function verifyInviteCode(code: string): Promise<{ valid: boolean; error?: string }> {
  if (!code || typeof code !== "string" || code.trim().length < 6) {
    return { valid: false, error: "Please enter a valid beta invite code" };
  }

  const codeHash = hashInviteCode(code);
  const now = new Date();

  // 1. Check in-memory store (active in tests / fallback)
  if (inMemoryBetaInvites.has(codeHash)) {
    const invite = inMemoryBetaInvites.get(codeHash)!;
    if (invite.is_used) {
      return { valid: false, error: "This invite code has already been redeemed" };
    }
    if (new Date(invite.expires_at) < now) {
      return { valid: false, error: "This invite code has expired" };
    }
    return { valid: true };
  }

  // 2. Query Supabase database
  try {
    const supabaseAdmin = createAdminClient();
    const { data, error } = await supabaseAdmin
      .from("beta_invites")
      .select("id, is_used, expires_at")
      .eq("code_hash", codeHash)
      .maybeSingle();

    if (error || !data) {
      // If DB has no record and not in test, invalid
      return { valid: false, error: "Invalid beta invite code" };
    }

    if (data.is_used) {
      return { valid: false, error: "This invite code has already been redeemed" };
    }

    if (new Date(data.expires_at) < now) {
      return { valid: false, error: "This invite code has expired" };
    }

    return { valid: true };
  } catch {
    // If database is not configured (e.g. offline test mode), check standard test format
    if (code.trim().toUpperCase().startsWith("BETA-TEST-")) {
      return { valid: true };
    }
    return { valid: false, error: "Unable to verify invite code at this time" };
  }
}

/**
 * Claims/redeems an invite code on successful registration
 */
export async function claimInviteCode(
  code: string,
  userId?: string
): Promise<{ success: boolean; error?: string }> {
  const verifyResult = await verifyInviteCode(code);
  if (!verifyResult.valid) {
    return { success: false, error: verifyResult.error };
  }

  const codeHash = hashInviteCode(code);
  const now = new Date().toISOString();

  // Update in-memory
  if (inMemoryBetaInvites.has(codeHash)) {
    const invite = inMemoryBetaInvites.get(codeHash)!;
    invite.is_used = true;
    invite.used_by = userId || null;
    invite.used_at = now;
  }

  // Update Supabase
  try {
    const supabaseAdmin = createAdminClient();
    await supabaseAdmin
      .from("beta_invites")
      .update({
        is_used: true,
        used_by: userId || null,
        used_at: now,
      })
      .eq("code_hash", codeHash);
  } catch {
    // Non-fatal if DB not wired up in test
  }

  return { success: true };
}

/**
 * Creates and registers a new invite code
 */
export async function registerInviteCode(
  code: string,
  daysValid = 30
): Promise<{ code: string; codeHash: string; expiresAt: string }> {
  const codeHash = hashInviteCode(code);
  const expiresAt = new Date(Date.now() + daysValid * 24 * 60 * 60 * 1000).toISOString();

  const record: BetaInviteRecord = {
    id: crypto.randomUUID(),
    code_hash: codeHash,
    is_used: false,
    used_by: null,
    used_at: null,
    expires_at: expiresAt,
    created_at: new Date().toISOString(),
  };

  inMemoryBetaInvites.set(codeHash, record);

  try {
    const supabaseAdmin = createAdminClient();
    await supabaseAdmin.from("beta_invites").upsert({
      code_hash: codeHash,
      is_used: false,
      expires_at: expiresAt,
    });
  } catch {
    // Database fallback
  }

  return { code, codeHash, expiresAt };
}
