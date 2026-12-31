// Builds src/ into dist/. No dependencies.
// Templates: {{key}} inserts a value, {{#key}}…{{/key}} keeps a block when the value is truthy, {{^key}}…{{/key}} when it isn't.
import { readFile, writeFile, mkdir, rm, cp, readdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';

const cfg = JSON.parse(await readFile('site.config.json', 'utf8'));
const { reviews } = JSON.parse(await readFile('src/data/reviews.json', 'utf8'));
const siteUrl = (process.env.SITE_URL || cfg.siteUrl).replace(/\/+$/, '');
const out = 'dist';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const todo = (value, label) => (value ? esc(value) : `<mark class="todo">[${label}]</mark>`);
const read = (f) => readFile(path.join('src', f), 'utf8');

function render(tpl, data) {
  let prev;
  do {
    prev = tpl;
    tpl = tpl.replace(/\{\{([#^])(\w+)\}\}((?:(?!\{\{[#^])[\s\S])*?)\{\{\/\2\}\}/g, (_, kind, key, body) => (!!data[key] === (kind === '#') ? body : ''));
  } while (tpl !== prev);
  return tpl.replace(/\{\{(\w+)\}\}/g, (m, key) => {
    if (!(key in data)) throw new Error(`Unknown template key ${m}`);
    return data[key];
  });
}

async function walk(dir) {
  const files = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    files.push(...(e.isDirectory() ? await walk(p) : [p]));
  }
  return files;
}

const reviewsHtml = reviews.map((r) => {
  if (!r.name || !r.text || !r.url || !(r.rating >= 1 && r.rating <= 5)) throw new Error('Every review needs name, rating, text and url from Google Play.');
  return `<li><p class="stars" role="img" aria-label="${r.rating} out of 5 stars">${'★'.repeat(r.rating)}${'☆'.repeat(5 - r.rating)}</p><blockquote>${esc(r.text)}</blockquote><p class="by">${esc(r.name)}${r.date ? `, ${esc(r.date)}` : ''}. <a href="${esc(r.url)}" rel="noopener">See it on Google Play</a></p></li>`;
}).join('');

const icons = await read('partials/icons.svg');
const [layout, header, footer] = await Promise.all(['layout', 'header', 'footer'].map((n) => read(`partials/${n}.html`)));
const hash = async (f) => createHash('sha256').update(await read(f)).digest('hex').slice(0, 8);
const [cssV, jsV] = [await hash('assets/css/site.css'), await hash('assets/js/site.js')];

await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
await cp('src/assets', `${out}/assets`, { recursive: true, filter: (f) => !f.endsWith('.DS_Store') });
await cp('src/favicon.ico', `${out}/favicon.ico`);
await cp('src/site.webmanifest', `${out}/site.webmanifest`);

const sitemap = [];
for (const file of (await walk('src/pages')).filter((f) => f.endsWith('.html'))) {
  const raw = await readFile(file, 'utf8');
  const [, front, body] = raw.match(/^<!--json\s*([\s\S]*?)-->\s*([\s\S]*)$/) ?? [];
  if (!front) throw new Error(`${file} has no front matter`);
  const page = JSON.parse(front);
  const rel = path.relative('src/pages', file).split(path.sep).join('/');
  const route = rel.replace(/index\.html$/, '');
  // The 404 page can be served from any depth, so its links must be absolute.
  const is404 = rel === '404.html';
  const basePath = siteUrl ? new URL(siteUrl).pathname.replace(/\/?$/, '/') : '/';
  const root = is404 ? basePath : '../'.repeat(route.split('/').filter(Boolean).length) || './';
  const url = siteUrl ? `${siteUrl}/${route}` : '';

  const graph = [];
  const app = { '@type': 'SoftwareApplication', '@id': `${siteUrl}/#app`, name: 'Hudix Pro', applicationCategory: 'UtilitiesApplication', operatingSystem: `Android ${cfg.app.minAndroid} and newer`, softwareVersion: cfg.app.version, description: 'Android game mode launcher with a live HUD for ping, battery temperature and free memory.', author: { '@type': 'Organization', name: cfg.play.developer }, ...(siteUrl && { url: `${siteUrl}/`, image: `${siteUrl}/assets/img/icon-512.png`, screenshot: `${siteUrl}/assets/img/screen-dashboard-720.webp` }), ...(cfg.play.live && { installUrl: cfg.play.url }), ...(cfg.play.live && cfg.play.price != null && { offers: { '@type': 'Offer', price: cfg.play.price, priceCurrency: cfg.play.priceCurrency, url: cfg.play.url, availability: 'https://schema.org/InStock' } }) };
  if (route === '') graph.push({ '@type': 'WebSite', name: 'Hudix Pro', ...(url && { url }) }, app);
  if (page.article) graph.push({ '@type': 'Article', headline: page.heading, description: page.description, datePublished: page.article, dateModified: page.modified ?? page.article, author: { '@type': 'Organization', name: 'Hudix Pro' }, ...(url && { mainEntityOfPage: url, image: `${siteUrl}/assets/img/og.jpg` }) });
  if (siteUrl && page.crumbs) graph.push({ '@type': 'BreadcrumbList', itemListElement: [['Home', ''], ...page.crumbs].map(([name, p], i) => ({ '@type': 'ListItem', position: i + 1, name, item: `${siteUrl}/${p}` })) });

  const data = {
    root, icons, title: esc(page.title), description: esc(page.description), heading: esc(page.heading ?? ''),
    canonical: url && !is404 ? `<link rel="canonical" href="${url}"><meta property="og:url" content="${url}">` : '',
    ogImage: siteUrl ? `<meta property="og:image" content="${siteUrl}/assets/img/og.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="Game mode on: a masked game soldier behind the Hudix Pro HUD.">` : '',
    ogType: page.article ? 'article' : 'website',
    robots: is404 ? '<meta name="robots" content="noindex">' : '',
    jsonld: graph.length ? `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c')}</script>` : '',
    cssV, jsV, live: cfg.play.live, version: esc(cfg.app.version), minAndroid: esc(cfg.app.minAndroid),
    playUrl: esc(`${cfg.play.url}&referrer=${encodeURIComponent('utm_source=website&utm_medium=cta')}`),
    priceLabel: esc(cfg.play.priceLabel ?? ''), playDeveloper: esc(cfg.play.developer),
    hasReviews: reviews.length > 0, reviewsHtml,
    developer: todo(cfg.legal.developerName, 'DEVELOPER OR COMPANY LEGAL NAME'),
    email: cfg.legal.contactEmail ? `<a href="mailto:${esc(cfg.legal.contactEmail)}">${esc(cfg.legal.contactEmail)}</a>` : todo('', 'CONTACT EMAIL'),
    hasEmail: !!cfg.legal.contactEmail, owner: esc(cfg.legal.developerName || 'Hudix Pro'),
    address: todo(cfg.legal.postalAddress, 'POSTAL ADDRESS'), city: todo(cfg.legal.courtCity, 'CITY'),
    host: todo(cfg.legal.hostingProvider, 'WEBSITE HOSTING PROVIDER'), effective: todo(cfg.legal.effectiveDate, 'EFFECTIVE DATE'),
    year: new Date().getFullYear(),
  };
  const main = render(body, data);
  const html = render(layout, { ...data, header: render(header, data), footer: render(footer, data), main });
  const dest = path.join(out, rel);
  await mkdir(path.dirname(dest), { recursive: true });
  await writeFile(dest, html);
  if (!is404) sitemap.push(url);
}

if (siteUrl) {
  await writeFile(`${out}/sitemap.xml`, `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemap.sort().map((u) => `  <url><loc>${u}</loc></url>`).join('\n')}\n</urlset>\n`);
}
await writeFile(`${out}/robots.txt`, `User-agent: *\nAllow: /\n${siteUrl ? `\nSitemap: ${siteUrl}/sitemap.xml\n` : ''}`);
console.log(`Built ${sitemap.length + 1} pages into ${out}/${siteUrl ? ` for ${siteUrl}` : ' (siteUrl is empty: no canonical links, share image or sitemap)'}`);
