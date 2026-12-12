import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { draftMode } from "next/headers";
import config from "@payload-config";
import { getPayload } from "payload";
import JsonLd from "@/components/JsonLd";
import { restaurantSchema } from "@/lib/structuredData";
import { PageView, type PageDoc } from "@/components/pages/PageView";
import { LivePage } from "@/components/pages/LivePage";

// Catches any single-segment path not already claimed by a literal route
// folder (/menu, /admin, /news, etc. — those always win, see the comment
// on RESERVED_SLUGS in collections/Pages.ts). This is what makes
// admin-created Pages docs reachable without touching the router.
async function getPage(slug: string): Promise<PageDoc | null> {
  const payload = await getPayload({ config });
  const { isEnabled: isDraftMode } = await draftMode();
  const result = await payload.find({
    collection: "pages",
    // Local API bypasses access control by default, so `draft` alone won't
    // hide never-published drafts — filter explicitly.
    where: isDraftMode
      ? { slug: { equals: slug } }
      : { and: [{ slug: { equals: slug } }, { _status: { equals: "published" } }] },
    limit: 1,
    depth: 1,
    draft: isDraftMode,
  });
  return (result.docs[0] as unknown as PageDoc) ?? null;
}

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const page = await getPage(slug);
  if (!page) return {};

  // Pages whose CMS "meta description" SEO field is empty fall back to a
  // generic "<title> — <site>" string. These hand-written fallbacks (taken
  // from each page's own content) are used only while that field is empty,
  // so a description entered in the CMS still wins.
  const fallbackDescriptions: Record<string, string> = {
    "who-we-are":
      "East Meets West serves some of the best dumpling and sauce combinations in North Idaho, with fast-food service and pricing, usually in five minutes or less.",
    authentic:
      "Our bao buns are made with authentic fermented Chinese old dough, a slightly sweet, tangy dough that blends perfectly with the pork or beef fillings.",
  };
  const description =
    page.seo?.metaDescription ??
    fallbackDescriptions[page.slug ?? slug] ??
    `${page.title} — East Meets West Dumplings Bar.`;
  // Optional — every hardcoded page (Story, Sauce, FAQ, etc.) has a real
  // photo baked into its own openGraph.images; a self-service Page
  // previously had no equivalent at all, so sharing its link showed no
  // preview photo. `images`/`twitter.images` are simply omitted when this
  // isn't set, same as before this field existed.
  const ogImage = page.seo?.ogImage && typeof page.seo.ogImage === "object" ? page.seo.ogImage : null;

  return {
    title: `${page.title} — East Meets West Dumplings Bar`,
    description,
    robots: { index: true, follow: true },
    alternates: { canonical: `https://eastmeetswestfoods.co/${page.slug}` },
    openGraph: {
      type: "website",
      siteName: "East Meets West Dumplings Bar",
      locale: "en_US",
      title: page.title,
      description,
      url: `https://eastmeetswestfoods.co/${page.slug}`,
      ...(ogImage?.url ? { images: [{ url: ogImage.url, alt: ogImage.alt ?? page.title }] } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: page.title,
      description,
      ...(ogImage?.url ? { images: [ogImage.url] } : {}),
    },
  };
}

export default async function DynamicPage({ params }: Params) {
  const { slug } = await params;
  const page = await getPage(slug);
  if (!page) notFound();
  const { isEnabled: isDraftMode } = await draftMode();

  return (
    <main>
      <JsonLd data={restaurantSchema} />
      <section className="section">
        <div className="container">{isDraftMode ? <LivePage initialData={page} /> : <PageView page={page} />}</div>
      </section>
    </main>
  );
}
