"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/nearby", label: "Nearby" },
  { href: "/feed", label: "Topic feed" },
] as const;

export function SiteHeader() {
  const pathname = usePathname();
  return (
    <header className="h-14 shrink-0 border-b border-line bg-white">
      <nav aria-label="Prototypes" className="flex h-full gap-6 px-4 lg:px-6">
        {TABS.map(({ href, label }) => (
          <Link
            key={href}
            href={href}
            aria-current={pathname === href ? "page" : undefined}
            className="flex items-center border-b-2 border-transparent pt-0.5 font-medium text-muted hover:text-ink aria-[current=page]:border-brand aria-[current=page]:text-ink"
          >
            {label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
