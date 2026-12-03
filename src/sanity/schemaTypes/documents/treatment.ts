import { defineArrayMember, defineField, defineType } from "sanity";
import { headingLevelField } from "../objects/headingLevel";

const categoryOptions = [
  { title: "Facial Enhancement", value: "facial-enhancement" },
  { title: "Skin Treatments", value: "skin-treatments" },
  { title: "Body Treatments", value: "body-treatments" },
  { title: "Hair & Booster", value: "hair-booster" },
];

export const treatment = defineType({
  name: "treatment",
  title: "Treatment",
  type: "document",
  groups: [
    { name: "overview", title: "Overview", default: true },
    { name: "clinical", title: "At a glance" },
    { name: "pricing", title: "Pricing" },
    { name: "content", title: "Page content" },
    { name: "seo", title: "SEO" },
  ],
  fields: [
    /* ── WARNINGS, NOT ERRORS ──────────────────────────────────
     * A required field blocks Publish, which meant a treatment could not
     * go live until every one of these was written — including the
     * catalogue description, which is copy, not structure. The clinic
     * writes a page over several sittings, so that is the wrong trade.
     *
     * These are warnings instead: Studio still says the field is missing,
     * in amber, and publishing goes ahead. The page renders around an
     * empty one rather than printing a blank — see TreatmentDetail.
     *
     * `slug` keeps its hard requirement, and is the only one that does:
     * without it the treatment has no URL, and the query that builds the
     * catalogue drops it outright. An error is honest about that; a
     * warning would leave a published treatment silently absent from the
     * site with nothing to explain why. The Generate button fills it from
     * the name, so it costs a click.
     */
    defineField({ name: "name", title: "Catalogue name", type: "string", group: "overview", validation: (Rule) => Rule.required().warning("Every other page refers to the treatment by this name.") }),
    defineField({ name: "h1", title: "Page heading", type: "string", group: "overview" }),
    defineField({ name: "slug", title: "URL slug", type: "slug", group: "overview", options: { source: "name", maxLength: 120 }, validation: (Rule) => Rule.required() }),
    defineField({ name: "path", title: "Custom full path", type: "string", group: "overview", description: "Normally empty. Use only when the real URL is outside /ubud-bali/." }),
    defineField({ name: "category", title: "Category", type: "string", group: "overview", options: { list: categoryOptions }, validation: (Rule) => Rule.required().warning("Without a category the treatment is missing from the menu and the category listings.") }),
    /* ── THE HEADING OVER THE DESCRIPTION ─────────────────────
     * This was a fixed label rendered as a plain <span> — "About this
     * treatment" on all 31 pages, invisible to search engines because a
     * span is not a heading. It is now a real heading, and its wording is
     * writable per treatment: the phrase above a description is prime
     * space for the term that page should rank on ("About XERF skin
     * tightening in Ubud"), and that term is different on every page.
     *
     * Left empty it falls back to Site settings → Treatment page → About
     * — eyebrow, so nothing has to be filled in for the 31 existing pages
     * to keep reading exactly as they do now.
     */
    defineField({
      name: "aboutHeading",
      title: "About — heading",
      type: "string",
      group: "overview",
      description:
        "The small gold line above the description, e.g. “About this treatment”. Write the phrase this page should rank on. Leave empty to use the site-wide wording. · ID: Baris emas kecil di atas deskripsi, misalnya “About this treatment”. Tulis frasa yang ingin diranking halaman ini. Kosongkan untuk memakai teks site-wide.",
    }),
    headingLevelField({
      name: "aboutHeadingLevel",
      title: "About — heading level",
      group: "overview",
      initialValue: "h2",
      applies: "The level of the heading above the description.",
      appliesId: "Level untuk heading di atas deskripsi.",
    }),
    /* The warning is the point. Emptying this field looks like it only
     * tidies the page it is on -- and it does, it removes a sentence the
     * hero has already said. What is not visible from here is that the
     * same field is the entire body of this treatment's card on the
     * homepage, on /ubud-bali, on /pricing and in every related-treatment
     * strip, all of which go blank. That is exactly what happened on XERF. */
    defineField({ name: "shortDescription", title: "Catalogue description", type: "text", rows: 3, group: "overview", description: "Shown on every card that links to this treatment, and under the page title unless “Hero intro” below is filled in. ⚠ Emptying it leaves those cards blank. It also opens the About section on treatments that have no Introduction below. · ID: Tampil di setiap kartu yang menuju treatment ini, dan di bawah judul halaman kalau “Hero intro” di bawah kosong. ⚠ Kalau dikosongkan, kartu-kartu itu jadi kosong. Teks ini juga membuka bagian About pada treatment yang tidak punya Introduction di bawah." }),
    /* Separate from the catalogue description because the two jobs pull
     * apart: a card needs one short line, while the paragraph under the H1
     * is the page's direct answer to the search (the XERF revision of
     * 23 November 2026 calls it the answer box). Empty falls back to the
     * catalogue description, so every other treatment renders as before. */
    defineField({
      name: "answerBox",
      title: "Hero intro",
      type: "text",
      rows: 4,
      group: "overview",
      description:
        "The paragraph right under the page title, on this page only — cards keep the Catalogue description. Leave empty to show the Catalogue description there instead. · ID: Paragraf tepat di bawah judul halaman, hanya di halaman ini — kartu tetap memakai Catalogue description. Kosongkan untuk menampilkan Catalogue description di situ.",
    }),
    defineField({ name: "intro", title: "Introduction", type: "text", rows: 6, group: "overview" }),
    defineField({ name: "image", title: "Hero image", type: "imageWithAlt", group: "overview" }),
    defineField({
      name: "imagePosition",
      title: "Hero image crop",
      type: "string",
      group: "overview",
      description:
        "Where to anchor the photo when it is cropped into a wider card. Leave on centre unless the subject sits at one edge — a tall product shot whose device is in the top third loses it to a centre crop.",
      options: {
        list: [
          { title: "Centre (default)", value: "object-center" },
          { title: "Top", value: "object-top" },
          { title: "Bottom", value: "object-bottom" },
          { title: "Left", value: "object-left" },
          { title: "Right", value: "object-right" },
        ],
      },
    }),
    defineField({ name: "featuredOnHomepage", title: "Feature on homepage", type: "boolean", group: "overview", initialValue: false }),
    defineField({ name: "featuredOrder", title: "Homepage order", type: "number", group: "overview", hidden: ({ parent }) => !parent?.featuredOnHomepage, validation: (Rule) => Rule.integer().min(0) }),
    defineField({
      name: "mostPopular",
      title: "Show the “Most popular” badge",
      type: "boolean",
      group: "overview",
      initialValue: false,
      description:
        "Independent of the homepage shortlist above. The clinic names which treatments carry this badge, and two of them can sit in the same category.",
    }),

    defineField({ name: "treatmentTime", title: "Treatment time", type: "string", group: "clinical" }),
    defineField({ name: "treatmentTimeShort", title: "Treatment time (card)", type: "string", group: "clinical" }),
    defineField({ name: "anaesthesia", title: "Anaesthesia", type: "string", group: "clinical" }),
    defineField({ name: "downtime", title: "Downtime", type: "string", group: "clinical" }),
    defineField({ name: "initialResult", title: "Initial result", type: "string", group: "clinical" }),
    defineField({ name: "fullResult", title: "Full result", type: "string", group: "clinical" }),
    defineField({ name: "performedBy", title: "Performed by", type: "string", group: "clinical" }),

    /* ── HELP TEXT, BILINGUAL ──────────────────────────────────────────
     * These three had no description at all, and the distinction between
     * them is the one thing everybody gets wrong on first contact: filling
     * in "From price" looks like you have entered the price, but /pricing
     * reads `priceGroups` and ignores this field entirely, so the treatment
     * silently stays off the price list. That cost one round of "why isn't
     * it showing?" before it was written down here.
     *
     * Indonesian is included because Studio's labels are English while the
     * people editing are the clinic's own staff. One string per field, EN
     * first then ID after " · ID: " — Sanity renders `description` as a
     * single paragraph and collapses newlines, so a separator is the only
     * way to split the two. */
    defineField({
      name: "startingPrice",
      title: "From price (IDR)",
      type: "number",
      group: "pricing",
      description:
        "Shows as the “From IDR …” line on the hero and on every card. This field on its own does NOT list the treatment on the /pricing page — add a price table below for that. · ID: Tampil sebagai baris “From IDR …” di hero dan di semua kartu. Field ini saja TIDAK membuat treatment muncul di halaman /pricing — tambahkan price table di bawah untuk itu.",
      validation: (Rule) => Rule.integer().positive(),
    }),
    defineField({
      name: "priceUnit",
      title: "Price unit",
      type: "string",
      group: "pricing",
      description:
        "Printed straight after the From price, e.g. per ml, per unit. Leave empty for a flat price. · ID: Dicetak tepat setelah From price, misalnya per ml, per unit. Kosongkan kalau harganya flat.",
    }),
    defineField({
      name: "promoBadge",
      title: "Promo badge",
      type: "string",
      group: "pricing",
      description:
        "Optional. A short line in a dark badge above the price table on this treatment’s own page, e.g. “Enjoy 10% off this month”. Shows only when the treatment has a price table, and not on /pricing. When the promo ends, empty this together with the “Price after discount” figures. · ID: Opsional. Kalimat pendek di badge gelap di atas tabel harga di halaman treatment ini, misalnya “Enjoy 10% off this month”. Hanya tampil kalau treatment punya price table, dan tidak tampil di /pricing. Kalau promo selesai, kosongkan field ini bersama angka “Price after discount”.",
      validation: (Rule) => Rule.max(60).warning("Keep it short: it is a one-line badge."),
    }),
    defineField({
      name: "priceGroups",
      title: "Price tables",
      type: "array",
      group: "pricing",
      description:
        "What appears on the /pricing page and in the Prices section of this treatment’s own page. One row is enough. Leave this empty and the treatment is not listed on /pricing at all. · ID: Yang tampil di halaman /pricing dan di bagian Prices halaman treatment ini. Satu baris sudah cukup. Kalau dikosongkan, treatment ini tidak muncul sama sekali di /pricing.",
      of: [defineArrayMember({ type: "priceGroup" })],
    }),

    defineField({ name: "popularAreasTitle", title: "Popular areas heading", type: "string", group: "content" }),
    headingLevelField({
      name: "popularAreasHeadingLevel",
      title: "Popular areas — heading level",
      group: "content",
      initialValue: "h3",
      applies: "The level of the Popular areas heading. It sits inside the description section, so H3 is usually right.",
      appliesId: "Level untuk heading Popular areas. Posisinya di dalam section deskripsi, jadi biasanya H3 yang tepat.",
    }),
    defineField({ name: "popularAreas", title: "Popular areas", type: "array", group: "content", of: [defineArrayMember({ type: "string" })] }),
    defineField({
      name: "journey",
      title: "Treatment journey",
      type: "array",
      group: "content",
      of: [defineArrayMember({ type: "journeyStep" })],
      description:
        "The step-by-step timeline, in order, from arrival to the treatment itself. Leave empty and the section does not render — which is correct for the spa-style services that have no consultation/numbing/treatment structure.",
    }),
    defineField({ name: "sections", title: "Long-form sections", type: "array", group: "content", of: [defineArrayMember({ type: "treatmentSection" })] }),
    defineField({ name: "faqs", title: "FAQs", type: "array", group: "content", of: [defineArrayMember({ type: "faqItem" })] }),
    /* ── THE ONE PLACE OUTSIDE THE LONG-FORM RUN ───────────────────────
     * The clinic asked to move "Tested and Loved by Our Head Doctor" down
     * beside the before/after gallery, and there was no way to do it: the
     * long-form sections all render in one place, above Pricing and the
     * Journey, so dragging that block to the very end of the list still
     * left it two sections short. The band's own copy is built in the
     * component from the treatment's name, and its heading lives in Site
     * settings, shared by all 32 pages — neither is a place for one
     * treatment's sentence.
     *
     * A `treatmentContentBlock` rather than a plain string, so it is the
     * same editor as every other block on the page — a subheading, rich
     * text that can carry a link, an optional image — and a block can be
     * cut from a section and pasted here unchanged.
     *
     * Empty on every other treatment, and empty renders nothing, so no
     * page that does not use it changes at all.
     */
    defineField({
      name: "resultsNote",
      title: "Note in the before & after band",
      type: "treatmentContentBlock",
      group: "content",
      description:
        "Optional. Appears under the heading of the before & after section, above the photographs. Use it for something that belongs next to the results rather than in the article above — a line about who performs the treatment, or what the photographs do and do not show. · ID: Opsional. Tampil di bawah judul bagian before & after, di atas foto-fotonya. Dipakai untuk hal yang lebih cocok berdampingan dengan hasil daripada di artikel atas — misalnya siapa yang mengerjakan treatment-nya, atau apa yang foto itu tunjukkan dan tidak tunjukkan.",
    }),
    defineField({ name: "seo", title: "Search and social", type: "seo", group: "seo" }),
  ],
  preview: {
    select: { title: "name", subtitle: "category", media: "image" },
  },
  orderings: [
    { title: "Name", name: "nameAsc", by: [{ field: "name", direction: "asc" }] },
    { title: "Homepage order", name: "featuredOrderAsc", by: [{ field: "featuredOrder", direction: "asc" }] },
  ],
});
