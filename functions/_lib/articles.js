// Reads published blog articles from the ScentBazaarManage database.
// The key below is the public one. The database gives it published articles only, never drafts.
const ARTICLES_URL = 'https://fzitpscgqfcejqmgtmso.supabase.co/rest/v1/rpc/published_blog_articles';
const PUBLIC_KEY = 'sb_publishable_dTv63zbtaMknIyp-180gjw_p6znVf0R';

export const SITE = 'https://scentbazaar.co';
// A static page made before the blog had a database.
export const STATIC_ARTICLE = 'top-perfume-oil-suppliers-dubai';

async function read(env, body) {
  const response = await fetch(env.ARTICLES_URL || ARTICLES_URL, {
    method: 'POST',
    headers: { apikey: PUBLIC_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error(`Articles not loaded: ${response.status}`);
  return response.json();
}

export const publishedArticles = env => read(env, {});
export const publishedArticle = async (env, slug) => (await read(env, { only_slug: slug }))[0];

export const longDate = value => new Date(value).toLocaleDateString('en-GB',
  { timeZone: 'Asia/Dubai', day: 'numeric', month: 'long', year: 'numeric' });
export const isoDay = value => new Date(value).toLocaleDateString('en-CA', { timeZone: 'Asia/Dubai' });
export const escapeHtml = text => String(text).replace(/[&<>"']/g, char => `&#${char.charCodeAt(0)};`);
export const photo = (name, size) => `/images/${name}-${size}.webp`;

// The page keeps the site's own headers. Browsers check again after a minute, so changes show quickly.
export function page(response, status = 200) {
  const headers = new Headers(response.headers);
  headers.set('Cache-Control', status === 200 ? 'public, max-age=60' : 'no-store');
  headers.delete('ETag');
  return new Response(response.body, { status, headers });
}
