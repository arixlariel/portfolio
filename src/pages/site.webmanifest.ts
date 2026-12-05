import type { APIRoute } from 'astro';
import { siteConfig, withBase } from '@/config/site';

export const GET: APIRoute = () => {
  const manifest = {
    name: `${siteConfig.displayName} · Portfolio`,
    short_name: siteConfig.displayName,
    description: siteConfig.description,
    start_url: withBase('/'),
    scope: withBase('/'),
    display: 'standalone',
    background_color: '#03050C',
    theme_color: '#03050C',
    lang: 'es-ES',
    icons: [
      {
        src: withBase('/favicon-192x192.png'),
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: withBase('/apple-touch-icon.png'),
        sizes: '180x180',
        type: 'image/png',
        purpose: 'any',
      },
    ],
  };

  return new Response(JSON.stringify(manifest, null, 2), {
    status: 200,
    headers: { 'Content-Type': 'application/manifest+json; charset=utf-8' },
  });
};
