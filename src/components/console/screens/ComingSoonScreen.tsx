"use client";

interface ComingSoonScreenProps {
  modeName: string;
  onBack: () => void;
}

const MODE_BLURBS: Record<string, string> = {
  spectator: "Watch live races from the Gigaverse. Coming in Phase 2.",
  player: "Enter the track. Race your pet. Coming in Phase 2.",
};

export function ComingSoonScreen({ modeName, onBack }: ComingSoonScreenProps) {
  const blurb = MODE_BLURBS[modeName.toLowerCase()] ?? "Coming soon.";

  return (
    <div className="w-full h-full flex flex-col items-center justify-center bg-screen p-6 font-pixel">
      <div className="text-highlight text-[8px] mb-4 tracking-widest uppercase">
        {modeName}
      </div>

      <div className="text-[7px] text-ink-muted text-center leading-5 mb-8 max-w-[160px]">
        {blurb}
      </div>

      <div className="border border-ink-muted px-3 py-2">
        <span className="text-[6px] text-ink-muted">UNDER CONSTRUCTION</span>
      </div>

      <div className="absolute bottom-3 text-ink-muted text-[6px]">
        B BACK
      </div>
    </div>
  );
}
