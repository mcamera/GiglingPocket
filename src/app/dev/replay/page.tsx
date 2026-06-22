"use client";

import { useEffect, useMemo, useState } from "react";
import { LiveRaceScreen } from "../../../components/console/screens/LiveRaceScreen";
import { PlaybackRacingApiClient } from "../../../lib/racing/PlaybackRacingApiClient";
import { PlaybackRaceSocket } from "../../../lib/racing/PlaybackRaceSocket";

interface SessionData {
  raceId: string;
  polls: unknown[];
  lastTickFetch: unknown;
}

export default function ReplayPage() {
  const [sessions, setSessions] = useState<string[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [sessionData, setSessionData] = useState<SessionData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/race-replay")
      .then((r) => r.json())
      .then((d: { sessions: string[] }) => setSessions(d.sessions))
      .catch(() => setError("Could not load sessions. Is NODE_ENV=development?"));
  }, []);

  useEffect(() => {
    if (!selected) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLoading(true);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSessionData(null);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setError(null);
    fetch(`/api/race-replay?session=${encodeURIComponent(selected)}`)
      .then((r) => r.json())
      .then((d: SessionData) => {
        setSessionData(d);
        setLoading(false);
      })
      .catch(() => {
        setError("Failed to load session data.");
        setLoading(false);
      });
  }, [selected]);

  // Create fresh client instances each time session data changes
  const [apiClient, socket] = useMemo(() => {
    if (!sessionData) return [null, null] as const;
    return [
      new PlaybackRacingApiClient(sessionData),
      new PlaybackRaceSocket(),
    ] as const;
  }, [sessionData]);

  if (apiClient && socket && sessionData) {
    return (
      <div className="h-screen flex flex-col">
        <div className="flex-shrink-0 flex items-center gap-3 px-3 py-2 bg-black border-b border-ink-muted/30">
          <button
            onClick={() => { setSelected(null); setSessionData(null); }}
            className="font-pixel text-[9px] text-ink-muted hover:text-ink"
          >
            ← SESSIONS
          </button>
          <span className="font-pixel text-[9px] text-highlight truncate">{selected}</span>
          <span className="font-pixel text-[9px] text-ink-muted ml-auto">
            {sessionData.polls.length} polls · 500ms interval · replay mode
          </span>
          {!sessionData.lastTickFetch && (
            <span className="font-pixel text-[9px] text-yellow-400/80">⚠ no tick data</span>
          )}
        </div>
        <div className="flex-1 overflow-hidden">
          <LiveRaceScreen
            key={selected ?? ""}
            raceId={sessionData.raceId}
            apiClient={apiClient}
            socket={socket}
            playSfx={() => {}}
            disableRecording
            pollIntervalMs={500}
            showDebugLog
          />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-screen p-6 font-pixel">
      <h1 className="text-[12px] text-highlight mb-1">RACE REPLAY</h1>
      <p className="text-[9px] text-ink-muted mb-1">dev only — replays recorded sessions without spending race limits</p>
      <p className="text-[8px] text-ink-muted mb-6">recording is OFF by default — set <code>NEXT_PUBLIC_RACE_RECORDING=1</code> in <code>.env.local</code> and restart dev to capture races</p>

      {error && (
        <p className="text-[9px] text-red-400 mb-4">{error}</p>
      )}

      {loading && (
        <p className="text-[9px] text-ink-muted animate-pulse">Loading session…</p>
      )}

      {!loading && sessions.length === 0 && !error && (
        <p className="text-[9px] text-ink-muted">No recordings found in <code>recordings/</code></p>
      )}

      <ul className="flex flex-col gap-2">
        {sessions.map((s) => (
          <li key={s}>
            <button
              onClick={() => setSelected(s)}
              className="text-[10px] text-ink hover:text-highlight underline text-left"
            >
              {s}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
