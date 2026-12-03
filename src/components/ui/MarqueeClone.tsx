"use client";

import { useEffect, useRef } from "react";

/**
 * The second half of a seamless marquee, built in the browser.
 *
 * A CSS marquee loops by translating a track that holds two identical
 * copies of its content. Rendering both copies on the server doubled the
 * markup AND the RSC payload for content no one reads twice: the partner
 * strip and the review wall were ~130 KB of the homepage's 570 KB HTML,
 * and the phone has to parse and lay out every byte before it can paint
 * the hero. The duplicate is decorative and already aria-hidden, so it is
 * cloned from the first copy after hydration instead.
 *
 * Place it directly after the element it should copy. It renders a
 * `display: contents` host, so the clone sits in the parent's flex row
 * exactly where the server-rendered second copy used to.
 *
 * Motion: the parent carries `data-marquee-pending`, which pauses every
 * animation inside it (see globals.css). It is removed once the clone is
 * in place, so the loop starts with both halves present and in step: no
 * jump when the track doubles in width, no gap between two copies that
 * started at different times. If JavaScript never runs, the row simply
 * stays still with every item visible once.
 */
export default function MarqueeClone() {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    const source = host?.previousElementSibling;
    // Strict Mode runs effects twice in development; clone only once.
    if (!host || !source || host.childElementCount > 0) return;

    const copy = source.cloneNode(true) as HTMLElement;
    copy.setAttribute("aria-hidden", "true");
    copy.querySelectorAll("[id]").forEach((node) => node.removeAttribute("id"));
    copy
      .querySelectorAll<HTMLElement>("a, button, input, [tabindex]")
      .forEach((node) => node.setAttribute("tabindex", "-1"));
    host.appendChild(copy);
    // The copy carries the source's pictures as they are right now, which in
    // production may still be held (`data-ld-src`, scripts/defer-next-scripts.mjs).
    // The loader only watches what it has seen, so ask it to look again.
    document.dispatchEvent(new Event("ld:watch"));

    host.closest("[data-marquee-pending]")?.removeAttribute("data-marquee-pending");
  }, []);

  return <div ref={hostRef} aria-hidden="true" style={{ display: "contents" }} />;
}
