import type { Metadata } from "next";
import { Suspense } from "react";
import { NearbyApp } from "@/components/nearby/nearby-app";

export const metadata: Metadata = { title: "Nearby: find what you need around you" };

export default function NearbyPage() {
  return (
    <Suspense>
      <NearbyApp />
    </Suspense>
  );
}
