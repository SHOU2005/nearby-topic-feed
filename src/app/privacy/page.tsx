import type { Metadata } from "next";

export const metadata: Metadata = { title: "Terms and privacy" };

const link = "font-semibold text-brand underline underline-offset-4";

export default function PrivacyPage() {
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 space-y-4 px-4 py-10 leading-relaxed">
      <h1 className="font-display text-4xl font-semibold">Terms and privacy</h1>
      <p>This site is a prototype. It has no accounts, no ads and no visitor tracking.</p>

      <h2 className="pt-4 font-display text-2xl font-semibold">What happens to your data</h2>
      <ul className="list-disc space-y-2 pl-5">
        <li><b>Your location</b> is read only when you press “Use my location”. It is rounded to about 11 metres and sent to the map services below to find places. It also appears in the page address, so think before you share that link.</li>
        <li><b>Your searches and topics</b> are sent to the services below. Answers from some of them are kept for a short time to stay within free limits. Google Places results are never kept.</li>
        <li><b>Your network address</b> is held in memory for up to an hour to limit how many searches one visitor can make. The hosting company, Vercel, also handles it to deliver the site.</li>
        <li><b>Your light or dark choice</b> is saved in your own browser.</li>
      </ul>

      <h2 className="pt-4 font-display text-2xl font-semibold">Services used</h2>
      <ul className="list-disc space-y-2 pl-5">
        <li>YouTube API Services. By using the feed you agree to the <a className={link} href="https://www.youtube.com/t/terms">YouTube Terms of Service</a>. See also the <a className={link} href="https://policies.google.com/privacy">Google Privacy Policy</a>.</li>
        <li>Google Maps. By using Nearby you agree to the <a className={link} href="https://maps.google.com/help/terms_maps/">Google Maps Terms</a> and the <a className={link} href="https://policies.google.com/privacy">Google Privacy Policy</a>.</li>
        <li>Map data and area lookup from <a className={link} href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>.</li>
        <li>Public posts from Mastodon, Bluesky and Hacker News. Pictures and videos load straight from these platforms, so they can see that your browser asked for them.</li>
      </ul>

      <h2 className="pt-4 font-display text-2xl font-semibold">No promises</h2>
      <p>Listings and posts belong to their owners and can be wrong or out of date. Check opening hours before you travel.</p>
    </main>
  );
}
