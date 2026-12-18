import { NextRequest, NextResponse } from 'next/server';
import {
  claimInitialAdminPassword,
  getAdminAuthStatus,
  issueAdminToken,
  requireAdminBearer,
  verifyAdminPassword,
} from '@/lib/admin-auth';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const status = await getAdminAuthStatus();
  const authenticated = requireAdminBearer(req);
  return NextResponse.json({
    needsSetup: status.needsSetup,
    envConfigured: status.envConfigured,
    authenticated,
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      action?: string;
      password?: string;
      confirmPassword?: string;
    };

    const action = body.action === 'setup' ? 'setup' : 'login';
    const password = typeof body.password === 'string' ? body.password : '';

    if (action === 'setup') {
      const confirm = typeof body.confirmPassword === 'string' ? body.confirmPassword : '';
      if (password !== confirm) {
        return NextResponse.json({ error: 'Passcodes do not match.' }, { status: 400 });
      }
      await claimInitialAdminPassword(password);
      const session = issueAdminToken();
      return NextResponse.json({ ...session, needsSetup: false });
    }

    const status = await getAdminAuthStatus();
    if (status.needsSetup) {
      return NextResponse.json(
        { error: 'Please initialize the admin passcode first.', needsSetup: true },
        { status: 403 }
      );
    }

    const valid = await verifyAdminPassword(password);
    if (!valid) {
      return NextResponse.json({ error: 'Invalid admin passcode.' }, { status: 401 });
    }

    const session = issueAdminToken();
    return NextResponse.json({ ...session, needsSetup: false });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Authentication failed.';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
