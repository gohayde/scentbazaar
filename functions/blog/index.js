import { escapeHtml, isoDay, longDate, page, photo, publishedArticles } from '../_lib/articles.js';

const card = article => `<li><a href="/blog/${article.slug}/">
  <img src="${photo(article.image, 800)}" alt="" width="800" height="800" loading="lazy">
  <h2>${escapeHtml(article.title)}</h2>
  <p>${escapeHtml(article.description)}</p>
  <time datetime="${isoDay(article.published_at)}">${longDate(article.published_at)}</time>
</a></li>`;

// GET /blog/: adds the published articles above the ones already in blog/index.html.
export async function onRequestGet({ env, next }) {
  const base = await next();
  if (!base.ok) return base;
  let articles;
  try {
    articles = await publishedArticles(env);
  } catch (error) {
    console.error(error.message);
    return page(base);
  }
  return page(new HTMLRewriter()
    .on('#articles', { element(list) { list.prepend(articles.map(card).join(''), { html: true }); } })
    .transform(base));
}
