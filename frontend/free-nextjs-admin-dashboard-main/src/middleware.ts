import createMiddleware from 'next-intl/middleware';
import { NextRequest, NextResponse } from 'next/server';
import { routing } from './i18n/routing';

const intlMiddleware = createMiddleware(routing);

export default function middleware(request: NextRequest) {
  // Never auto-switch from Accept-Language; only honor explicit visitor cookie choice on root '/'
  if (request.nextUrl.pathname === '/') {
    const cookieLocale = request.cookies.get('NEXT_LOCALE')?.value;
    if (cookieLocale === 'en' || cookieLocale === 'tr') {
      const url = request.nextUrl.clone();
      url.pathname = `/${cookieLocale}`;
      return NextResponse.redirect(url);
    }
  }

  return intlMiddleware(request);
}

export const config = {
  matcher: ['/((?!api|_next|_vercel|.*\\..*).*)']
};
