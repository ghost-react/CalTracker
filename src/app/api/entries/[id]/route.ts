import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth/require-auth";
import { deleteMealEntry, updateMealEntry } from "@/lib/entries/store";

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth(request);
  if ("response" in auth) {
    return auth.response;
  }

  try {
    const { id } = await params;
    const deleted = deleteMealEntry(id, auth.user.id);
    if (!deleted) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    return NextResponse.json({ success: true, deletedId: id });
  } catch {
    return NextResponse.json({ error: "Failed to delete entry" }, { status: 500 });
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth(request);
  if ("response" in auth) {
    return auth.response;
  }

  try {
    const { id } = await params;
    const body = await request.json();
    const updated = updateMealEntry(id, body, auth.user.id);
    if (!updated) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    return NextResponse.json({ success: true, entry: updated });
  } catch {
    return NextResponse.json({ error: "Failed to update entry" }, { status: 500 });
  }
}
