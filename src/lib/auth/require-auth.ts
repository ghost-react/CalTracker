import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export interface AuthenticatedUser {
  id: string;
  email?: string;
}

/**
 * Shared authentication helper for CalTracker API routes.
 * Strictly verifies the session with Supabase auth and returns the user.
 * If unauthenticated or token invalid, returns a 401 response with no leaked details.
 */
export async function requireAuth(
  _request?: NextRequest
): Promise<{ user: AuthenticatedUser } | { response: NextResponse }> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user) {
      return {
        response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
      };
    }

    return { user: { id: user.id, email: user.email } };
  } catch {
    return {
      response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }
}
