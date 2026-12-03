import type { PortableTextBlock } from "@portabletext/types";
import type { Treatment } from "@/data/treatments";
import type { PricingSection } from "@/data/pricing";
import type { Doctor } from "@/data/doctors";
import type { CuratedCopyFieldName } from "@/data/sectionCopy";

export type SanityKeyed = {
  _key: string;
  _type: string;
};

export type SanityImage = {
  _key?: string;
  _type: "image";
  asset: {
    _ref: string;
    _type: "reference";
  };
  alt: string;
  caption?: string;
  /** "Show the whole image" — renders at the asset's own proportions
   *  instead of being cropped to the figure's default shape. */
  uncropped?: boolean;
  hotspot?: { x: number; y: number; height: number; width: number };
  crop?: { top: number; bottom: number; left: number; right: number };
};

export type SanityLink = {
  label: string;
  href: string;
  external?: boolean;
};

export type SectionTone =
  | "paper"
  | "white"
  | "wash"
  | "blush"
  | "lime"
  | "brown";

type SectionBase<TType extends string> = SanityKeyed & {
  _type: TType;
  isHidden?: boolean;
  anchor?: string;
  /** "h2" | "h3" | "h4", on the sections whose schema offers the choice. */
  headingLevel?: string;
};

export type HeroSection = SectionBase<"heroSection"> & {
  eyebrow?: string;
  title: string;
  description?: string;
  image: SanityImage;
  primaryAction?: SanityLink;
  secondaryAction?: SanityLink;
  presentation?: "home" | "inner";
};

export type RichTextSection = SectionBase<"richTextSection"> & {
  eyebrow?: string;
  title?: string;
  subtitle?: string;
  body: PortableTextBlock[];
  tone?: SectionTone;
  align?: "left" | "center";
  width?: "narrow" | "standard";
};

export type SplitContentSection = SectionBase<"splitContentSection"> & {
  eyebrow?: string;
  title: string;
  body?: PortableTextBlock[];
  image: SanityImage;
  imageSide?: "left" | "right";
  tone?: SectionTone;
  action?: SanityLink;
};

export type FeatureItem = SanityKeyed & {
  _type: "featureItem";
  title: string;
  text?: PortableTextBlock[];
  /** A short annotation shown smaller, separate from `text` — e.g. an
   *  asterisked "T&C Applied" note under the title. */
  note?: string;
  image?: SanityImage;
  action?: SanityLink;
};

export type FeatureGridSection = SectionBase<"featureGridSection"> & {
  eyebrow?: string;
  title: string;
  description?: string;
  items: FeatureItem[];
  columns?: 2 | 3 | 4;
  /** "cards" (default) or one of the three icon layouts — see IconList. */
  layout?: string;
  tone?: SectionTone;
};

export type GallerySection = SectionBase<"gallerySection"> & {
  eyebrow?: string;
  title: string;
  description?: string;
  images: SanityImage[];
  tone?: SectionTone;
};

export type FaqItem = SanityKeyed & {
  _type: "faqItem";
  question: string;
  answer: PortableTextBlock[];
};

export type FaqSection = SectionBase<"faqSection"> & {
  eyebrow?: string;
  title: string;
  description?: string;
  items: FaqItem[];
  tone?: "light" | "dark";
};

export type CtaSection = SectionBase<"ctaSection"> & {
  eyebrow?: string;
  title: string;
  text?: string;
  primaryAction: SanityLink;
  secondaryAction?: SanityLink;
  tone?: "lime" | "brown" | "blush";
};

export type CollectionSection = SectionBase<"collectionSection"> & {
  source:
    | "treatmentsDirectory"
    | "blogDirectory"
    | "pricingDirectory"
    | "bookingForm"
    | "giftCardForm";
  eyebrow?: string;
  title?: string;
  description?: string;
  tone?: SectionTone;
};

export const CURATED_SECTION_COMPONENTS = [
  "homeHero",
  "brandStory",
  "partners",
  "treatments",
  "treatmentHighlights",
  "whyUs",
  "doctors",
  "testimonials",
  "clinicExperience",
  "internationalPatients",
  "homeFaq",
  "blogTeaser",
  "booking",
] as const;

export type CuratedSectionComponent =
  (typeof CURATED_SECTION_COMPONENTS)[number];

/**
 * One card in the Treatment highlights section. `slug` is projected from the
 * treatment reference rather than stored, so the card follows the treatment
 * if its slug ever changes.
 */
export type SanityTreatmentHighlight = SanityKeyed & {
  _type: "treatmentHighlight";
  slug?: string;
  facts?: string[];
  isFeatured?: boolean;
  badge?: string;
};

/**
 * Curated sections reuse exact existing, data-driven components. Their records
 * live in related collections while bespoke blocks cover page-specific text
 * and images. No class names or arbitrary HTML enter Sanity.
 *
 * Every component's wording is optional and per section; the field names
 * come from CURATED_COPY in src/data/sectionCopy.ts, so they cannot drift
 * from the Studio schema that is built from the same list. All of them empty
 * is the normal state and means "render what the component ships with".
 * Treatment highlights also carries its card list.
 */
export type CuratedSection = SectionBase<"curatedSection"> &
  Partial<Record<CuratedCopyFieldName, string>> & {
    component: CuratedSectionComponent;
    highlights?: SanityTreatmentHighlight[];
    headingLevel?: string;
  };

export type PricingPromisePoint = SanityKeyed & {
  _type: "pricingPromisePoint";
  label: string;
  detail?: string;
};

export type PricingPromiseSection = SectionBase<"pricingPromiseSection"> & {
  eyebrow?: string;
  title: string;
  description?: string;
  points: PricingPromisePoint[];
};

/** `label` is Studio-only bookkeeping — see the schema's own comment for why
 *  this type needs at least one real field. Nothing here drives rendering. */
export type CategoryNavSection = SectionBase<"categoryNavSection"> & {
  label?: string;
};

export type TaglineSection = SectionBase<"taglineSection"> & {
  text: string;
};

export type DisclaimerSection = SectionBase<"disclaimerSection"> & {
  lead: string;
  text: string;
};

/** `label` is Studio-only bookkeeping, same reasoning as CategoryNavSection. */
export type ResultsNavSection = SectionBase<"resultsNavSection"> & {
  label?: string;
};

export type PageSection =
  | HeroSection
  | RichTextSection
  | SplitContentSection
  | FeatureGridSection
  | GallerySection
  | FaqSection
  | CtaSection
  | CollectionSection
  | CuratedSection
  | PricingPromiseSection
  | CategoryNavSection
  | TaglineSection
  | DisclaimerSection
  | ResultsNavSection;

export type SeoFields = {
  title?: string;
  description?: string;
  image?: SanityImage;
  noIndex?: boolean;
};

export type SanityPage = {
  _id: string;
  _type: "page";
  title: string;
  path: string;
  sections: PageSection[];
  seo?: SeoFields;
};

export type SanityCategory = {
  _id: string;
  title: string;
  slug: string;
};

export type SanityPost = {
  _id: string;
  _type: "post";
  /** Only selected by postBySlugQuery; used as the article's dateModified. */
  _updatedAt?: string;
  title: string;
  slug: string;
  excerpt?: string;
  coverImage?: SanityImage;
  publishedAt?: string;
  categories?: SanityCategory[];
  body: PortableTextBlock[];
  seo?: SeoFields;
};

export type SiteSettings = {
  _id: "siteSettings";
  title?: string;
  announcement?: string;
  defaultSeo?: SeoFields;
};

export type SanityTreatmentSection = {
  _key: string;
  title?: string;
  headingLevel?: string;
  anchor?: string;
  /** Layout and surface, both per section and both optional — see
   *  treatmentSection.ts for why they are not a template-wide redesign. */
  display?: string;
  tone?: string;
  points?: string[];
  // Prose blocks and tables share one array, so `_type` is what tells them
  // apart — Sanity stamps it on every array member and it is the only
  // reliable discriminator once the two are interleaved.
  blocks?: Array<{
    _key: string;
    _type?: string;
    heading?: string;
    headingLink?: string;
    headingLevel?: string;
    body?: PortableTextBlock[];
    paragraphs?: string[];
    image?: SanityImage;
    caption?: string;
    columns?: string[];
    /** Whether the first cell of each row names it — see treatmentSection.ts. */
    labelFirstColumn?: boolean;
    rows?: Array<{ _key: string; cells?: string[] }>;
  }>;
  image?: SanityImage;
};

export type SanityTreatmentDocument = Omit<
  Treatment,
  "image" | "priceGroups" | "resultsNote"
> & {
  /** Raw block; mapped to the page type in content.ts. */
  resultsNote?: SanityTreatmentSection["blocks"] extends Array<infer B> ? B : never;
  _id: string;
  _type: "treatment";
  image?: SanityImage;
  priceGroups?: Array<{
    _key: string;
    title?: string;
    note?: string;
    rows: Array<{
      _key: string;
      label: string;
      price?: number;
      discountPrice?: number;
      unit?: string;
      description?: string;
    }>;
  }>;
  /**
   * The document shape, not the page shape: images here are still Sanity
   * references. getSanityTreatments resolves each to a URL so the page and
   * the fallback CMS hand TreatmentDetail the same `TreatmentSection`.
   */
  sections?: SanityTreatmentSection[];
  faqs?: Array<{
    _key: string;
    question: string;
    answer: PortableTextBlock[];
  }>;
  /** Ordered — see the journeyStep schema for why the sequence is content. */
  journey?: Array<{
    _key: string;
    label: string;
    duration?: string;
    /** Optional rich text — what happens in this step. Carries links. */
    body?: PortableTextBlock[];
  }>;
  featuredOnHomepage?: boolean;
  featuredOrder?: number;
  mostPopular?: boolean;
  seo?: SeoFields;
};

export type SanityPricingSectionDocument = {
  _id: string;
  _type: "pricingSection";
  title: string;
  category: PricingSection["category"];
  order?: number;
  groups: Array<{
    _key: string;
    title?: string;
    note?: string;
    rows: Array<{
      _key: string;
      label: string;
      price?: number;
      discountPrice?: number;
      unit?: string;
      description?: string;
    }>;
  }>;
};

export type SanitySiteSettings = {
  _id: string;
  _type: "siteSettings";
  title?: string;
  announcement?: string;
  tagline?: string;
  description?: string;
  heroHeadline?: string;
  heroSubheadline?: string;
  brandIntro?: string;
  brandStory?: string[];
  brandPhilosophy?: string[];
  phoneDisplay?: string;
  phoneE164?: string;
  whatsappNumber?: string;
  email?: string;
  address?: string;
  openingHours?: string;
  mapsHref?: string;
  socialLinks?: SanityLink[];
  bookingLabel?: string;
  bookingHref?: string;
  bookingTimeSlots?: string[];
  bookingTreatmentOptions?: string[];
  clinicPhilosophy?: string;
  licenceStatement?: string;
  licenceNumber?: string;
  safetyStatement?: string;
  highlights?: Array<{ _key: string; title: string; tagline: string; description: string }>;
  safetyProtocols?: Array<{ _key: string; title: string; description: string }>;
  internationalPoints?: Array<{ _key: string; title: string; note?: string }>;
  clinicFaqs?: Array<{ _key: string; question: string; answer: PortableTextBlock[] }>;
  glanceTitle?: string;
  glanceLabels?: {
    startingFrom?: string;
    treatmentTime?: string;
    anaesthesia?: string;
    downtime?: string;
    initialResult?: string;
    fullResult?: string;
    category?: string;
    performedBy?: string;
  };
  glanceUnpublished?: string;
  bookTreatmentLabel?: string;
  headingLevels?: {
    glance?: string;
    pricing?: string;
    journey?: string;
    results?: string;
    safety?: string;
    doctor?: string;
    faq?: string;
    related?: string;
  };
  sectionHeadings?: {
    aboutEyebrow?: string;
    pricingTitle?: string;
    journeyEyebrow?: string;
    journeyTitle?: string;
    safetyEyebrow?: string;
    safetyTitle?: string;
    faqEyebrow?: string;
    faqTitle?: string;
    resultsTitle?: string;
    relatedEyebrow?: string;
  };
  defaultSeo?: SeoFields;
};

export type SanityPartnerDocument = {
  _id: string;
  _type: "partner";
  name: string;
  logo?: SanityImage;
  order?: number;
};

export type SanityDoctorDocument = Omit<Doctor, "id" | "photo" | "registration"> & {
  _id: string;
  _type: "doctor";
  photo: SanityImage;
  registrationNumber: string;
  registryUrl: string;
  order?: number;
};

export type SanityTestimonialDocument = {
  _id: string;
  _type: "testimonial";
  name: string;
  quote: string;
  source: string;
  featured?: boolean;
  treatmentSlugs?: string[];
  order?: number;
};
