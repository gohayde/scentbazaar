import { articleHtml } from '../_lib/articleText.js';
import { SITE, STATIC_ARTICLE, escapeHtml, isoDay, longDate, page, photo, publishedArticle } from '../_lib/articles.js';

function structuredData(article, url) {
  const organisation = { '@type': 'Organization', '@id': `${SITE}/#scentbazaar`, name: 'Scent Bazaar', url: `${SITE}/`,
    logo: { '@type': 'ImageObject', url: 'https://cdn.scentbazaar.co/logo.webp' } };
  const data = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'Article', '@id': `${url}#article`, mainEntityOfPage: url, headline: article.title, description: article.description,
      image: SITE + photo(article.image, 800), datePublished: article.published_at, dateModified: article.updated_at,
      author: organisation, publisher: organisation, inLanguage: 'en' },
    { '@type': 'BreadcrumbList', itemListElement: [['Home', `${SITE}/`], ['Blog', `${SITE}/blog/`], [article.title, url]]
      .map(([name, item], index) => ({ '@type': 'ListItem', position: index + 1, name, item })) },
  ] };
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

function articleMain(article) {
  const { html, headings } = articleHtml(article.body);
  const published = isoDay(article.published_at), updated = isoDay(article.updated_at);
  const contents = headings.length < 2 ? '' : `<nav class="toc" aria-label="On this page"><h3>On this page</h3><ol>${
    headings.map(({ id, text }) => `<li><a href="#${id}">${escapeHtml(text)}</a></li>`).join('')}</ol></nav>`;
  return `<section class="seo-hero" style="--hero-img:url('${photo(article.image, 800)}');--hero-img-sm:url('${photo(article.image, 480)}')">
    <div class="container"><div class="seo-hero-content">
      <h1>${escapeHtml(article.title)}</h1>
      <p>${escapeHtml(article.description)}</p>
      <p class="article-hero-meta"><span>By Scent Bazaar</span><span>Published <time datetime="${published}">${longDate(article.published_at)}</time></span>${
        updated > published ? `<span>Updated <time datetime="${updated}">${longDate(article.updated_at)}</time></span>` : ''}</p>
    </div></div>
  </section>
  <div class="container article-layout">
    <article class="article-body blog-text">${html}
      <section><div class="cta-panel">
        <h2>Talk to us about your order</h2>
        <p>Tell us what you are making and we will suggest oils and quantities. You can try samples first.</p>
        <a href="https://wa.me/971547727106?text=${encodeURIComponent(`Hi Scent Bazaar, I read "${article.title}" and have a question.`).replace(/'/g, '%27')}" class="btn btn-primary" target="_blank" rel="noopener noreferrer">Ask on WhatsApp</a>
      </div></section>
    </article>
    <aside class="sidebar-stack">${contents}</aside>
  </div>`;
}

const setContent = value => ({ element(tag) { tag.setAttribute('content', value); } });

// GET /blog/<name>/: shows one published article inside the page frame of blog/index.html.
export async function onRequestGet({ request, env, params, next }) {
  if (params.slug === STATIC_ARTICLE || params.slug.includes('.')) return next();
  const { origin, pathname } = new URL(request.url);
  if (!/^[a-z0-9-]{3,80}$/.test(params.slug)) return page(await env.ASSETS.fetch(new URL('/404', origin)), 404);
  if (!pathname.endsWith('/')) return Response.redirect(`${origin}/blog/${params.slug}/`, 301);

  let article;
  try {
    article = await publishedArticle(env, params.slug);
  } catch (error) {
    console.error(error.message);
    return new Response('This article could not load. Please try again in a minute.', { status: 503, headers: { 'Retry-After': '60', 'Cache-Control': 'no-store' } });
  }
  if (!article) return page(await env.ASSETS.fetch(new URL('/404', origin)), 404);

  const url = `${SITE}/blog/${article.slug}/`;
  const title = `${article.title} | Scent Bazaar`;
  const image = SITE + photo(article.image, 800);
  const rewriter = new HTMLRewriter()
    .on('title', { element(tag) { tag.setInnerContent(title); } })
    .on('link[rel="canonical"], link[rel="alternate"]', { element(tag) { tag.setAttribute('href', url); } })
    // The frame preloads the photo of the list page, which this page does not use.
    .on('link[rel="preload"][as="image"]', { element(tag) { tag.remove(); } })
    .on('meta[property="og:image:width"], meta[property="og:image:height"]', { element(tag) { tag.remove(); } })
    .on('head', { element(tag) { tag.append(`<script type="application/ld+json">${structuredData(article, url)}</script>`, { html: true }); } })
    .on('#page-name', { element(tag) {
      tag.before('<li><a href="/blog/">Blog</a></li>', { html: true });
      tag.setInnerContent(article.title);
    } })
    .on('main', { element(tag) { tag.setInnerContent(articleMain(article), { html: true }); } });
  const values = { 'name="description"': article.description, 'property="og:title"': title, 'name="twitter:title"': title,
    'property="og:description"': article.description, 'name="twitter:description"': article.description,
    'property="og:type"': 'article', 'property="og:url"': url, 'property="og:image"': image, 'name="twitter:image"': image };
  for (const [name, value] of Object.entries(values)) rewriter.on(`meta[${name}]`, setContent(value));
  return page(rewriter.transform(await env.ASSETS.fetch(new URL('/blog/', origin))));
}
