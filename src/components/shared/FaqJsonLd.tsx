import { faqPageJsonLd, type FaqEntry } from "@/lib/faq-schema";

/**
 * Emits a page's FAQPage block. Renders nothing visible, and nothing at all
 * for a page without questions. `<` is escaped for the same reason as in
 * BreadcrumbJsonLd: the text comes from editors.
 */
export default function FaqJsonLd({ faqs }: { faqs: FaqEntry[] }) {
  if (faqs.length === 0) return null;
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(faqPageJsonLd(faqs)).replace(/</g, "\\u003c"),
      }}
    />
  );
}
