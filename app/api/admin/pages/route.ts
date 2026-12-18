import { revalidatePath } from 'next/cache';
import { NextRequest, NextResponse } from 'next/server';
import { requireAdminBearer } from '@/lib/admin-auth';
import {
  deleteSeoPage,
  patchPageStatus,
  readSeoStore,
  resolveSiteOrigin,
  upsertSeoPage,
} from '@/lib/seo-store';
import { IndexingStatus, PageStatus, SeoPageRecord } from '@/lib/seo-types';

export const dynamic = 'force-dynamic';

function revalidateSeoRoutes(slug?: string) {
  revalidatePath('/');
  revalidatePath('/guides');
  revalidatePath('/sitemap.xml');
  revalidatePath('/robots.txt');
  if (slug) {
    revalidatePath(`/${slug}`);
  }
}

export async function GET(req: NextRequest) {
  if (!requireAdminBearer(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const store = await readSeoStore();
  const requestOrigin = req.nextUrl.origin;
  const activeDomain = resolveSiteOrigin(store.config, requestOrigin);

  const totalPages = store.pages.length;
  const livePages = store.pages.filter((p) => p.status === 'live').length;
  const draftPages = store.pages.filter((p) => p.status === 'draft').length;
  const indexablePages = store.pages.filter(
    (p) => p.status === 'live' && p.indexing === 'index'
  ).length;
  const noindexPages = store.pages.filter((p) => p.indexing === 'noindex').length;

  return NextResponse.json({
    activeDomain,
    config: store.config,
    stats: {
      totalPages,
      livePages,
      draftPages,
      indexablePages,
      noindexPages,
      totalEnquiries: store.enquiries.length,
    },
    pages: store.pages,
    enquiries: store.enquiries,
  });
}

export async function POST(req: NextRequest) {
  if (!requireAdminBearer(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = (await req.json()) as Partial<SeoPageRecord>;
    const saved = await upsertSeoPage(body);
    revalidateSeoRoutes(saved.slug);
    return NextResponse.json({ page: saved }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to save page.';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function PATCH(req: NextRequest) {
  if (!requireAdminBearer(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = (await req.json()) as {
      id?: string;
      status?: PageStatus;
      indexing?: IndexingStatus;
    };
    if (!body.id) {
      return NextResponse.json({ error: 'Page id is required.' }, { status: 400 });
    }
    const updated = await patchPageStatus(body.id, {
      status: body.status,
      indexing: body.indexing,
    });
    revalidateSeoRoutes(updated.slug);
    return NextResponse.json({ page: updated });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to update page status.';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest) {
  if (!requireAdminBearer(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const id = req.nextUrl.searchParams.get('id') || '';
    if (!id) {
      return NextResponse.json({ error: 'Page id is required.' }, { status: 400 });
    }
    const store = await readSeoStore();
    const target = store.pages.find((p) => p.id === id);
    await deleteSeoPage(id);
    revalidateSeoRoutes(target?.slug);
    return NextResponse.json({ deletedId: id });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to delete page.';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
