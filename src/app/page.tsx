import Link from "next/link";
import { FeedArt, MapArt } from "@/components/art";

const APPS = [
  { href: "/nearby", title: "Nearby", Art: MapArt, text: "Ask for a business or service in plain words. See real places around you, on a list and a map." },
  { href: "/feed", title: "Topic feed", Art: FeedArt, text: "Pick a topic. Read and watch what YouTube, Mastodon, Bluesky and Hacker News are saying about it." },
] as const;

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 lg:px-6 lg:py-14">
      <h1 className="max-w-2xl font-display text-4xl leading-tight font-semibold text-balance lg:text-5xl">Two working prototypes, both on live data.</h1>
      <ul className="mt-8 grid gap-5 md:grid-cols-2">
        {APPS.map(({ href, title, text, Art }) => (
          <li key={href}>
            <Link href={href} className="group flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-surface hover:border-brand">
              <Art className="aspect-[16/10] w-full" />
              <div className="p-6">
                <h2 className="font-display text-2xl font-semibold group-hover:text-brand">{title}</h2>
                <p className="mt-1 text-muted">{text}</p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-8 text-sm text-muted"><Link href="/privacy" className="underline underline-offset-4">Terms and privacy</Link></p>
    </main>
  );
}
