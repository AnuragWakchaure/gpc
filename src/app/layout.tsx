import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Gram Panchayat Information Collection Portal",
  description:
    "Official bilingual portal for collecting Gram Panchayat profiles, infrastructure, schemes, and media for official village website development.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased min-h-screen">{children}</body>
    </html>
  );
}
