import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Grace for the Weight You Carry",
  description:
    "A private morning devotional for Rochelle to receive rest, grace, and encouragement before her hospital shift.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
