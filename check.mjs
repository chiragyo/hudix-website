// Checks dist/: links, anchors, images, page metadata, unfilled placeholders. --release also fails on anything not ready to publish.
import { readFile, readdir, stat } from 'node:fs/promises';
import path from 'node:path';
const release = process.argv.includes('--release');
const cfg = JSON.parse(await readFile('site.config.json', 'utf8'));
const dist = path.resolve('dist');
const files = (await readdir(dist, { recursive: true })).filter((f) => f.endsWith('.html')).map((f) => path.join(dist, f));
const html = Object.fromEntries(await Promise.all(files.map(async (f) => [f, await readFile(f, 'utf8')])));
const errors = [], notReady = [], titles = new Map(), descs = new Map();
const exists = (p) => stat(p).then(() => true, () => false);

for (const [file, src] of Object.entries(html)) {
  const name = path.relative(dist, file), fail = (m) => errors.push(`${name}: ${m}`);
  const title = src.match(/<title>(.*?)<\/title>/)?.[1] ?? '', desc = src.match(/<meta name="description" content="(.*?)"/)?.[1] ?? '';
  const len = (s) => s.replace(/&#?\w+;/g, '-').length;
  if (len(title) < 10 || len(title) > 65) fail(`title is ${len(title)} characters`);
  if (name !== '404.html' && (len(desc) < 70 || len(desc) > 160)) fail(`description is ${len(desc)} characters`);
  if (titles.has(title)) fail(`same title as ${titles.get(title)}`); titles.set(title, name);
  if (descs.has(desc)) fail(`same description as ${descs.get(desc)}`); descs.set(desc, name);
  if ((src.match(/<h1[ >]/g) ?? []).length !== 1) fail('needs exactly one h1');
  const levels = [...src.matchAll(/<h([1-6])[ >]/g)].map((m) => +m[1]);
  levels.forEach((l, i) => { if (i && l > levels[i - 1] + 1) fail(`heading jumps from h${levels[i - 1]} to h${l}`); });
  if (/\{\{/.test(src)) fail('unrendered template tag');
  const ids = [...src.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
  ids.filter((d, i) => ids.indexOf(d) !== i).forEach((d) => fail(`duplicate id ${d}`));
  for (const [, ld] of src.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) try { JSON.parse(ld); } catch { fail('structured data is not valid JSON'); }
  for (const [tag] of src.matchAll(/<img [^>]*>/g)) for (const a of ['alt', 'width', 'height']) if (!tag.includes(` ${a}="`)) fail(`image without ${a}: ${tag.slice(0, 80)}`);
  const refs = [...src.matchAll(/ (?:href|src)="([^"]*)"/g)].map((m) => m[1]);
  for (const [, set] of src.matchAll(/ srcset="([^"]+)"/g)) refs.push(...set.split(',').map((s) => s.trim().split(' ')[0]));
  for (const ref of refs) {
    if (/^(https?:|mailto:)/.test(ref)) continue;
    const [p, hash] = ref.replace(/&amp;/g, '&').split('#'), clean = p.split('?')[0];
    if (!clean && ref.startsWith('#')) { if (hash && !ids.includes(hash)) fail(`no element for #${hash}`); continue; }
    let target = clean.startsWith('/') ? path.join(dist, cfg.siteUrl || process.env.SITE_URL ? clean.replace(new URL(process.env.SITE_URL || cfg.siteUrl).pathname.replace(/\/$/, ''), '') : clean) : path.resolve(path.dirname(file), clean);
    if (clean.endsWith('/') || clean === '') target = path.join(target, 'index.html');
    if (!(await exists(target))) fail(`broken link ${ref}`);
    else if (hash && !new RegExp(` id="${hash}"`).test(html[target] ?? '')) fail(`no element for ${ref}`);
  }
  for (const m of new Set([...src.matchAll(/<mark class="todo">\[(.*?)\]/g)].map((x) => x[1]))) notReady.push(`${name}: fill in ${m}`);
}
if (!cfg.siteUrl && !process.env.SITE_URL) notReady.push('site.config.json: siteUrl is empty (no canonical links, share image or sitemap)');
if (!cfg.play.live) console.log('Note: play.live is false, so the site shows "Coming soon" instead of a Play Store link.');
errors.forEach((e) => console.error(`ERROR ${e}`));
notReady.forEach((e) => console.log(`${release ? 'ERROR' : 'TODO '} ${e}`));
console.log(`${files.length} pages, ${errors.length} errors, ${notReady.length} things to fill in.`);
process.exit(errors.length || (release && notReady.length) ? 1 : 0);
