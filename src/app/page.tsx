import Link from "next/link";

const APPS = [
  { href: "/nearby", title: "Nearby", text: "Ask for a business or service in plain words. See real places around you, on a list and a map." },
  { href: "/feed", title: "Topic feed", text: "Pick a topic. Read and watch what YouTube, Mastodon, Bluesky and Hacker News are saying about it." },
] as const;

export default function Home() {
  return (
    <main className="mx-auto grid w-full max-w-5xl flex-1 content-center px-4 py-12 lg:px-6">
      <h1 className="max-w-2xl font-display text-4xl leading-tight font-semibold text-balance lg:text-5xl">Two working prototypes, both on live data.</h1>
      <ul className="mt-10 grid gap-4 md:grid-cols-2">
        {APPS.map(({ href, title, text }) => (
          <li key={href}>
            <Link href={href} className="block h-full rounded-xl bg-brand p-6 text-white hover:bg-ink">
              <h2 className="font-display text-2xl font-semibold">{title}</h2>
              <p className="mt-2 text-white/85">{text}</p>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
