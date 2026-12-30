"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTheme } from "@/lib/use-theme";
import { Icon } from "./icons";

const TABS = [
  { href: "/nearby", label: "Nearby" },
  { href: "/feed", label: "Topic feed" },
] as const;

export function SiteHeader() {
  const pathname = usePathname();
  const [theme, setTheme] = useTheme();
  const other = theme === "dark" ? "light" : "dark";
  return (
    <header className="flex h-14 items-center justify-between shrink-0 border-b border-line bg-surface">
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
      <button type="button" aria-label={`Switch to ${other} colours`} onClick={() => setTheme(other)} className="mr-2 grid size-11 place-items-center rounded-full text-muted hover:bg-brand-soft hover:text-brand lg:mr-4">
        <Icon name={theme === "dark" ? "sun" : "moon"} className="size-5" />
      </button>
    </header>
  );
}
