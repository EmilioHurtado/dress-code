// Gives every theme a page of its own, wear/<its id>/, and every maker one, by/<their name>/, with all their themes and their links on it.
// node tools/pages.mjs        (the pictures in wear/*.jpg or *.png are made by tools/cards.sh)
import { readFile, writeFile, mkdir, access, readdir, rm } from 'node:fs/promises';
import { tones, fromList, maker, site } from '../dress.js';
const root = new URL('../', import.meta.url), HOME = 'https://emiliohurtado.github.io/dress-code/';
const read = async f => JSON.parse(await readFile(new URL(f, root), 'utf8')), has = f => access(new URL(f, root)).then(() => true, () => false);
const t = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const a = (href, text) => /^https:\/\//.test(href ?? '') ? `<a href="${t(href)}">${t(text)}</a>` : t(text);
const ours = (await read('themes.json')).map(d => ({ ...d, ours: true })), sent = fromList(await read('gallery/index.json').catch(() => []));
const all = [...ours, ...sent.filter(s => !ours.some(o => o.id === s.id))], known = new Set((await readdir(new URL('wear/', root)).catch(() => [])).filter(f => /\.(jpg|png)$/.test(f)));
const face = d => known.has(`${d.id}.jpg`) ? `wear/${d.id}.jpg` : known.has(`${d.id}.png`) ? `wear/${d.id}.png` : 'site/art/share.jpg';

function page(d, i) {
  const c = d.ours ? null : tones(d.colors);
  const look = c ? ` style="--page:${c.page};--ink:${c.bright};--text:${c.text};--soft:${c.quiet};--mark:${c.head};--line:${c.line};background:var(--page);color:var(--text)"` : ` data-wear="${d.id}"`;
  const title = `${d.name}, a theme for Claude, ChatGPT and Gemini`, from = d.source.map(s => `<p class="from">${s.own ? 'Made from ' : 'After '}${t(s.artist)}, ${s.link ? a(s.link, s.title) : `<i>${t(s.title)}</i>`}${s.year ? `, ${t(s.year)}` : ''}.${s.keeper ? ` ${t(s.keeper)}.` : ''}</p>`).join('\n      ');
  const next = [1, 2, 3, 4, 5, 6].map(n => all[(i + n * 3) % all.length]).filter((x, n, l) => x.id !== d.id && l.indexOf(x) === n).slice(0, 3);
  return `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<base href="../../">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${t(title)}</title>
<meta name="description" content="${t(d.line)} Free, and made from something a person made. Unofficial.">
<link rel="canonical" href="${HOME}wear/${d.id}/">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Dress Code">
<meta property="og:url" content="${HOME}wear/${d.id}/">
<meta property="og:title" content="${t(title)}">
<meta property="og:description" content="${t(d.line)}">
<meta property="og:image" content="${HOME}${face(d)}">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta property="og:image:alt" content="A chat wearing ${t(d.name)}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="icons/48.png">
<link rel="stylesheet" href="site/style.css"><link rel="stylesheet" href="site/wall.css">
<body>
<div class="fitting one"${look}>
  <header><a class="mark" href="index.html"><img src="icons/128.png" alt="" width="30" height="30">Dress Code</a>
    <nav aria-label="Page"><a href="gallery.html">Gallery</a><a href="make.html">Make a theme</a></nav></header>
  <div class="intro"><h1>${t(d.name)}</h1><p>${t(d.line)}</p></div>
  <div class="do"><a class="get" href="index.html#install">Wear it, it’s free</a><button type="button" class="show" data-show="wear/${d.id}/" data-title="${t(title)}">Show someone</button></div>
  <div class="stage"><iframe src="site/try.html?${d.ours ? 'wear' : 'dress'}=${d.id}" title="A stand-in chat wearing ${t(d.name)}. Send it a question."></iframe></div>
</div>
<main class="wall"><div class="about">
    <div class="label"><h2>${t(d.name)}</h2>
      ${from}
      <p class="by">Theme by <a href="by/${maker(d.by)}/">${t(d.by.name)}</a>.${d.after ? ` Remixed from ${t(d.after.name)}${d.after.by ? ` by ${t(d.after.by)}` : ''}.` : ''}</p>${d.by.tip ? `
      <p class="tip">${a(d.by.tip, `Buy ${d.by.name} a coffee`)}</p>` : ''}${d.cause ? `
      <p class="cause">Asks you to support ${a(d.cause.link, d.cause.name)}.</p>` : ''}${d.making?.text ? `
      <p class="from">${t(d.making.text)}</p>` : ''}</div>
    <div class="more"><h2>Try something else on</h2>${next.map(n => `
      <div class="hang"><a class="face" href="wear/${n.id}/"><img src="${face(n)}" alt="" loading="lazy"></a><a href="wear/${n.id}/"><b>${t(n.name)}</b></a></div>`).join('')}</div>
</div></main>
<footer data-wear="quiet-page"><p>Unofficial: Dress Code is not made or endorsed by Anthropic, OpenAI or Google. It adds styling and pictures, and collects nothing.</p></footer>
<script type="module" src="site/share.js"></script>
</html>
`;
}

// one person, and everything of theirs. The newest theme they sent says who they are now
const makers = new Map();
for (const d of all) { const k = maker(d.by); makers.set(k, [...(makers.get(k) ?? []), d]); }
function person(k, theirs) {
  const by = theirs.toSorted((x, y) => (y.added ?? '').localeCompare(x.added ?? ''))[0].by, one = theirs.length === 1, title = `${by.name} on Dress Code`, line = by.about || `${one ? 'A theme' : `${theirs.length} themes`} for Claude, ChatGPT and Gemini by ${by.name}.`;
  const links = [by.link, by.also].filter((l, i, all) => /^https:\/\//.test(l ?? '') && all.indexOf(l) === i);
  return `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<base href="../../">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${t(title)}</title>
<meta name="description" content="${t(line)}">
<link rel="canonical" href="${HOME}by/${k}/">
<meta property="og:type" content="profile">
<meta property="og:site_name" content="Dress Code">
<meta property="og:url" content="${HOME}by/${k}/">
<meta property="og:title" content="${t(title)}">
<meta property="og:description" content="${t(line)}">
<meta property="og:image" content="${HOME}${face(theirs[0])}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="icons/48.png">
<link rel="stylesheet" href="site/style.css"><link rel="stylesheet" href="site/wall.css"><link rel="stylesheet" href="site/maker.css">
<body class="wall">
<header><a class="mark" href="index.html"><img src="icons/128.png" alt="" width="30" height="30">Dress Code</a>
  <nav aria-label="Page"><a href="gallery.html">Gallery</a><a href="make.html">Make a theme</a></nav></header>
<div class="who"><h1>${t(by.name)}</h1>
  <div>${by.about ? `<p class="about-them">${t(by.about)}</p>` : ''}
    <p class="ways">${links.map(l => a(l, site(l))).join('')}<button type="button" class="show" data-show="by/${k}/" data-title="${t(title)}">Share this page</button></p>${by.tip ? `
    <p><a class="door" href="${t(by.tip)}">Buy ${t(by.name)} a coffee</a></p>` : ''}</div></div>
<main class="theirs${one ? ' one-of' : ''}">${theirs.map(d => `
  <article class="hang"><a class="face" href="wear/${d.id}/"><img src="${face(d)}" alt="A chat wearing ${t(d.name)}" width="1200" height="630" loading="lazy"></a>
    <div class="label"><h2><a href="wear/${d.id}/">${t(d.name)}</a></h2>${d.line ? `<p class="line">${t(d.line)}</p>` : ''}
      ${d.source.slice(0, 2).map(s => `<p class="from">${s.own ? 'Made from ' : 'After '}${t(s.artist)}, ${s.link ? a(s.link, s.title) : `<i>${t(s.title)}</i>`}${s.year ? `, ${t(s.year)}` : ''}.</p>`).join('')}</div></article>`).join('')}
</main>
<footer><p>Anyone can have a page like this. <a href="make.html">Make a theme</a>, share it, and yours is ready. Tips go straight to the maker. Unofficial: Dress Code is not made or endorsed by Anthropic, OpenAI or Google.</p></footer>
<script type="module" src="site/share.js"></script>
</html>
`;
}
await rm(new URL('by/', root), { recursive: true, force: true });
for (const [k, theirs] of makers) { const dir = new URL(`by/${k}/`, root); await mkdir(dir, { recursive: true }); await writeFile(new URL('index.html', dir), person(k, theirs)); }
for (const [i, d] of all.entries()) { const dir = new URL(`wear/${d.id}/`, root); await mkdir(dir, { recursive: true }); await writeFile(new URL('index.html', dir), page(d, i)); }
await writeFile(new URL('sitemap.xml', root), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${['', 'gallery.html', 'make.html', 'privacy.html', ...all.map(d => `wear/${d.id}/`), ...[...makers.keys()].map(k => `by/${k}/`)].map(p => `<url><loc>${HOME}${p}</loc></url>`).join('\n')}\n</urlset>\n`);
console.log(makers.size, 'makers,', all.length, 'pages,', all.filter(d => face(d).startsWith('wear/')).length, 'with their own picture');
