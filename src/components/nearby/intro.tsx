import { MapArt } from "@/components/art";
import { Icon } from "@/components/icons";
import type { Search } from "./search-form";

const EXAMPLES = [
  "Best biryani in Gachibowli, Hyderabad",
  "Pharmacy open now in Sector 48, Gurugram",
  "Someone to fix my leaking tap in Adelaide",
];

export function Intro({ onSearch }: { onSearch: (search: Search) => void }) {
  return (
    <div className="relative grid h-full content-end overflow-hidden px-4 pt-36 pb-4 lg:p-10">
      <MapArt className="absolute inset-0 h-full w-full" />
      <div className="relative max-w-xl rounded-2xl bg-surface p-5 lg:p-8">
        <p className="font-display text-3xl leading-tight font-semibold text-balance lg:text-5xl">Find what you need, nearby.</p>
        <p className="mt-2 text-muted lg:text-lg">Say it the way you would ask a neighbour. Every result is a real business, looked up as you search.</p>
        <ul aria-label="Example searches" className="mt-4 divide-y divide-line border-t border-line">
          {EXAMPLES.map((q) => (
            <li key={q}>
              <button type="button" onClick={() => onSearch({ q, place: "", lat: "", lng: "" })} className="flex min-h-13 w-full items-center gap-3 text-left font-semibold text-brand hover:text-ink">
                <Icon name="search" className="size-5" /> {q}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
