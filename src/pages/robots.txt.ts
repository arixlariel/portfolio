import type { APIRoute } from 'astro';
import { getFullUrl } from '@/config/site';

export const GET: APIRoute = () => {
  const body = `User-agent: *\nAllow: /\n\nSitemap: ${getFullUrl('/sitemap.xml')}\n`;
  return new Response(body, {
    status: 200,
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
