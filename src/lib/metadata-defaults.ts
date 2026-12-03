import type { Metadata } from "next";

/**
 * Shared fallbacks for page metadata.
 *
 * ── Share image ──────────────────────────────────────────────────────────
 * Next merges `openGraph` SHALLOWLY: a page that sets any openGraph field
 * replaces the root layout's whole openGraph object, images included. So a
 * default image declared only in layout.tsx never reaches the pages that need
 * it — every CMS page sets an openGraph title, and 18 of them (home, pricing,
 * /ubud-bali, the blog index, several posts) shipped with no og:image at all,
 * which is a blank card when the link is pasted into WhatsApp or Facebook.
 * Each metadata builder therefore falls back to this explicitly.
 *
 * 1600×1067 clears the 1200px width Facebook and LinkedIn want for a large
 * card. Swap the file here if the clinic supplies a dedicated share graphic.
 */
export const DEFAULT_OG_IMAGES = [
  {
    url: "/images/clinic/reception.jpg",
    width: 1600,
    height: 1067,
    alt: "Reception at Healthy Look Aesthetic, Ubud, Bali",
  },
];

/** Returns `images` when it has at least one entry, otherwise the default. */
export function ogImagesOrDefault<T>(images: T | undefined | null) {
  if (Array.isArray(images) ? images.length > 0 : images) return images as T;
  return DEFAULT_OG_IMAGES;
}

/**
 * ── og:type and og:url ───────────────────────────────────────────────────
 * The same shallow merge as the share image: the layout's og:type never
 * reaches a page that sets its own openGraph, and no page set og:url at all.
 * An Ahrefs audit of 3 Dec 2026 ("Open Graph tags incomplete") listed all 61
 * indexable pages for it.
 *
 * Both are filled from what the page already says. og:url is the page's
 * canonical, made absolute by `metadataBase` exactly as the canonical tag is,
 * so the two cannot disagree. og:type is "website" unless the page set one
 * (blog posts say "article").
 *
 * Only metadata that already has an openGraph object is touched: giving one
 * to a page that has none would replace the layout's whole openGraph, title
 * and share image included.
 */
export function withOpenGraphTypeAndUrl(metadata: Metadata): Metadata {
  const openGraph = metadata.openGraph;
  if (!openGraph) return metadata;
  const canonical = metadata.alternates?.canonical;
  const url =
    typeof canonical === "string" || canonical instanceof URL ? canonical : canonical?.url;
  return {
    ...metadata,
    openGraph: {
      ...openGraph,
      type: ("type" in openGraph && openGraph.type) || "website",
      ...(url && !openGraph.url ? { url } : {}),
    } as Metadata["openGraph"],
  };
}

/**
 * ── Title suffix ─────────────────────────────────────────────────────────
 * The root layout's template appends " | Healthy Look Aesthetic" to every
 * plain-string title. Editors often already end their SEO title with the
 * brand, which produced titles such as
 *
 *   Exosome vs PRP vs Salmon DNA in Bali | Healthy Look Aesthetic. | Healthy Look Aesthetic
 *
 * A title that already names the clinic is used as written; any other title
 * still gets the suffix from the template.
 */
export function brandedTitle(title: string): Metadata["title"] {
  return /healthy\s*look/i.test(title) ? { absolute: title } : title;
}
