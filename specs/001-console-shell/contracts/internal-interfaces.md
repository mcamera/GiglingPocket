# Internal Interface Contracts: Console Shell (Feature 001)

This feature exposes **no external/network API**. The "contracts" are the thin,
project-owned interfaces at the boundaries the constitution requires us to wrap
(sound, persistence) plus the pure navigation reducer. They are the seams that unit
tests target with named fakes.

> Signatures are TypeScript-flavored intent, not final code. Implementation lives
> under `src/lib/` (see plan.md structure).

---

## SoundEngine (Web Audio boundary)

```ts
type SfxId = "boot" | "navigate" | "confirm" | "back" | "error";

interface SoundEngine {
  /** Resume/create the AudioContext. MUST be called from a user-gesture handler. */
  unlock(): Promise<void>;
  /** True once unlocked; before this, play() is a silent no-op (never throws). */
  readonly isUnlocked: boolean;
  /** Preload+decode all SFX buffers. Idempotent. */
  load(): Promise<void>;
  /** Play one SFX through the master gain bus. Unknown id = no-op + dev warn. */
  play(id: SfxId): void;
  /** Master gain = muted ? 0 : volume (0..1). */
  setGain(muted: boolean, volume: number): void;
}
```

**Contract rules**
- `play()` before `unlock()` MUST NOT throw and MUST NOT queue audio (FR-013).
- `setGain` clamps `volume` to `[0,1]`.
- A `FakeSoundEngine` records `play()` calls and gain changes for tests.

## PreferenceStore (persistence boundary)

```ts
interface StoredPrefs {
  theme: "16bit" | "dmg";
  sound: { muted: boolean; volume: number };
}

interface PreferenceStore {
  /** Returns persisted prefs or defaults; never throws on bad/missing data. */
  read(): StoredPrefs;
  /** Persists a partial update, merged over current. */
  write(patch: Partial<StoredPrefs>): void;
}
```

**Contract rules**
- Defaults: `{ theme: "16bit", sound: { muted: false, volume: 0.6 } }`.
- Corrupt JSON or out-of-range values are coerced to defaults/clamped, not surfaced
  as errors (SC-005, SC-009).
- A `FakePreferenceStore` backs an in-memory object for tests.

## Navigation reducer (pure, no I/O)

```ts
type InputIntent = "Up"|"Down"|"Left"|"Right"|"A"|"B"|"Start"|"Select";
type ScreenId = "boot"|"home"|"settings"|"coming-soon";

interface NavState {
  screen: ScreenId;
  stack: ScreenId[];
  focusIndex: number;
  focusCount: number;
}

function navReducer(state: NavState, intent: InputIntent): NavState;
```

**Contract rules (unit-tested)**
- `Up`/`Down` (and `Left`/`Right` where applicable) move `focusIndex` within
  `[0, focusCount)`, clamping at ends (no overshoot).
- `A` resolves the focused item's destination → pushes a screen (updates `stack`).
- `B` pops `stack`; on `home` it is a no-op; restores the prior screen's focus.
- `Start` pushes the `settings` screen (global shortcut); no-op if already there.
- `Select` returns `state` unchanged — the theme toggle is a caller side effect
  (`useTheme.toggle()`), not a reducer transition (FR-018).
- Reducer is deterministic and side-effect free; SFX/persistence/theme are triggered by
  the caller reacting to intents/state transitions, not by the reducer.

## ConsoleInput hook (intent source)

```ts
/** Normalizes keyboard events AND on-screen button taps into one InputIntent stream. */
function useConsoleInput(onIntent: (intent: InputIntent) => void): {
  /** Handlers bound to the on-screen D-pad / A / B / Start / Select buttons. */
  buttonHandlers: Record<"up"|"down"|"left"|"right"|"a"|"b"|"start"|"select", () => void>;
};
```

**Contract rules**
- Keyboard arrows/Enter/Escape and the on-screen buttons MUST emit identical intents
  (FR-003 parity). First intent also triggers `SoundEngine.unlock()` (D2/D6).
