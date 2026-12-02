import { SITE_URL } from "@/lib/constants";
import type { SiteCopy } from "@/lib/site-copy";
import type { PriceGroup } from "@/data/treatments";

/**
 * Schema.org builders shared across the site.
 *
 * Every node about the clinic carries the same `@id`, so the article and
 * treatment blocks on individual pages can point at the one MedicalBusiness
 * declared in the root layout instead of repeating it. Search engines merge
 * nodes that share an `@id` into a single entity.
 *
 * Nothing here asserts a rating, review count, award or medical claim. Every
 * value is the clinic's own published information or the page's own content.
 */

export const CLINIC_ID = `${SITE_URL}/#clinic`;
export const WEBSITE_ID = `${SITE_URL}/#website`;
const CLINIC_REF = { "@id": CLINIC_ID };

/** Makes a site-relative path absolute. Absolute URLs (Sanity CDN) pass through. */
export function absoluteUrl(pathOrUrl: string): string {
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  return `${SITE_URL}${pathOrUrl.startsWith("/") ? "" : "/"}${pathOrUrl}`;
}

/**
 * The clinic, plus the WebSite it publishes. Rendered once, in the root layout.
 *
 * - `postalCode` 80571 is the code on the clinic's own Google Maps listing.
 * - `geo` is deliberately absent: the Maps share link does not expose the
 *   pin's coordinates, and a guessed position is worse than none.
 * - `sameAs` lists profiles only. A wa.me chat link is a contact method, not
 *   a profile of the business, so it is left out here (the phone number is
 *   already declared as `telephone`).
 */
export function clinicJsonLd(copy: SiteCopy) {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "MedicalBusiness",
        "@id": CLINIC_ID,
        name: copy.siteName,
        description: copy.description,
        url: SITE_URL,
        logo: absoluteUrl("/images/brand/logo.png"),
        image: absoluteUrl("/images/clinic/reception.jpg"),
        email: copy.email,
        telephone: copy.phoneE164,
        hasMap: copy.mapsHref,
        currenciesAccepted: "IDR",
        address: {
          "@type": "PostalAddress",
          streetAddress: "Jl. Raya Silungan, Lodtunduh",
          addressLocality: "Ubud",
          addressRegion: "Bali",
          postalCode: "80571",
          addressCountry: "ID",
        },
        openingHoursSpecification: {
          "@type": "OpeningHoursSpecification",
          dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
          opens: "10:00",
          closes: "18:00",
        },
        sameAs: copy.socialLinks
          .map((social) => social.href)
          .filter((href) => !/^https?:\/\/(wa\.me|api\.whatsapp\.com)\//i.test(href)),
      },
      {
        "@type": "WebSite",
        "@id": WEBSITE_ID,
        url: SITE_URL,
        name: copy.siteName,
        inLanguage: "en",
        publisher: CLINIC_REF,
      },
    ],
  };
}

export type BlogPostingInput = {
  path: string;
  headline: string;
  description?: string;
  image?: string | null;
  datePublished?: string | null;
  dateModified?: string | null;
  section?: string;
};

/**
 * One blog article. The clinic is both author and publisher: posts carry no
 * named author field yet, and naming a doctor who did not write the piece
 * would be an invented byline. Add a Person `author` once Studio has one.
 */
export function blogPostingJsonLd(post: BlogPostingInput) {
  const url = absoluteUrl(post.path);
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    "@id": `${url}#article`,
    mainEntityOfPage: url,
    url,
    // Google truncates headline at 110 characters.
    headline: post.headline.trim().slice(0, 110),
    ...(post.description?.trim() ? { description: post.description.trim() } : {}),
    image: [absoluteUrl(post.image || "/images/clinic/reception.jpg")],
    ...(post.datePublished ? { datePublished: post.datePublished } : {}),
    ...(post.dateModified || post.datePublished
      ? { dateModified: post.dateModified || post.datePublished }
      : {}),
    ...(post.section ? { articleSection: post.section } : {}),
    inLanguage: "en",
    author: { "@type": "Organization", ...CLINIC_REF, name: "Healthy Look Aesthetic", url: SITE_URL },
    publisher: CLINIC_REF,
    isPartOf: { "@id": WEBSITE_ID },
  };
}

export type TreatmentServiceInput = {
  path: string;
  name: string;
  description?: string;
  image?: string | null;
  category?: string;
  priceGroups?: PriceGroup[];
};

/**
 * A treatment as a Service the clinic provides, with its published prices.
 *
 * Prices become an AggregateOffer over every priced row on the page (rows
 * marked "By Consultation" have no price and are skipped). The table is the
 * source rather than the "from" figure on the cards, because the cards and
 * tables disagree on a few treatments and the markup has to match what the
 * page shows next to it.
 */
export function treatmentServiceJsonLd(t: TreatmentServiceInput) {
  const url = absoluteUrl(t.path);
  const prices = (t.priceGroups ?? [])
    .flatMap((group) => group.rows)
    .map((row) => row.price)
    .filter((price): price is number => typeof price === "number" && price > 0);

  return {
    "@context": "https://schema.org",
    "@type": "Service",
    "@id": `${url}#service`,
    name: t.name,
    serviceType: t.name,
    ...(t.category ? { category: t.category } : {}),
    ...(t.description ? { description: t.description } : {}),
    url,
    ...(t.image ? { image: absoluteUrl(t.image) } : {}),
    provider: CLINIC_REF,
    areaServed: { "@type": "Place", name: "Ubud, Bali, Indonesia" },
    ...(prices.length
      ? {
          offers: {
            "@type": "AggregateOffer",
            priceCurrency: "IDR",
            lowPrice: Math.min(...prices),
            highPrice: Math.max(...prices),
            offerCount: prices.length,
            url: `${url}#pricing`,
          },
        }
      : {}),
  };
}

/** `<` escaped: several of these values are typed by editors in Studio. */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
