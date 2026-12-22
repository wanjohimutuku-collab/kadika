import path from 'node:path';
import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Permissions-Policy', value: 'camera=(self), microphone=(), geolocation=()' },
  // HTTPS only from here on (§9). No includeSubDomains: other names under the domain (mail, Coolify)
  // are not ours to pin from this app. Browsers ignore it on plain-http local development.
  { key: 'Strict-Transport-Security', value: 'max-age=31536000' },
  // Baseline CSP (security review M-04). These directives restrict nothing the app does today, so
  // they are safe on every surface: no framing, no <base> hijack of relative URLs, no plugins, and
  // forms post only to us. A nonce-based script-src is the next step (it needs dynamic rendering).
  {
    key: 'Content-Security-Policy',
    value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'",
  },
];

/** Belt and braces with robots.txt and meta tags: these surfaces must never be indexed. */
const noindex = [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }];

const config: NextConfig = {
  // A separate dist dir lets e2e/Lighthouse use a production build while `next dev` keeps `.next`.
  distDir: process.env.NEXT_DIST_DIR ?? '.next',
  output: 'standalone',
  outputFileTracingRoot: path.join(import.meta.dirname, '../..'),
  transpilePackages: ['@harusi/i18n', '@harusi/ui-tokens', '@harusi/schemas', '@harusi/api-client'],
  poweredByHeader: false,
  devIndicators: false,
  // Linting runs separately (`pnpm lint`).
  eslint: { ignoreDuringBuilds: true },
  // Inline CSS removes the render-blocking stylesheet requests on slow networks (Lighthouse, §10).
  experimental: {
    optimizePackageImports: ['lucide-react', 'radix-ui', 'date-fns'],
    inlineCss: true,
  },
  async redirects() {
    return [
      // English-friendly alias for the Android app page.
      { source: '/app-download', destination: '/programu', permanent: true },
      // Swahili pages linked here until December 2026; the card-number page has no Swahili address.
      { source: '/sw/k', destination: '/k', permanent: true },
    ];
  },
  async headers() {
    return [
      { source: '/:path*', headers: securityHeaders },
      ...['/app', '/ops', '/c', '/s', '/k', '/dev'].flatMap((p) => [
        { source: p, headers: noindex },
        { source: `${p}/:path*`, headers: noindex },
      ]),
      {
        // Gate "Scan SMS" engine and model (ADR 059). The folder is versioned, so the files never change.
        source: '/ocr/:path*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
      },
      {
        source: '/sw.js',
        headers: [
          { key: 'Cache-Control', value: 'no-cache' },
          { key: 'Service-Worker-Allowed', value: '/' },
        ],
      },
    ];
  },
};

export default withNextIntl(config);
