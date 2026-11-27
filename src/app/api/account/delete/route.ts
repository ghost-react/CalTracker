import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth/require-auth";
import { createClient } from "@/lib/supabase/server";
import { deleteUserAccount } from "@/lib/privacy/account";

export async function POST(request: NextRequest) {
  const auth = await requireAuth(request);
  if ("response" in auth) {
    return auth.response;
  }

  try {
    const body = await request.json().catch(() => ({}));
    const confirm = body?.confirm === true;

    if (!confirm) {
      return NextResponse.json(
        { error: "Account deletion requires explicit confirmation" },
        { status: 400 }
      );
    }

    const result = await deleteUserAccount(auth.user.id);

    // Sign out session
    const supabase = await createClient();
    await supabase.auth.signOut();

    return NextResponse.json({
      success: true,
      message: "Your account, personal records, and meal photos have been permanently deleted.",
      purgedRecords: result.purgedRecords,
    });
  } catch {
    return NextResponse.json({ error: "Failed to delete account" }, { status: 500 });
  }
}
