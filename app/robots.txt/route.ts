import { NextRequest, NextResponse } from 'next/server';
import { getSiteConfig, resolveSiteOrigin } from '@/lib/seo-store';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const config = await getSiteConfig();
  const origin = resolveSiteOrigin(config, req.nextUrl.origin);

  const body = [
    'User-agent: *',
    'Allow: /',
    'Disallow: /admin',
    'Disallow: /api/',
    '',
    `Sitemap: ${origin}/sitemap.xml`,
    '',
  ].join('\n');

  return new NextResponse(body, {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'no-store, max-age=0',
    },
  });
}
