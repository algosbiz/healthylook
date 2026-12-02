import { serializeJsonLd } from "@/lib/structured-data";

/** Renders one JSON-LD block. Nothing visible. */
export default function JsonLd({ data }: { data: unknown }) {
  return (
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }} />
  );
}
