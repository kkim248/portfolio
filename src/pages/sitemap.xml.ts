// The sitemap search engines read (linked from public/robots.txt). Only the pages meant to be found: drafts and the
// old versions carry noindex and stay out. Add a page here when it goes live.
import type { APIRoute } from 'astro';

const pages = ['/', '/about', '/work/moober', '/work/buzzit'];

export const GET: APIRoute = ({ site }) => new Response(
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.map((p) => `  <url><loc>${new URL(p, site)}</loc></url>`).join('\n')}\n</urlset>\n`,
  { headers: { 'Content-Type': 'application/xml' } },
);
