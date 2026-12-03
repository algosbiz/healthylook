import { defineField, defineType } from "sanity";

export const priceRow = defineType({
  name: "priceRow",
  title: "Price",
  type: "object",
  fields: [
    defineField({
      name: "label",
      title: "Treatment or option",
      type: "string",
      description:
        "Word it exactly as the clinic quotes it — “Full Face”, “Neck”, “Sculptra 1 vial”. This is what the patient reads on the price list. · ID: Tulis persis seperti yang klinik sebutkan — “Full Face”, “Neck”, “Sculptra 1 vial”. Ini yang dibaca pasien di daftar harga.",
      validation: (Rule) => Rule.required().warning("A row with no label reads as a blank line on the price list."),
    }),
    defineField({
      name: "price",
      title: "Price in IDR",
      type: "number",
      // The separator warning is here rather than assumed obvious: this is a
      // number field, so "9.800.000" does not merely look wrong, it is
      // rejected or truncated, and the person typing it has no way to know
      // that from the label.
      description:
        "Digits only, no separators — type 9800000, not 9.800.000. The dots are added automatically when the page renders. Leave empty for by consultation. · ID: Angka saja, tanpa titik — ketik 9800000, bukan 9.800.000. Titiknya ditambahkan otomatis saat halaman tampil. Kosongkan kalau harganya by consultation.",
      validation: (Rule) => Rule.integer().positive(),
    }),
    defineField({
      name: "discountPrice",
      title: "Price after discount in IDR",
      type: "number",
      // Typed per row, not worked out from a percentage: the clinic quotes
      // the discounted figure itself ("5,900,000 → 5,310,000"), and the
      // price list has to say exactly what the clinic says.
      description:
        "Only during a promo. Fill it in and the page shows the normal price struck through with this price next to it. Digits only, like the normal price. Empty it again when the promo ends. · ID: Hanya saat promo. Kalau diisi, harga normal tampil dicoret dan harga ini tampil di sebelahnya. Angka saja, sama seperti harga normal. Kosongkan lagi kalau promonya selesai.",
      validation: (Rule) =>
        Rule.integer()
          .positive()
          .custom((value, context) => {
            if (typeof value !== "number") return true;
            const price = (context.parent as { price?: unknown } | undefined)?.price;
            if (typeof price !== "number") {
              return "Fill in the normal price too. A row without one reads “By Consultation” and the discount is not shown.";
            }
            if (value >= price) {
              return "The price after discount should be lower than the normal price.";
            }
            return true;
          })
          .warning(),
    }),
    defineField({
      name: "unit",
      title: "Unit",
      type: "string",
      description:
        "For example /unit or /ml. Leave empty for a one-off price. · ID: Misalnya /unit atau /ml. Kosongkan untuk harga sekali bayar.",
    }),
    defineField({
      name: "description",
      title: "What the package includes",
      type: "text",
      rows: 2,
      description:
        'The step-by-step rundown printed under a package on the live price list — "Deep Cleansing – Steam & Extraction – … – Moisturizer & Sunscreen". Leave empty for an ordinary row.',
    }),
  ],
  preview: {
    select: { title: "label", price: "price", discountPrice: "discountPrice", unit: "unit" },
    prepare: ({ title, price, discountPrice, unit }) => ({
      title,
      subtitle:
        typeof price !== "number"
          ? "By consultation"
          : typeof discountPrice === "number" && discountPrice < price
            ? `IDR ${price.toLocaleString("id-ID")} → ${discountPrice.toLocaleString("id-ID")}${unit || ""}`
            : `IDR ${price.toLocaleString("id-ID")}${unit || ""}`,
    }),
  },
});
