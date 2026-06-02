import { NextRequest, NextResponse } from 'next/server';

export function middleware(request: NextRequest) {
  // If PASSWORD env var is not set or empty, skip protection entirely
  const sitePassword = process.env.PASSWORD;
  if (!sitePassword) {
    return NextResponse.next();
  }

  const { pathname } = request.nextUrl;

  // Allow public paths without authentication
  const publicPaths = ['/login', '/api/login', '/api/register', '/_next', '/favicon.ico'];
  const isPublicPath = publicPaths.some(
    (publicPath) => pathname === publicPath || pathname.startsWith(publicPath + '/')
  );
  if (isPublicPath) {
    return NextResponse.next();
  }

  // Check for valid auth cookie (user_auth preferred, fallback to auth)
  const authCookie = request.cookies.get('user_auth') || request.cookies.get('auth');

  if (authCookie) {
    try {
      const decoded = decodeURIComponent(authCookie.value);
      const authData = JSON.parse(decoded);

      // Validate that the cookie contains the correct password
      if (authData && authData.password === sitePassword) {
        return NextResponse.next();
      }
    } catch {
      // Invalid cookie format — fall through to redirect
    }
  }

  // No valid auth — redirect to login
  const loginUrl = request.nextUrl.clone();
  loginUrl.pathname = '/login';
  loginUrl.searchParams.set('from', pathname);
  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization)
     * - favicon.ico (favicon)
     *
     * We still need to intercept /_next for protection, but /_next/static
     * and /_next/image are excluded by the matcher since they don't need auth.
     * The publicPaths check inside the middleware handles /_next routes.
     */
    '/((?!_next/static|_next/image|favicon\\.ico).*)',
  ],
};
