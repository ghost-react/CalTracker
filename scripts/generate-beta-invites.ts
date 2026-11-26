/**
 * Beta Invite Code Generation Script (Task 5.3)
 *
 * Usage:
 *   npx tsx scripts/generate-beta-invites.ts [--count=50] [--days=30]
 *
 * Output:
 *   Generates N cryptographically secure invite codes (e.g. BETA-A7K2-9XP4),
 *   stores SHA-256 hashes in the beta_invites table, and prints the plaintext
 *   codes for the project owner to distribute to beta testers.
 */

import crypto from "crypto";
import fs from "fs";
import path from "path";
import { hashInviteCode } from "../src/lib/invites/invites";
import { createAdminClient } from "../src/lib/supabase/server";

function generateSecureCode(): string {
  const chars = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ"; // exclude 0, 1, I, O for readability
  let part1 = "";
  let part2 = "";
  const randomBytes = crypto.randomBytes(8);
  for (let i = 0; i < 4; i++) {
    part1 += chars[randomBytes[i] % chars.length];
    part2 += chars[randomBytes[i + 4] % chars.length];
  }
  return `BETA-${part1}-${part2}`;
}

async function main() {
  const args = process.argv.slice(2);
  const countArg = args.find((a) => a.startsWith("--count="));
  const count = countArg ? parseInt(countArg.split("=")[1], 10) : 50;

  const daysArg = args.find((a) => a.startsWith("--days="));
  const days = daysArg ? parseInt(daysArg.split("=")[1], 10) : 30;

  const expiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();

  console.log("=================================================");
  console.log("CalTracker Beta Invite Code Generator");
  console.log(`Generating: ${count} codes | Validity: ${days} days (Expires: ${expiresAt.split("T")[0]})`);
  console.log("=================================================\n");

  const generatedCodes: string[] = [];
  const inviteRows: Array<{ code_hash: string; is_used: boolean; expires_at: string }> = [];

  for (let i = 0; i < count; i++) {
    const code = generateSecureCode();
    const codeHash = hashInviteCode(code);
    generatedCodes.push(code);
    inviteRows.push({
      code_hash: codeHash,
      is_used: false,
      expires_at: expiresAt,
    });
  }

  // Insert hashes into database
  try {
    const supabaseAdmin = createAdminClient();
    const { error } = await supabaseAdmin.from("beta_invites").upsert(inviteRows, { onConflict: "code_hash" });
    if (error) {
      console.warn(`[Notice] Database insert note: ${error.message} (Hashes still generated locally)`);
    } else {
      console.log(`✓ Successfully registered ${count} hashed codes into database.`);
    }
  } catch (err) {
    console.log(`[Notice] Offline/local mode: database not reachable. Generated ${count} codes.`);
  }

  // Write plaintext codes to private file
  const outDir = path.join(__dirname, "..", "evals");
  if (!fs.existsSync(outDir)) {
    fs.mkdirSync(outDir, { recursive: true });
  }

  const outFilePath = path.join(outDir, "beta-invites.txt");
  const fileContent = [
    `# CalTracker Beta Invite Codes (${count} codes, expires in ${days} days)`,
    `# Generated at: ${new Date().toISOString()}`,
    `# Share each code with ONE beta tester. Plaintext codes are NEVER stored in DB.`,
    "",
    ...generatedCodes,
  ].join("\n");

  fs.writeFileSync(outFilePath, fileContent, "utf-8");
  console.log(`✓ Plaintext invite codes saved to: ${outFilePath}`);

  console.log("\nSample codes generated:");
  generatedCodes.slice(0, 5).forEach((code, i) => console.log(`  ${i + 1}. ${code}`));
  console.log(`  ... and ${count - 5} more in evals/beta-invites.txt`);
}

main().catch((err) => {
  console.error("Invite generation failed:", err);
  process.exit(1);
});
