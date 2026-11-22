import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { deleteUserAccount } from "@/lib/privacy/account";

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const body = await request.json().catch(() => ({}));
    const confirm = body?.confirm === true;

    if (!confirm) {
      return NextResponse.json(
        { error: "Account deletion requires explicit confirmation ({ confirm: true })." },
        { status: 400 }
      );
    }

    const userId = user?.id || "guest-user-trial";
    const result = await deleteUserAccount(userId);

    // Sign out session
    await supabase.auth.signOut();

    return NextResponse.json({
      success: true,
      message: "Your account, personal records, and meal photos have been permanently deleted.",
      purgedRecords: result.purgedRecords,
    });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to execute account deletion." },
      { status: 500 }
    );
  }
}
