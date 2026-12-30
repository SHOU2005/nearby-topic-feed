import type { Metadata } from "next";
import { Suspense } from "react";
import { FeedApp } from "@/components/feed/feed-app";

export const metadata: Metadata = { title: "Topic feed: one topic, several platforms" };

export default function FeedPage() {
  return (
    <Suspense>
      <FeedApp />
    </Suspense>
  );
}
