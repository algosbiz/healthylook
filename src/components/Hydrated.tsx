"use client";

import { useEffect } from "react";

/**
 * Announces that React has hydrated (`window.__ldHydrated` and the
 * `ld:hydrated` event), so the deferred-bundle loader injected by
 * scripts/defer-next-scripts.mjs can re-tap a button, or re-submit a form,
 * that the visitor used while the bundle was still held back.
 */
export default function Hydrated() {
  useEffect(() => {
    (window as unknown as { __ldHydrated?: boolean }).__ldHydrated = true;
    document.dispatchEvent(new Event("ld:hydrated"));
  }, []);
  return null;
}
