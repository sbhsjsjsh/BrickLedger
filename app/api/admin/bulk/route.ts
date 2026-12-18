import { revalidatePath } from 'next/cache';
import { NextRequest, NextResponse } from 'next/server';
import { requireAdminBearer } from '@/lib/admin-auth';
import { bulkGenerateSeoPages } from '@/lib/seo-store';
import { PageStatus, SearchIntent } from '@/lib/seo-types';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  if (!requireAdminBearer(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = (await req.json()) as {
      items?: Array<{ keyword: string; city?: string; intent?: SearchIntent; status?: PageStatus }>;
    };

    if (!Array.isArray(body.items) || body.items.length === 0) {
      return NextResponse.json({ error: 'Provide at least one keyword item.' }, { status: 400 });
    }

    const bounded = body.items.slice(0, 150);
    const result = await bulkGenerateSeoPages(bounded);

    revalidatePath('/');
    revalidatePath('/guides');
    revalidatePath('/sitemap.xml');
    for (const page of result.created) {
      revalidatePath(`/${page.slug}`);
    }

    return NextResponse.json({
      createdCount: result.created.length,
      skippedCount: result.skipped.length,
      createdSlugs: result.created.map((p) => p.slug),
      skipped: result.skipped,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Bulk generation failed.';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
