import { revalidatePath } from 'next/cache';
import { NextRequest, NextResponse } from 'next/server';
import { requireAdminBearer } from '@/lib/admin-auth';
import { resolveSiteOrigin, updateSiteConfig } from '@/lib/seo-store';

export const dynamic = 'force-dynamic';

export async function PATCH(req: NextRequest) {
  if (!requireAdminBearer(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = (await req.json()) as {
      customDomain?: string;
      contactPhone?: string;
      contactEmail?: string;
    };

    const customDomain = typeof body.customDomain === 'string' ? body.customDomain.trim() : undefined;
    if (customDomain && !/^https?:\/\/[a-z0-9.-]+(:\d+)?$/i.test(customDomain.replace(/\/+$/, ''))) {
      return NextResponse.json(
        { error: 'Custom domain must start with https:// or http:// (e.g. https://brickledger.in).' },
        { status: 400 }
      );
    }

    const updated = await updateSiteConfig({
      ...(customDomain !== undefined ? { customDomain: customDomain.replace(/\/+$/, '') } : {}),
      ...(typeof body.contactPhone === 'string' ? { contactPhone: body.contactPhone.trim() } : {}),
      ...(typeof body.contactEmail === 'string' ? { contactEmail: body.contactEmail.trim() } : {}),
    });

    revalidatePath('/');
    revalidatePath('/guides');
    revalidatePath('/sitemap.xml');
    revalidatePath('/robots.txt');

    return NextResponse.json({
      config: updated,
      activeDomain: resolveSiteOrigin(updated, req.nextUrl.origin),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to update config.';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
