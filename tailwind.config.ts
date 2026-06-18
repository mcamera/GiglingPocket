import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        screen: "var(--color-screen)",
        chassis: "var(--color-chassis)",
        ink: "var(--color-ink)",
        "ink-muted": "var(--color-ink-muted)",
        highlight: "var(--color-highlight)",
        "btn-face": "var(--color-btn-face)",
        "btn-shadow": "var(--color-btn-shadow)",
        "btn-action": "var(--color-btn-action)",
        "btn-label": "var(--color-btn-label)",
      },
      backgroundColor: {
        screen: "var(--color-screen)",
        chassis: "var(--color-chassis)",
        highlight: "var(--color-highlight)",
        "btn-face": "var(--color-btn-face)",
        "btn-action": "var(--color-btn-action)",
      },
      textColor: {
        ink: "var(--color-ink)",
        "ink-muted": "var(--color-ink-muted)",
        "btn-label": "var(--color-btn-label)",
      },
      fontFamily: {
        pixel: ["var(--font-pixel)", "monospace"],
      },
    },
  },
  safelist: ["bg-btn-action", "text-btn-label"],
  plugins: [],
};

export default config;
