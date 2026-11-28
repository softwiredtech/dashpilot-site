"use client";

import { useEffect, useState } from "react";

/**
 * The current time in epoch ms, refreshed every second. Null on the server
 * and during hydration (pages are prerendered, so the build's clock would be
 * stale and mismatch the browser's); callers decide what to show until then.
 */
export function useNow(): number | null {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  return now;
}
