"use client";

import { useEffect, useState } from "react";

type Settled<T> = { key: string; data?: T; error?: string; lastGood?: T };

/**
 * Loads `url` and reloads when it, or `version`, changes. The previous request is cancelled,
 * so a slow old answer can never replace a newer one.
 */
export function useApi<T>(url: string | null, version = 0) {
  const [settled, setSettled] = useState<Settled<T> | null>(null);
  const key = `${version}|${url}`;

  useEffect(() => {
    if (!url) return;
    const controller = new AbortController();
    fetch(url, { signal: controller.signal })
      .then(async (response) => {
        const body = await response.json();
        setSettled((before) =>
          response.ok ? { key, data: body as T, lastGood: body as T } : { key, error: body.message, lastGood: before?.lastGood },
        );
      })
      .catch(() => {
        if (controller.signal.aborted) return;
        setSettled((before) => ({
          key,
          error: "No connection to the server. Check your internet and try again.",
          lastGood: before?.lastGood,
        }));
      });
    return () => controller.abort();
  }, [url, key]);

  const current = url && settled?.key === key ? settled : null;
  return {
    data: current?.data,
    /** The last successful answer, kept while the next one loads or if it fails. */
    previous: url ? settled?.lastGood : undefined,
    error: current?.error,
    loading: Boolean(url) && !current,
  };
}
