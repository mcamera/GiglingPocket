"use client";

interface ComingSoonScreenProps {
  modeName: string;
}

const MODE_BLURBS: Record<string, string> = {
  spectator: "Watch live races from the Gigaverse. Coming in Phase 2.",
  player: "Enter the track. Race your pet. Coming in Phase 2.",
};

export function ComingSoonScreen({ modeName }: ComingSoonScreenProps) {
  const blurb = MODE_BLURBS[modeName.toLowerCase()] ?? "Coming soon.";

  return (
    <div className="w-full h-full flex flex-col items-center justify-center bg-screen p-6 font-pixel">
      <div className="text-highlight text-[19px] sm:text-[14px] mb-4 tracking-widest uppercase">
        {modeName}
      </div>

      <div className="text-[13px] sm:text-[9px] text-ink-muted text-center leading-5 mb-8 max-w-[200px] sm:max-w-[160px]">
        {blurb}
      </div>

      <div className="border border-ink-muted px-3 py-2">
        <span className="text-[12px] sm:text-[7px] text-ink-muted">UNDER CONSTRUCTION</span>
      </div>

      <div className="absolute bottom-3 text-ink-muted text-[12px] sm:text-[7px]">
        B BACK
      </div>
    </div>
  );
}
