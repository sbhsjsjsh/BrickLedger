import type { Metadata } from 'next';
import { headers } from 'next/headers';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight, CheckCircle2, MapPin, ShieldCheck } from 'lucide-react';
import EnquiryForm from '@/components/EnquiryForm';
import FaqAccordion from '@/components/FaqAccordion';
import SiteFooter from '@/components/SiteFooter';
import SiteHeader from '@/components/SiteHeader';
import { getPageBySlug, getSiteConfig, resolveSiteOrigin } from '@/lib/seo-store';

export const dynamic = 'force-dynamic';

async function getOriginFromHeaders(): Promise<string> {
  const [config, h] = await Promise.all([getSiteConfig(), headers()]);
  const host = h.get('x-forwarded-host') || h.get('host');
  const proto = h.get('x-forwarded-proto') || 'https';
  const reqOrigin = host ? `${proto}://${host}` : undefined;
  return resolveSiteOrigin(config, reqOrigin);
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const [page, origin] = await Promise.all([getPageBySlug(slug), getOriginFromHeaders()]);

  if (!page || page.status !== 'live') {
    return {
      title: 'Guide Not Found | BrickLedger',
      robots: { index: false, follow: false },
    };
  }

  const canonicalUrl = `${origin}/${page.slug}`;
  const isIndexable = page.indexing === 'index';

  return {
    title: page.metaTitle,
    description: page.metaDescription,
    keywords: [page.primaryKeyword, ...page.relatedKeywords],
    alternates: {
      canonical: canonicalUrl,
    },
    robots: {
      index: isIndexable,
      follow: isIndexable,
    },
    openGraph: {
      title: page.metaTitle,
      description: page.metaDescription,
      url: canonicalUrl,
      type: 'article',
      siteName: 'BrickLedger',
    },
    twitter: {
      card: 'summary_large_image',
      title: page.metaTitle,
      description: page.metaDescription,
    },
  };
}

export default async function DynamicSeoGuidePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [page, config, origin] = await Promise.all([
    getPageBySlug(slug),
    getSiteConfig(),
    getOriginFromHeaders(),
  ]);

  if (!page || page.status !== 'live') {
    notFound();
  }

  const canonicalUrl = `${origin}/${page.slug}`;
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Article',
        headline: page.h1,
        description: page.metaDescription,
        mainEntityOfPage: canonicalUrl,
        dateModified: page.updatedAt,
        datePublished: page.createdAt,
        author: {
          '@type': 'Organization',
          name: config.brandName,
        },
        publisher: {
          '@type': 'Organization',
          name: config.brandName,
          url: origin,
        },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${origin}/` },
          { '@type': 'ListItem', position: 2, name: 'Guides', item: `${origin}/guides` },
          { '@type': 'ListItem', position: 3, name: page.h1, item: canonicalUrl },
        ],
      },
      ...(page.faqs.length > 0
        ? [
            {
              '@type': 'FAQPage',
              mainEntity: page.faqs.map((faq) => ({
                '@type': 'Question',
                name: faq.question,
                acceptedAnswer: {
                  '@type': 'Answer',
                  text: faq.answer,
                },
              })),
            },
          ]
        : []),
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <SiteHeader ctaHref="#book-visit" />

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12 space-y-12">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
          <Link href="/" className="hover:text-slate-900">
            Home
          </Link>
          <span aria-hidden="true">/</span>
          <Link href="/guides" className="hover:text-slate-900">
            Guides
          </Link>
          <span aria-hidden="true">/</span>
          <span className="text-slate-900 font-medium">{page.h1}</span>
        </nav>

        {/* Hero & Direct Answer (First 2-3 lines direct answer) */}
        <article className="space-y-12">
          <header className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-stretch border-b border-slate-200 pb-10">
            <div className="lg:col-span-7 flex flex-col justify-between space-y-5">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500">
                  <span>{page.city}</span>
                  <span aria-hidden="true">·</span>
                  <span className="capitalize">{page.intent} Guide</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">
                    Updated{' '}
                    {new Date(page.updatedAt).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </span>
                </div>

                <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 leading-[1.15]">
                  {page.h1}
                </h1>

                <p className="text-base leading-relaxed text-slate-700 font-medium">
                  {page.directAnswer}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <a
                  href="#book-visit"
                  className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Book Free Site Visit</span>
                  <ArrowRight className="h-4 w-4" />
                </a>
                <a
                  href="#price-range"
                  className="text-sm font-semibold text-slate-700 hover:text-teal-700 underline underline-offset-4 whitespace-nowrap shrink-0"
                >
                  Jump to Price Range
                </a>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="relative h-60 sm:h-72 lg:h-full min-h-[240px] w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
                <Image
                  src={page.heroImage}
                  alt={page.heroImageAlt}
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 40vw"
                  className="object-cover"
                  referrerPolicy="no-referrer"
                />
              </div>
            </div>
          </header>

          {/* H2: Price Range */}
          <section id="price-range" className="space-y-4">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">Price Range</h2>
            <p className="text-sm sm:text-base leading-relaxed text-slate-600">{page.priceIntro}</p>

            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <tr>
                    <th className="px-4 py-3">Micro-Market / Segment</th>
                    <th className="px-4 py-3">Rate / Sq.Ft.</th>
                    <th className="px-4 py-3">Typical Budget</th>
                    <th className="px-4 py-3">Carpet / Area</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {page.priceBands.map((band) => (
                    <tr key={band.microMarket} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-medium text-slate-900">{band.microMarket}</td>
                      <td className="px-4 py-3 font-mono text-xs tabular-nums">{band.ratePerSqFt}</td>
                      <td className="px-4 py-3 font-semibold text-teal-800 tabular-nums">
                        {band.typicalBudget}
                      </td>
                      <td className="px-4 py-3 tabular-nums">{band.carpetRange}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* H2: Top Projects */}
          <section id="top-projects" className="space-y-4">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">Top Projects</h2>
            <p className="text-sm sm:text-base leading-relaxed text-slate-600">
              {page.projectsIntro}
            </p>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {page.topProjects.map((proj) => (
                <div
                  key={`${proj.name}-${proj.reraId}`}
                  className="rounded-xl border border-slate-200 bg-white p-5 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-lg font-bold text-slate-900">{proj.name}</h3>
                      <p className="text-xs text-slate-500">
                        {proj.developer} · {proj.microLocation}
                      </p>
                    </div>
                    <span className="text-xs font-mono text-teal-700 shrink-0">{proj.reraId}</span>
                  </div>

                  <dl className="grid grid-cols-2 gap-3 border-t border-slate-100 pt-3 text-xs">
                    <div>
                      <dt className="text-slate-500">Configuration</dt>
                      <dd className="font-semibold text-slate-900">{proj.configuration}</dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">Price Band</dt>
                      <dd className="font-semibold text-teal-800 tabular-nums">{proj.priceRange}</dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">Carpet Area</dt>
                      <dd className="font-medium text-slate-800 tabular-nums">{proj.carpetArea}</dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">Possession</dt>
                      <dd className="font-medium text-slate-800">{proj.possessionStatus}</dd>
                    </div>
                  </dl>
                </div>
              ))}
            </div>
          </section>

          {/* H2: Location & Connectivity */}
          <section id="location-connectivity" className="space-y-4">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">
              Location &amp; Connectivity
            </h2>
            <p className="text-sm sm:text-base leading-relaxed text-slate-600">
              {page.connectivityIntro}
            </p>
            <ul className="space-y-2.5 rounded-xl border border-slate-200 bg-white p-5">
              {page.connectivityPoints.map((pt) => (
                <li key={pt} className="flex items-start gap-2.5 text-sm text-slate-700">
                  <MapPin className="h-4 w-4 text-teal-700 mt-0.5 shrink-0" />
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
          </section>

          {/* H2: Amenities */}
          <section id="amenities" className="space-y-4">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">Amenities</h2>
            <p className="text-sm sm:text-base leading-relaxed text-slate-600">
              {page.amenitiesIntro}
            </p>
            <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {page.amenitiesList.map((amenity) => (
                <li
                  key={amenity}
                  className="flex items-start gap-2.5 rounded-lg border border-slate-200 bg-white p-4 text-sm text-slate-700"
                >
                  <CheckCircle2 className="h-4 w-4 text-teal-700 mt-0.5 shrink-0" />
                  <span>{amenity}</span>
                </li>
              ))}
            </ul>
          </section>

          {/* H2: RERA Details */}
          <section id="rera-details" className="space-y-4">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">RERA Details</h2>
            <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-teal-800">
                <ShieldCheck className="h-4 w-4 shrink-0" />
                <span>Pre-Booking Verification Checklist</span>
              </div>
              <p className="text-sm leading-relaxed text-slate-600">{page.reraSummary}</p>
              <ul className="space-y-2 border-t border-slate-100 pt-4 text-sm text-slate-700">
                {page.reraChecklist.map((item, idx) => (
                  <li key={item} className="tabular-nums">
                    0{idx + 1}. {item}
                  </li>
                ))}
              </ul>
            </div>
          </section>

          {/* H2: FAQs */}
          {page.faqs.length > 0 && (
            <section id="faqs" className="space-y-4">
              <h2 className="text-2xl font-bold tracking-tight text-slate-900">FAQs</h2>
              <FaqAccordion faqs={page.faqs} />
            </section>
          )}

          {/* H2: Related Internal Links */}
          {page.internalLinks.length > 0 && (
            <section aria-labelledby="related-heading" className="space-y-4">
              <h2 id="related-heading" className="text-2xl font-bold tracking-tight text-slate-900">
                Related Local Guides &amp; Resources
              </h2>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                {page.internalLinks.map((link) => (
                  <Link
                    key={link.slug}
                    href={`/${link.slug}`}
                    className="group rounded-xl border border-slate-200 bg-white p-5 space-y-2 hover:border-teal-700/50 transition-colors"
                  >
                    <h3 className="text-sm font-bold text-slate-900 group-hover:text-teal-700 transition-colors">
                      {link.anchorText}
                    </h3>
                    <p className="text-xs leading-relaxed text-slate-600">{link.context}</p>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {/* Clear Enquiry CTA */}
          <EnquiryForm
            defaultLocality={page.city}
            sourceSlug={`/${page.slug}`}
            headline={page.ctaHeadline}
            copy={page.ctaCopy}
          />
        </article>
      </main>

      <SiteFooter contactPhone={config.contactPhone} contactEmail={config.contactEmail} />
    </>
  );
}
