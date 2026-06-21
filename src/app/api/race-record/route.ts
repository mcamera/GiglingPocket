import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";

// Dev-only endpoint — appends one JSONL line to a recording file on disk.
export async function POST(req: NextRequest) {
  if (process.env.NODE_ENV !== "development") {
    return NextResponse.json({ ok: false }, { status: 403 });
  }
  const body = await req.json() as { file: string; line: string };
  if (!body.file || !body.line) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  // Sanitise: filename must be alphanumeric + dash/underscore/dot only
  const safe = body.file.replace(/[^a-zA-Z0-9._-]/g, "_");
  const dir = path.join(process.cwd(), "recordings");
  fs.mkdirSync(dir, { recursive: true });
  fs.appendFileSync(path.join(dir, safe), body.line + "\n", "utf8");
  return NextResponse.json({ ok: true });
}
