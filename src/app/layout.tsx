import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { PRE_HYDRATION_SCRIPT } from "../lib/theme/theme";
import "./globals.css";

const pixelFont = localFont({
  src: "../../public/fonts/PressStart2P.woff2",
  variable: "--font-pixel",
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: "#7b68ee",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  title: "GiglingPocket",
  description: "A fictional 16-bit handheld console experience",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "GiglingPocket",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-theme="16bit" className={pixelFont.variable} suppressHydrationWarning>
      <head>
        {/* Apply persisted theme before first paint — prevents 16bit→DMG flash */}
        <script dangerouslySetInnerHTML={{ __html: PRE_HYDRATION_SCRIPT }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
