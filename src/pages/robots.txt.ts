import { site } from '../config/site';

export const prerender = true;

export function GET() {
  return new Response(`User-agent: *\nAllow: /\n\nSitemap: ${new URL('/sitemap-index.xml', site.domain).href}\n`, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
