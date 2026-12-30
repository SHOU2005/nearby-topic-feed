import { Icon } from "@/components/icons";
import type { Search } from "./search-form";

const EXAMPLES = [
  "Best biryani in Gachibowli, Hyderabad",
  "Pharmacy open now in Sector 48, Gurugram",
  "Someone to fix my leaking tap in Adelaide",
];

export function Intro({ onSearch }: { onSearch: (search: Search) => void }) {
  return (
    <div className="grid h-full content-center bg-brand-soft px-4 py-10 lg:px-16">
      <div className="max-w-xl">
        <p className="font-display text-4xl leading-tight font-semibold text-balance lg:text-5xl">Find what you need, nearby.</p>
        <p className="mt-3 text-lg text-muted">Say it the way you would ask a neighbour. Every result is a real business, looked up as you search.</p>
        <h2 className="mt-8 font-semibold">Try one</h2>
        <ul className="mt-2 divide-y divide-brand/15 border-y border-brand/15">
          {EXAMPLES.map((q) => (
            <li key={q}>
              <button type="button" onClick={() => onSearch({ q, place: "", lat: "", lng: "" })} className="flex min-h-14 w-full items-center gap-3 text-left text-lg font-medium text-brand hover:text-ink">
                <Icon name="search" className="size-5" /> {q}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
