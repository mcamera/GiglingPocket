"use client";

import dynamic from "next/dynamic";

const ConsoleShell = dynamic(
  () => import("../components/console/ConsoleShell").then((m) => m.ConsoleShell),
  { ssr: false },
);

export function ClientShell() {
  return <ConsoleShell />;
}
