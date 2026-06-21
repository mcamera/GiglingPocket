import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";

export async function GET(req: NextRequest) {
  if (process.env.NODE_ENV !== "development") {
    return NextResponse.json({ ok: false }, { status: 403 });
  }

  const { searchParams } = req.nextUrl;
  const session = searchParams.get("session");
  const recordingsDir = path.join(process.cwd(), "recordings");

  if (!session) {
    if (!fs.existsSync(recordingsDir)) return NextResponse.json({ sessions: [] });
    const sessions = fs.readdirSync(recordingsDir).filter((n) =>
      fs.statSync(path.join(recordingsDir, n)).isDirectory()
    );
    return NextResponse.json({ sessions: sessions.sort().reverse() });
  }

  const safeSession = session.replace(/[^a-zA-Z0-9_-]/g, "_");
  const sessionDir = path.join(recordingsDir, safeSession);
  if (!fs.existsSync(sessionDir)) {
    return NextResponse.json({ error: "session not found" }, { status: 404 });
  }

  const files = fs.readdirSync(sessionDir).sort();
  const polls: unknown[] = [];
  let lastTickFetch: unknown = null;

  for (const file of files) {
    const content = JSON.parse(fs.readFileSync(path.join(sessionDir, file), "utf8")) as {
      data: unknown;
    };
    if (file.endsWith("-poll.json")) {
      polls.push(content.data);
    } else if (file.endsWith("-tick-fetch.json")) {
      lastTickFetch = content.data;
    }
  }

  // Extract raceId from session folder name (race-12489-1782066628433 → "12489")
  const match = safeSession.match(/^race-(\d+)-/);
  const raceId = match?.[1] ?? "0";

  return NextResponse.json({ raceId, polls, lastTickFetch });
}
