import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "GiglingPocket",
  description: "A fictional 16-bit handheld console experience",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-theme="16bit">
      <body>{children}</body>
    </html>
  );
}
