import { NextRequest, NextResponse } from 'next/server';
import { addEnquiry } from '@/lib/seo-store';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      name?: string;
      phone?: string;
      email?: string;
      preferredLocality?: string;
      budgetRange?: string;
      sourceSlug?: string;
      notes?: string;
    };

    const name = (body.name || '').trim();
    const phone = (body.phone || '').trim();
    const email = (body.email || '').trim();

    if (name.length < 2) {
      return NextResponse.json({ error: 'Please enter your full name.' }, { status: 400 });
    }
    if (!/^[+\d\s()-]{8,20}$/.test(phone)) {
      return NextResponse.json({ error: 'Please enter a valid phone number.' }, { status: 400 });
    }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
    }

    const saved = await addEnquiry({
      name,
      phone,
      email,
      preferredLocality: (body.preferredLocality || 'Dombivli East').trim(),
      budgetRange: (body.budgetRange || 'Rs 60L – 1 Cr').trim(),
      sourceSlug: (body.sourceSlug || '/').trim(),
      notes: (body.notes || '').trim(),
    });

    return NextResponse.json({ enquiry: saved }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Unable to record enquiry right now.' }, { status: 500 });
  }
}
