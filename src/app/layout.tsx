import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Stadshuset | Azeroths kommunhus",
    template: "%s | Stadshuset",
  },
  description: "Stadshuset - gemenskap och information för vår WoW-guild.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="sv" className="h-full antialiased">
      <body className="min-h-full">{children}</body>
    </html>
  );
}
