import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Container from "@/components/ui/Container";
import PageHero from "@/components/shared/PageHero";
import ArticleBody from "@/components/shared/ArticleBody";
import BookingSection from "@/components/home/BookingSection";
import BlogTeaser from "@/components/home/BlogTeaser";
import { getArticles, getArticleBySlug, getBlogPosts } from "@/lib/site-content";
import SanityPortableText from "@/components/sanity/SanityPortableText";
import PageBuilder from "@/components/sanity/PageBuilder";
import {
  getSanityPage,
  getSanityPost,
  getSanityPostSlugs,
  getSanityTopLevelPageSlugs,
} from "@/sanity/lib/content";
import { sanityImageUrl } from "@/sanity/lib/image";
import BreadcrumbJsonLd, { PageBreadcrumbJsonLd } from "@/components/shared/BreadcrumbJsonLd";
import FaqJsonLd from "@/components/shared/FaqJsonLd";
import { BLOG_CRUMB, HOME_CRUMB, toHeroCrumbs } from "@/lib/breadcrumbs";
import { faqsFromPortableText } from "@/lib/faq-schema";
import { brandedTitle, ogImagesOrDefault, withOpenGraphTypeAndUrl } from "@/lib/metadata-defaults";
import JsonLd from "@/components/shared/JsonLd";
import { blogPostingJsonLd } from "@/lib/structured-data";

/**
 * The clinic's long-form articles, at the same top-level URLs the live site
 * uses (/how-long-does-botox-last, /skin-clinic-bali, …). Keeping the real
 * paths is the point: these are the pages that rank, and moving them under a
 * tidier /blog/ prefix would drop every one of them.
 *
 * A root-level `[slug]` catches anything unmatched, and Next resolves static
 * segments first when it SERVES a request, so /pricing, /our-blog and the rest
 * render from their own folders. Any slug that isn't a real article or Sanity
 * page falls through to notFound().
 */

/**
 * Top-level pages with a folder of their own in src/app. `[slug]` must never
 * list these in generateStaticParams. Add a slug here whenever a folder is
 * added next to `[slug]`.
 *
 * ── WHAT LISTING ONE BREAKS ───────────────────────────────────────────
 * Serving a request, Next picks the folder. Building, it records the
 * prerendered page under whichever route listed it last, and that was
 * `[slug]`: the prerender manifest said /our-blog came from "/[slug]".
 * Vercel builds its server function from that manifest, so it left
 * app/our-blog/page.js out. The deploy's prerendered copy served fine, but
 * every refresh after it, timed or from the Sanity webhook, failed with
 * "Cannot find module '/var/task/.next/server/app/our-blog/page.js'", and
 * Vercel kept serving the copy from the build. A published post never
 * reached /our-blog, and no edit to /pricing, /our-doctor or any other page
 * below reached the live site until the next deploy. The homepage was never
 * affected because `/` is not a slug.
 */
const OWN_ROUTE_SLUGS = new Set([
  "before-after",
  "book-now",
  "eye-rejuvenaton-treatment",
  "gift-card",
  "our-blog",
  "our-doctor",
  "pricing",
  "privacy-policy",
  "special-offers",
  "terms-conditions",
  "ubud-bali",
  "studio",
  "admin",
  "api",
]);

export async function generateStaticParams() {
  // Through the database layer, so an article written in the dashboard
  // gets a prerendered page at the next build; between builds an unlisted
  // slug still renders on demand and is cached from then on.
  const [articles, sanityPostSlugs, sanityPageSlugs] = await Promise.all([
    getArticles(),
    getSanityPostSlugs(),
    getSanityTopLevelPageSlugs(),
  ]);
  return Array.from(
    new Set([...articles.map((article) => article.slug), ...sanityPostSlugs, ...sanityPageSlugs]),
  )
    .filter((slug) => !OWN_ROUTE_SLUGS.has(slug))
    .map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const sanityPage = await getSanityPage(`/${slug}`);
  if (sanityPage) {
    const title = sanityPage.seo?.title || sanityPage.title;
    const image = sanityImageUrl(sanityPage.seo?.image);
    return withOpenGraphTypeAndUrl({
      title: brandedTitle(title),
      description: sanityPage.seo?.description,
      alternates: { canonical: sanityPage.path },
      robots: sanityPage.seo?.noIndex ? { index: false, follow: false } : { index: true, follow: true },
      openGraph: {
        title,
        description: sanityPage.seo?.description,
        images: ogImagesOrDefault(
          image ? [{ url: image, alt: sanityPage.seo?.image?.alt || sanityPage.title }] : undefined,
        ),
      },
    });
  }
  const sanityPost = await getSanityPost(slug);
  if (sanityPost) {
    const title = sanityPost.seo?.title || sanityPost.title;
    const description = sanityPost.seo?.description || sanityPost.excerpt;
    const image = sanityImageUrl(sanityPost.seo?.image || sanityPost.coverImage);
    return withOpenGraphTypeAndUrl({
      title: brandedTitle(title),
      description,
      alternates: { canonical: `/${sanityPost.slug}` },
      robots: sanityPost.seo?.noIndex ? { index: false, follow: false } : { index: true, follow: true },
      openGraph: {
        title,
        description,
        type: "article",
        images: ogImagesOrDefault(
          image ? [{ url: image, alt: sanityPost.coverImage?.alt || sanityPost.title }] : undefined,
        ),
      },
    });
  }
  const article = await getArticleBySlug(slug);
  if (!article) return {};

  return withOpenGraphTypeAndUrl({
    title: brandedTitle(article.title),
    description: article.description,
    alternates: { canonical: `/${article.slug}` },
    openGraph: {
      title: article.title,
      description: article.description,
      type: "article",
      images: ogImagesOrDefault(undefined),
    },
  });
}

export default async function ArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const sanityPage = await getSanityPage(`/${slug}`);
  if (sanityPage) {
    return (
      <>
        <PageBreadcrumbJsonLd page={sanityPage} />
        <PageBuilder sections={sanityPage.sections} />
      </>
    );
  }

  const sanityPost = await getSanityPost(slug);
  if (sanityPost) {
    const image = sanityImageUrl(sanityPost.coverImage) || "/images/clinic/clinic-04.jpg";
    const trail = [HOME_CRUMB, BLOG_CRUMB, { name: sanityPost.title, path: `/${sanityPost.slug}` }];
    return (
      <>
        <BreadcrumbJsonLd trail={trail} />
        <JsonLd
          data={blogPostingJsonLd({
            path: `/${sanityPost.slug}`,
            headline: sanityPost.title,
            description: sanityPost.seo?.description || sanityPost.excerpt,
            image: sanityImageUrl(sanityPost.seo?.image || sanityPost.coverImage),
            datePublished: sanityPost.publishedAt,
            dateModified: sanityPost._updatedAt,
            section: sanityPost.categories?.[0]?.title,
          })}
        />
        <FaqJsonLd faqs={faqsFromPortableText(sanityPost.body)} />
        <PageHero
          eyebrow={sanityPost.categories?.[0]?.title || "Our Blog"}
          title={sanityPost.title}
          description={sanityPost.excerpt}
          crumbs={toHeroCrumbs(trail)}
          image={image}
          imageAlt={sanityPost.coverImage?.alt || "Healthy Look Aesthetic clinic, Ubud"}
        />
        <section className="bg-paper py-section">
          <Container>
            <article className="max-w-3xl">
              <SanityPortableText value={sanityPost.body} />
            </article>
          </Container>
        </section>
        <BlogTeaser />
        <BookingSection />
      </>
    );
  }
  const article = await getArticleBySlug(slug);
  if (!article) notFound();

  // The blog index is the canonical name for this post, and it's often
  // friendlier than the page's own <h1> ("Collagen Stimulator in Ubud" vs
  // "Liquid Lifting in Bali"), so the breadcrumb uses it where it exists.
  const blogPosts = await getBlogPosts();
  const listing = blogPosts.find((post) => post.articleSlug === slug);
  const trail = [
    HOME_CRUMB,
    BLOG_CRUMB,
    { name: listing?.title ?? article.title, path: `/${article.slug}` },
  ];

  return (
    <>
      <BreadcrumbJsonLd trail={trail} />
      {/* Migrated articles carry no publish date, so none is claimed. */}
      <JsonLd
        data={blogPostingJsonLd({
          path: `/${article.slug}`,
          headline: article.title,
          description: article.description,
          image: article.image,
        })}
      />
      <PageHero
        eyebrow="Our Blog"
        title={article.title}
        description={article.description}
        crumbs={toHeroCrumbs(trail)}
        image="/images/clinic/clinic-04.jpg"
        imageAlt="Healthy Look Aesthetic clinic, Ubud"
      />

      <section className="bg-paper py-section">
        <Container>
          <div className="max-w-3xl">
            <ArticleBody blocks={article.blocks} />
          </div>
        </Container>
      </section>

      <BlogTeaser />
      <BookingSection />
    </>
  );
}
