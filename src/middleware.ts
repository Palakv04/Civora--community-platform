import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const sessionCookie = request.cookies.get('civora-session');

  let session: any = null;
  if (sessionCookie?.value) {
    try {
      const decoded = Buffer.from(sessionCookie.value, 'base64').toString('utf-8');
      session = JSON.parse(decoded);
      // Check expiry
      if (session.exp && Math.floor(Date.now() / 1000) > session.exp) {
        session = null;
      }
    } catch {
      session = null;
    }
  }

  // 1. /admin API routes are strictly protected at the route level via requireRole()
  // Page routes (/admin/dashboard, /admin/analytics) render an interactive Admin Gate
  // if not authenticated, avoiding unexpected bounce-back redirects.

  // 2. Protect /volunteer routes — Authenticated session required
  if (pathname.startsWith('/volunteer/dashboard')) {
    if (!session) {
      const url = request.nextUrl.clone();
      url.pathname = '/';
      url.searchParams.set('auth', 'login_required');
      return NextResponse.redirect(url);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/admin/:path*',
    '/volunteer/dashboard/:path*',
  ],
};
