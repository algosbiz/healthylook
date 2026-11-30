import type { PortableTextBlock } from "@portabletext/types";

export type FaqEntry = { question: string; answer: string };

/**
 * The FAQ of a blog article, read from its body, for an FAQPage block.
 *
 * ── WHY IT IS READ FROM THE BODY ─────────────────────────────────────
 * Google only accepts FAQ markup for questions and answers a reader can
 * see on the page. Reading them from the body keeps the two identical: an
 * editor who fixes an answer in Studio fixes the markup with it, and there
 * is no second copy to forget.
 *
 * ── THE SHAPE IT LOOKS FOR ───────────────────────────────────────────
 * A heading that says FAQ or "Frequently Asked Questions" (any level),
 * then each question as a heading ONE level below it, each followed by its
 * answer. The section ends at the next heading at the FAQ heading's level
 * or above. A paragraph between the FAQ heading and the first question is
 * an intro and belongs to no answer.
 *
 *   H2  Frequently Asked Questions
 *   H3  Does mesotherapy hurt?
 *       Most people find it tolerable. …
 *   H3  Is there downtime after mesotherapy?
 *       …
 *
 * Several older articles imported from WordPress put the questions at the
 * SAME level as their "FAQ" heading (H2 FAQ, then H2 questions). Those get
 * no markup on purpose: with every heading at one level there is no telling
 * where the FAQ stops and the next section starts. Making the questions one
 * level lower in Studio is all it takes to give such an article the markup.
 */

const FAQ_HEADING = /\bFAQs?\b|frequently asked questions/i;

type TextBlock = PortableTextBlock & {
  style?: string;
  children?: Array<{ text?: string }>;
};

function headingLevel(block: PortableTextBlock): number | null {
  if (block._type !== "block") return null;
  const match = /^h([1-6])$/.exec((block as TextBlock).style ?? "");
  return match ? Number(match[1]) : null;
}

/** The block's words on one line: soft breaks and runs of spaces collapse. */
function plainText(block: PortableTextBlock): string {
  if (block._type !== "block") return "";
  return ((block as TextBlock).children ?? [])
    .map((child) => child.text ?? "")
    .join("")
    .replace(/\s+/g, " ")
    .trim();
}

export function faqsFromPortableText(body: PortableTextBlock[] | null | undefined): FaqEntry[] {
  if (!body?.length) return [];

  const start = body.findIndex(
    (block) => headingLevel(block) !== null && FAQ_HEADING.test(plainText(block)),
  );
  if (start < 0) return [];

  const faqLevel = headingLevel(body[start])!;
  const questionLevel = faqLevel + 1;
  const entries: FaqEntry[] = [];
  let current: { question: string; parts: string[] } | null = null;

  const finish = () => {
    if (current?.question && current.parts.length) {
      entries.push({ question: current.question, answer: current.parts.join("\n") });
    }
    current = null;
  };

  for (const block of body.slice(start + 1)) {
    const level = headingLevel(block);
    if (level !== null && level <= faqLevel) break;
    if (level === questionLevel) {
      finish();
      current = { question: plainText(block), parts: [] };
      continue;
    }
    // Pictures and tables add nothing a text answer can carry. An answer
    // that is only a table drops out, which beats a question with no answer.
    const text = plainText(block);
    if (current && text) current.parts.push(text);
  }
  finish();

  return entries;
}

export function faqPageJsonLd(entries: FaqEntry[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: entries.map(({ question, answer }) => ({
      "@type": "Question",
      name: question,
      acceptedAnswer: { "@type": "Answer", text: answer },
    })),
  };
}
