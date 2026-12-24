import { SITE, isoDay, publishedArticles } from './_lib/articles.js';

// GET /sitemap.xml: the static file plus the published articles.
export async function onRequestGet({ env, next }) {
  const base = await next();
  if (!base.ok) return base;
  const xml = await base.text();
  const headers = { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=300' };
  try {
    const urls = (await publishedArticles(env)).map(article =>
      `  <url>\n    <loc>${SITE}/blog/${article.slug}/</loc>\n    <lastmod>${isoDay(article.updated_at)}</lastmod>\n  </url>\n`);
    return new Response(xml.replace('</urlset>', () => urls.join('') + '</urlset>'), { headers });
  } catch (error) {
    console.error(error.message);
    return new Response(xml, { headers });
  }
}
