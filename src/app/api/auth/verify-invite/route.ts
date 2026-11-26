import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { verifyInviteCode } from "@/lib/invites/invites";

const VerifyInviteSchema = z.object({
  code: z.string().min(4).max(64),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parseResult = VerifyInviteSchema.safeParse(body);

    if (!parseResult.success) {
      return NextResponse.json(
        { valid: false, error: "Invalid code format" },
        { status: 400 }
      );
    }

    const result = await verifyInviteCode(parseResult.data.code);
    return NextResponse.json(result, { status: result.valid ? 200 : 400 });
  } catch {
    return NextResponse.json(
      { valid: false, error: "Internal verification error" },
      { status: 500 }
    );
  }
}
