import type { Metadata } from 'next';
import { headers } from 'next/headers';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, MapPin, ShieldCheck } from 'lucide-react';
import EnquiryForm from '@/components/EnquiryForm';
import MotionSection from '@/components/MotionSection';
import SiteFooter from '@/components/SiteFooter';
import SiteHeader from '@/components/SiteHeader';
import { getIndexableLivePages, getSiteConfig, resolveSiteOrigin } from '@/lib/seo-store';

export const dynamic = 'force-dynamic';

async function getOriginFromHeaders(): Promise<string> {
  const [config, h] = await Promise.all([getSiteConfig(), headers()]);
  const host = h.get('x-forwarded-host') || h.get('host');
  const proto = h.get('x-forwarded-proto') || 'https';
  const reqOrigin = host ? `${proto}://${host}` : undefined;
  return resolveSiteOrigin(config, reqOrigin);
}

export async function generateMetadata(): Promise<Metadata> {
  const origin = await getOriginFromHeaders();
  const title = 'Verified Local Property Guides & RERA Rates | BrickLedger';
  const description =
    'Compare verified 1, 2 & 3 BHK flat prices, MahaRERA records, carpet areas, and connectivity across Dombivli, Thane, Kharghar, Mumbai, and Pune.';

  return {
    title,
    description,
    alternates: {
      canonical: `${origin}/`,
    },
    openGraph: {
      title,
      description,
      url: `${origin}/`,
      type: 'website',
      siteName: 'BrickLedger',
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
    },
  };
}

export default async function HomePage() {
  const [config, indexablePages, origin] = await Promise.all([
    getSiteConfig(),
    getIndexableLivePages(),
    getOriginFromHeaders(),
  ]);

  const localityGuides = indexablePages.filter((p) => p.intent === 'locality').slice(0, 6);
  const advisoryAndLegal = indexablePages
    .filter((p) => p.intent === 'navigational' || p.intent === 'informational')
    .slice(0, 4);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        name: 'BrickLedger',
        url: origin,
        email: config.contactEmail,
        telephone: config.contactPhone,
      },
      {
        '@type': 'WebSite',
        name: 'BrickLedger',
        url: origin,
        potentialAction: {
          '@type': 'SearchAction',
          target: `${origin}/guides?q={search_term_string}`,
          'query-input': 'required name=search_term_string',
        },
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <SiteHeader ctaHref="#book-visit" />

      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14 space-y-16">
        {/* Hero Split */}
        <MotionSection>
          <section aria-labelledby="hero-title" className="space-y-8">
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-stretch">
              <div className="lg:col-span-6 flex flex-col justify-between space-y-6 py-2">
                <div className="space-y-4">
                  <p className="text-xs font-semibold tracking-wide text-teal-700">
                    BrickLedger Property Research · MMR &amp; Pune
                  </p>
                  <h1
                    id="hero-title"
                    className="text-3xl sm:text-4xl lg:text-[2.85rem] font-bold tracking-tight text-slate-900 leading-[1.12]"
                  >
                    Verified Local Property Guides Built on Carpet Area &amp; RERA Facts
                  </h1>
                  <p className="text-base leading-relaxed text-slate-600 max-w-xl">
                    Every BrickLedger guide isolates one local buying question—real micro-market
                    rates per sq.ft., MahaRERA QPR completion status, station &amp; metro access,
                    and zero-brokerage site visits.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-4 pt-2">
                  <a
                    href="#book-visit"
                    className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-5 py-3 text-sm font-semibold text-white hover:bg-teal-800 transition-colors whitespace-nowrap shrink-0"
                  >
                    <span>Book Free Site Visit</span>
                    <ArrowRight className="h-4 w-4" />
                  </a>
                  <Link
                    href="/guides"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
                  >
                    <span>Browse All Guides</span>
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="relative h-64 sm:h-80 lg:h-full min-h-[300px] w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
                  <Image
                    src="/images/brickledger-residential-skyline-hero.webp"
                    alt="BrickLedger verified residential apartment towers across Mumbai Metropolitan Region"
                    fill
                    priority
                    sizes="(max-width: 1024px) 100vw, 50vw"
                    className="object-cover"
                    referrerPolicy="no-referrer"
                  />
                </div>
              </div>
            </div>

            {/* 4-Column Proof Strip */}
            <div className="grid grid-cols-2 gap-4 rounded-xl border border-slate-200 bg-white p-5 lg:grid-cols-4">
              <div className="space-y-1">
                <p className="text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
                  {indexablePages.length}
                </p>
                <p className="text-xs text-slate-500">Live Local &amp; Legal Guides</p>
              </div>
              <div className="space-y-1">
                <p className="text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
                  100%
                </p>
                <p className="text-xs text-slate-500">MahaRERA P-Number Checked</p>
              </div>
              <div className="space-y-1">
                <p className="text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
                  5 Regions
                </p>
                <p className="text-xs text-slate-500">Dombivli, Thane, Navi Mumbai, Mumbai, Pune</p>
              </div>
              <div className="space-y-1">
                <p className="text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
                  Rs 0
                </p>
                <p className="text-xs text-slate-500">Buyer Advisory &amp; Tour Fee</p>
              </div>
            </div>
          </section>
        </MotionSection>

        {/* Section 01: Featured Locality Price Guides */}
        <section aria-labelledby="localities-heading" className="space-y-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-slate-200 pb-4">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-teal-700">01. Local Buying Intent</p>
              <h2 id="localities-heading" className="text-2xl font-bold tracking-tight text-slate-900">
                City &amp; Micro-Market Price Guides
              </h2>
            </div>
            <Link
              href="/guides"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal-700 hover:text-teal-800 whitespace-nowrap shrink-0"
            >
              <span>View full directory</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {localityGuides.map((guide, index) => (
              <article
                key={guide.id}
                className={`group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white transition-colors hover:border-slate-300 ${
                  index === 0 ? 'md:col-span-2 lg:col-span-2' : ''
                }`}
              >
                <Link
                  href={`/${guide.slug}`}
                  className={`relative w-full bg-slate-100 overflow-hidden ${
                    index === 0 ? 'aspect-[16/8]' : 'aspect-[4/3]'
                  }`}
                >
                  <Image
                    src={guide.heroImage}
                    alt={guide.heroImageAlt}
                    fill
                    sizes={index === 0 ? '(max-width: 1024px) 100vw, 66vw' : '(max-width: 1024px) 50vw, 33vw'}
                    className="object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                    referrerPolicy="no-referrer"
                  />
                </Link>
                <div className="flex flex-1 flex-col justify-between p-5 space-y-4">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                      <MapPin className="h-3.5 w-3.5 text-teal-700 shrink-0" />
                      <span>{guide.city}</span>
                      <span aria-hidden="true">·</span>
                      <span>{guide.topProjects.length} Verified Projects</span>
                    </div>
                    <h3 className="text-xl font-bold tracking-tight text-slate-900 group-hover:text-teal-700 transition-colors">
                      <Link href={`/${guide.slug}`}>{guide.h1}</Link>
                    </h3>
                    <p className="text-sm leading-relaxed text-slate-600 line-clamp-3">
                      {guide.directAnswer}
                    </p>
                  </div>
                  <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                    <span className="text-xs font-mono text-slate-500">/{guide.slug}</span>
                    <Link
                      href={`/${guide.slug}`}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-800 whitespace-nowrap shrink-0"
                    >
                      <span>Price &amp; RERA Guide</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Section 02: Navigational Desks & Legal Guides */}
        <section aria-labelledby="desks-heading" className="space-y-6">
          <div className="space-y-1 border-b border-slate-200 pb-4">
            <p className="text-xs font-semibold text-teal-700">
              02. Navigational Brand Desks &amp; Buyer Intelligence
            </p>
            <h2 id="desks-heading" className="text-2xl font-bold tracking-tight text-slate-900">
              BrickLedger Advisory Desks &amp; Legal Checklists
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {advisoryAndLegal.map((item, idx) => (
              <article
                key={item.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 space-y-4 hover:border-slate-300 transition-colors"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span className="font-mono tabular-nums">0{idx + 1}. {item.intent}</span>
                    <span className="inline-flex items-center gap-1 font-medium text-teal-700">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      <span>Verified Desk</span>
                    </span>
                  </div>
                  <h3 className="text-lg font-bold tracking-tight text-slate-900">
                    <Link href={`/${item.slug}`} className="hover:text-teal-700 transition-colors">
                      {item.h1}
                    </Link>
                  </h3>
                  <p className="text-sm leading-relaxed text-slate-600">{item.directAnswer}</p>
                </div>

                <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                  <span className="text-xs text-slate-500">{item.primaryKeyword}</span>
                  <Link
                    href={`/${item.slug}`}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-800 whitespace-nowrap shrink-0"
                  >
                    <span>Open Desk</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Section 03: Book Site Visit CTA */}
        <EnquiryForm defaultLocality="Dombivli East" sourceSlug="/" />
      </main>

      <SiteFooter contactPhone={config.contactPhone} contactEmail={config.contactEmail} />
    </>
  );
}
