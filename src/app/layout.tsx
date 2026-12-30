import type { Metadata } from "next";
import { Figtree, Source_Serif_4 } from "next/font/google";
import { InlineScript } from "@/components/inline-script";
import { SiteHeader } from "@/components/site-header";
import { THEME_SCRIPT } from "@/lib/theme-script";
import "./globals.css";

const figtree = Figtree({ variable: "--font-figtree", subsets: ["latin"] });
const serif = Source_Serif_4({ variable: "--font-serif", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Nearby and Topic Feed", template: "%s" },
  description: "Two working prototypes: live nearby search, and one feed for a topic across platforms.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${figtree.variable} ${serif.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">
        <InlineScript html={THEME_SCRIPT} />
        <SiteHeader />
        {children}
      </body>
    </html>
  );
}
