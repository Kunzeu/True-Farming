import type { APIRoute } from 'astro';

const SITE_URL = 'https://www.true-farming.com';

const PUBLIC_PATHS = [
  '/',
  '/tools',
  '/farming-routes',
  '/daily-routine',
  '/garden',
  '/magic',
  '/ectoplasm',
  '/ectogambling',
  '/buyout',
  '/price-check',
  '/legendary-tracker',
  '/gift-of-mastery',
  '/gift-of-jade-mastery',
  '/hall-of-monuments',
  '/miniatures',
  '/alt-parking',
  '/alt-parking/draconis-mons',
  '/exp-buffs',
  '/homestead',
  '/conversion-guide',
  '/conversion-guide-core',
  '/orrian-jewelry-box',
  '/fractals',
  '/salvage',
  '/salvage/research-notes',
  '/es/salvage/research-notes',
  '/de/salvage/research-notes',
  '/fr/salvage/research-notes',
  '/salvage/unidentified-gear',
  '/salvage/common',
  '/salvage/masterwork',
  '/salvage/rare',
  '/opened',
  '/opened/essence',
  '/opened/astral-mass',
  '/opened/laurels',
  '/opened/four-winds',
  '/opened/heavy-loot-bag',
  '/festivals',
  '/festivals/wintersday',
  '/festivals/wintersday/Orphan/overview',
  '/festivals/wintersday/Orphan/preparation',
  '/festivals/wintersday/Orphan/route',
  '/festivals/wintersday/Orphan/calculator',
  '/festivals/halloween',
  '/festivals/halloween/labyrinth-guide',
  '/festivals/four-winds',
  '/festivals/lunar-new-year',
  '/festivals/dragon-bash',
  '/castora/magic-mirrors',
  '/glossary',
  '/giveaways',
  '/support',
  '/changelog',
  '/privacy-policy',
  '/cookies-info',
  '/terms-of-service',
];

export const GET: APIRoute = () => {
  const lastmod = new Date().toISOString().split('T')[0];
  const urls = PUBLIC_PATHS.map(
    (path) => `  <url>\n    <loc>${SITE_URL}${path}</loc>\n    <lastmod>${lastmod}</lastmod>\n  </url>`
  ).join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;

  return new Response(xml, {
    status: 200,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
};
