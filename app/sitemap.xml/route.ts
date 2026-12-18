import { NextRequest, NextResponse } from 'next/server';
import { getIndexableLivePages, getSiteConfig, resolveSiteOrigin } from '@/lib/seo-store';

export const dynamic = 'force-dynamic';

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export async function GET(req: NextRequest) {
  const [config, pages] = await Promise.all([getSiteConfig(), getIndexableLivePages()]);
  const origin = resolveSiteOrigin(config, req.nextUrl.origin);
  const nowIso = new Date().toISOString();

  const staticEntries = [
    {
      loc: `${origin}/`,
      lastmod: nowIso,
      changefreq: 'daily',
      priority: '1.0',
    },
    {
      loc: `${origin}/guides`,
      lastmod: nowIso,
      changefreq: 'daily',
      priority: '0.9',
    },
  ];

  const pageEntries = pages.map((page) => ({
    loc: `${origin}/${page.slug}`,
    lastmod: page.updatedAt || page.createdAt || nowIso,
    changefreq: 'weekly',
    priority: page.intent === 'navigational' ? '0.9' : '0.8',
  }));

  const urlsXml = [...staticEntries, ...pageEntries]
    .map(
      (entry) => `  <url>
    <loc>${escapeXml(entry.loc)}</loc>
    <lastmod>${escapeXml(entry.lastmod)}</lastmod>
    <changefreq>${entry.changefreq}</changefreq>
    <priority>${entry.priority}</priority>
  </url>`
    )
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urlsXml}
</urlset>`;

  return new NextResponse(xml, {
    status: 200,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'no-store, max-age=0',
    },
  });
}
