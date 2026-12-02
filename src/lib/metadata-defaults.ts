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
