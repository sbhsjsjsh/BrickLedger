import type { Metadata } from 'next';
import { headers } from 'next/headers';
import EnquiryForm from '@/components/EnquiryForm';
import GuidesExplorer from '@/components/GuidesExplorer';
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
  const title = 'All Property Price & MahaRERA Guides | BrickLedger';
  const description =
    'Browse all live BrickLedger real estate guides by city and search intent—local flat prices, RERA checks, stamp duty rules, and advisory desks.';

  return {
    title,
    description,
    alternates: {
      canonical: `${origin}/guides`,
    },
    openGraph: {
      title,
      description,
      url: `${origin}/guides`,
      type: 'website',
      siteName: 'BrickLedger',
    },
  };
}

export default async function GuidesDirectoryPage() {
  const [config, pages] = await Promise.all([getSiteConfig(), getIndexableLivePages()]);

  return (
    <>
      <SiteHeader ctaHref="#book-visit" />
      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14 space-y-12">
        <header className="space-y-3 border-b border-slate-200 pb-6">
          <p className="text-xs font-semibold tracking-wide text-teal-700">
            BrickLedger Directory · Live Indexable Pages
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
            All Locality, Legal &amp; Advisory Guides
          </h1>
          <p className="text-base leading-relaxed text-slate-600 max-w-2xl">
            Filter verified property research by buying intent or city. Every guide below is
            published, indexable, and synchronized automatically with our XML sitemap.
          </p>
        </header>

        <GuidesExplorer pages={pages} />

        <EnquiryForm defaultLocality="Dombivli East" sourceSlug="/guides" />
      </main>
      <SiteFooter contactPhone={config.contactPhone} contactEmail={config.contactEmail} />
    </>
  );
}
