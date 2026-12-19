import type { APIRoute } from 'astro';
import { getFullUrl } from '@/config/site';

export const GET: APIRoute = () => {
  const today = new Date().toISOString().split('T')[0];
  const home = getFullUrl('/');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${home}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>daily</changefreq>
    <priority>1.0</priority>
  </url>
  <url><loc>${getFullUrl('/es/')}</loc></url>
</urlset>`;

  return new Response(xml, {
    status: 200,
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
};
