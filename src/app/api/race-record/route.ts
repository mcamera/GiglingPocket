import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";

// Dev-only endpoint — writes one JSON file per event inside a session folder.
// Body: { session: string; filename: string; data: unknown }
export async function POST(req: NextRequest) {
  if (process.env.NODE_ENV !== "development") {
    return NextResponse.json({ ok: false }, { status: 403 });
  }
  const body = await req.json() as { session: string; filename: string; data: unknown };
  if (!body.session || !body.filename) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  const safeSession  = body.session.replace(/[^a-zA-Z0-9_-]/g, "_");
  const safeFilename = body.filename.replace(/[^a-zA-Z0-9_.-]/g, "_");
  const dir = path.join(process.cwd(), "recordings", safeSession);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(
    path.join(dir, safeFilename),
    JSON.stringify(body.data, null, 2),
    "utf8",
  );
  return NextResponse.json({ ok: true });
}
