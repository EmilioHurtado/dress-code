// A dress is one file with a theme in it: colors, a font, a picture or two, and who to thank.
// It holds no code. This file is the only thing that turns a dress into styling, and it builds every rule itself,
// so a dress from a stranger can change how the page looks and nothing else. It can't hide a button, reach another site or read a word.
// The website and the extension both use it, so what you try on is what you get.

export const FONTS = {
  charter: ['Charter', 'Charter,"Bitstream Charter",Georgia,Cambria,serif'],
  iowan: ['Iowan Old Style', '"Iowan Old Style","Palatino Linotype",Palatino,"URW Palladio L",Georgia,serif'],
  baskerville: ['Baskerville', 'Baskerville,"Baskerville Old Face","Hoefler Text",Garamond,Georgia,serif'],
  avenir: ['Avenir Next', '"Avenir Next",Avenir,"Segoe UI","Nunito Sans",system-ui,sans-serif'],
  optima: ['Optima', 'Optima,Candara,"Noto Sans",source-sans-pro,sans-serif'],
  typewriter: ['American Typewriter', '"American Typewriter","Courier Prime","Courier New",Courier,serif'],
};
export const PLACES = { page: 'Behind everything', bottom: 'Along the bottom', right: 'On the right', left: 'On the left' };
export const LIVES = { still: 'Stays still', breathe: 'Breathes', sway: 'Sways', drift: 'Drifts' };
export const LIMIT = 6e6; // characters. Bigger than this is slow to put on.

const fail = why => { throw new Error(why); };
const words = (v, max, what, needed) => {
  if (v == null || v === '') return needed ? fail(`It needs ${what}.`) : '';
  if (typeof v !== 'string') fail(`${what} should be words.`);
  const s = v.replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]+/g, ' ').trim();
  return s.length > max ? fail(`Keep ${what} under ${max} letters.`) : s;
};
const link = (v, what, needed) => {
  if (v == null || v === '') return needed ? fail(`It needs ${what}.`) : '';
  let u; try { u = new URL(v); } catch { fail(`${what} isn’t a web address.`); }
  return u.protocol === 'https:' && !u.username && !u.password ? u.href : fail(`${what} should start with https://`);
};
// A tip goes straight to the maker, on a site people know. Anything else has to wait outside.
const TIPS = ['buymeacoffee.com', 'ko-fi.com', 'patreon.com', 'liberapay.com', 'opencollective.com', 'github.com/sponsors', 'paypal.me', 'paypal.com/paypalme'];
const tip = v => {
  const u = link(v, 'Your tip link'); if (!u) return '';
  const at = u.replace(/^https:\/\/(www\.)?/i, '').toLowerCase();
  return TIPS.some(t => at.startsWith(t + '/') && at.length > t.length + 1) ? u : fail('Your tip link should be a page of yours on Buy Me a Coffee, Ko-fi, Patreon, Liberapay, Open Collective, GitHub Sponsors or PayPal.Me.');
};
const color = (v, what) => /^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : fail(`${what} should be a color like #263234.`);
const number = (v, lo, hi, or) => typeof v === 'number' && isFinite(v) ? Math.min(hi, Math.max(lo, v)) : or;
const oneOf = (v, set, or) => Object.hasOwn(set, v) ? v : or;
const picture = (p, what) => {
  if (!p) return null;
  if (typeof p.data !== 'string' || !/^data:image\/(webp|png|jpeg|avif);base64,[A-Za-z0-9+/]+=*$/.test(p.data)) fail(`${what} should be a picture inside the file.`);
  return { data: p.data, w: number(p.w, 1, 9000, 0) || fail(`${what} is missing its size.`), h: number(p.h, 1, 9000, 0) || fail(`${what} is missing its size.`) };
};

/* color sums */
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
export const hex = c => '#' + c.map(v => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')).join('');
export const mix = (a, b, t) => hex(rgb(a).map((v, i) => v + (rgb(b)[i] - v) * t));
export const light = h => rgb(h).map(v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((s, v, i) => s + v * [.2126, .7152, .0722][i], 0);
export const contrast = (a, b) => { const [x, y] = [light(a), light(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
export const isDark = page => light(page) < .2;
// push a color away from the page until it can be read there
export const readable = (c, page, need) => { const far = isDark(page) ? '#ffffff' : '#000000'; for (let t = 0; t <= 1; t += .04) { const m = mix(c, far, t); if (contrast(m, page) >= need) return m; } return far; };

// Reads a dress and hands back a clean copy, or says in plain words what is wrong with it.
export function check(raw) {
  if (!raw || typeof raw !== 'object' || raw.dress !== 1) fail('This isn’t a Dress Code theme file.');
  const c = raw.colors ?? {}, s = raw.scene;
  const colors = { page: color(c.page, 'The page'), text: color(c.text, 'The text'), quiet: color(c.quiet, 'The small print'), accent: color(c.accent, 'The accent') };
  if (contrast(colors.text, colors.page) < 5.5) fail('The words are too hard to read on that page. Make the text or the page a little stronger.');
  if (contrast(colors.quiet, colors.page) < 3.2) fail('The small print is too faint to read on that page.');
  const scene = s?.picture ? {
    picture: picture(s.picture, 'The picture'), busy: picture(s.busy, 'The second picture'),
    place: oneOf(s.place, PLACES, 'page'), life: oneOf(s.life, LIVES, 'still'),
    size: number(s.size, .2, 1, .6), strength: number(s.strength, .1, 1, 1), x: number(s.x, 0, 100, 50), y: number(s.y, 0, 100, 50), quiet: s.quiet !== false, cut: s.cut === true,
  } : null;
  // one you made for yourself can leave its label for later. It can't be shared until the label is done
  const own = raw.private === true;
  const source = (Array.isArray(raw.source) ? raw.source : []).slice(0, 4).filter(o => !own || (o?.title && o?.artist && (o.link || o.own === true))).map(o => ({
    title: words(o?.title, 140, 'the name of the original', true), artist: words(o?.artist, 90, 'the artist of the original', true),
    year: words(o?.year, 30, 'the year'), keeper: words(o?.keeper, 90, 'who keeps the original'),
    link: link(o?.link, 'The link to the original', !o?.own), own: o?.own === true,
  }));
  if (scene && !source.length && !own) fail('Say where the picture is from. Every dress names its original.');
  return {
    dress: 1, ...(own ? { private: true } : {}), thumb: raw.thumb ? picture(raw.thumb, 'The small picture') : null, name: words(raw.name, 40, 'a name', true), line: words(raw.line, 140, 'the line under the name'),
    by: {
      name: words(raw.by?.name, 60, 'who made it', true), link: link(raw.by?.link, 'Your link'), also: link(raw.by?.also, 'Your other link'), tip: tip(raw.by?.tip), about: words(raw.by?.about, 280, 'the words about you'),
      user: /^[a-z\d][a-z\d-]{0,38}$/i.test(raw.by?.user ?? '') ? raw.by.user : '', // their GitHub name, written in by GitHub when they send a theme
    },
    colors, font: oneOf(raw.font, FONTS, 'charter'), scene, source,
    cause: raw.cause?.name || raw.cause?.link ? { name: words(raw.cause.name, 90, 'the name of the cause', true), link: link(raw.cause.link, 'The link to the cause', true) } : null,
    making: raw.making?.text || raw.making?.link ? { text: words(raw.making.text, 1200, 'how it was made'), link: link(raw.making.link, 'The link to how it was made') } : null,
    after: raw.after?.name ? { name: words(raw.after.name, 40, 'what it was remixed from'), by: words(raw.after.by, 60, 'who made that') } : null,
  };
}

// The gallery's list holds the label and a small picture of each dress. It gets the same reading as the dress itself.
export const fromList = list => (Array.isArray(list) ? list : []).flatMap(t => {
  try { if (!/^[a-z0-9-]{1,60}$/.test(t.id)) return []; const d = check({ ...t, dress: 1, scene: t.scene && t.thumb ? { ...t.scene, picture: t.thumb } : null }); return [{ ...d, id: t.id, calm: t.calm === true, added: /^\d{4}-\d\d-\d\d$/.test(t.added) ? t.added : '' }]; } catch { return []; }
});

// The few colors, spread out to everything that needs one.
export function tones({ page, text, quiet, accent }) {
  const dark = isDark(page);
  return {
    page, panel: mix(page, text, dark ? .07 : .06), deep: dark ? mix(page, '#000000', .2) : mix(page, text, .11),
    bright: mix(text, dark ? '#ffffff' : '#000000', .45), text, quiet, line: mix(page, text, dark ? .24 : .3),
    head: readable(accent, page, 4.5), mark: readable(accent, page, 3),
  };
}

// a whole picture at the side melts into the page. One with its paper taken away stands by itself
const soft = side => ['-webkit-mask', 'mask'].map(m => `${m}:linear-gradient(to ${side},transparent,#000 58%),linear-gradient(transparent,#000 34%)${m === 'mask' ? ';mask-composite:intersect' : ';-webkit-mask-composite:source-in'}`).join(';');
const HOME = 'html:has(main[data-layout=home]:not([data-holds-transcript]))';
const BUSY = 'html:has(main[data-holds-transcript] #dock[data-busy=true]):not(:has(article[data-perf-row-streaming=true] .standard-markdown))';
const num = v => +v.toFixed(3);

// A dress in, one stylesheet out. It goes on after shared/colors.css, shared/page.css, shared/sign.css and shared/picture.css.
export function css(d) {
  const t = tones(d.colors), dark = isDark(t.page), font = FONTS[d.font][1], s = d.scene, out = [];
  out.push(`html[data-mode]{color-scheme:${dark ? 'dark' : 'light'};--dc-page:${t.page};--dc-panel:${t.panel};--dc-deep:${t.deep};--dc-q:${t.bright};--dc-a:${t.text};--dc-mute:${t.quiet};--dc-head:${t.head};--dc-mark:${t.mark};--dc-sheet:${t.panel};--dc-line:${t.line};--dc-code-tint:${t.deep};--dc-read:${font};--dc-show:${font}}`,
    'html[data-mode] body{background:var(--dc-page)!important}',
    `main span[style*="background-image"][style*="claude-ai/v2/assets"]{filter:grayscale(1) brightness(${dark ? 1.25 : .45})}`,
    '[data-greeting-line]{font-weight:400!important}',
    '#dock::before,main[data-layout=home]:not([data-holds-transcript]) #dock::after{background:none!important}',
    'main[data-holds-transcript] #dock#dock [data-cds-part=composer-card],fieldset[data-form=new] [data-cds-part=composer-card]{background:none!important;box-shadow:none!important}',
    'nav[aria-label=Sidebar]:not([data-closed],[data-cut-down],[data-cut-down] *){background:color-mix(in srgb,var(--dc-panel) 96%,transparent)!important}');
  const cover = 'main[data-holds-transcript] #dock::after{top:-30px!important;background:var(--dc-page)!important;-webkit-mask:linear-gradient(transparent,#000 34px),linear-gradient(90deg,transparent calc(50% - 410px),#000 calc(50% - 382px),#000 calc(50% + 382px),transparent calc(50% + 410px));-webkit-mask-composite:source-in;mask:linear-gradient(transparent,#000 34px) intersect,linear-gradient(90deg,transparent calc(50% - 410px),#000 calc(50% - 382px),#000 calc(50% + 382px),transparent calc(50% + 410px))}';
  if (!s) return out.concat(cover).join('\n');

  const wide = s.picture.w / s.picture.h, both = '#root::after,[data-stage]::after';
  out.push(`:root{--dc-one:url("${s.picture.data}")${s.busy ? `;--dc-two:url("${s.busy.data}")` : ''}}`,
    `html{--dc-seen:${s.quiet ? num(s.place === 'page' ? s.strength * .8 : s.strength * .75) : num(s.strength)};--dc-near:1}`,
    `${HOME}{--dc-seen:${num(s.strength)}}`, `${BUSY}{--dc-seen:${num(s.strength)};--dc-near:${s.place === 'bottom' ? 1 : 1.03}}`,
    `${both}{content:"";position:fixed;z-index:-8;pointer-events:none;background:var(--dc-one) ${num(s.x)}% ${num(s.y)}%/cover no-repeat;opacity:var(--dc-seen);scale:var(--dc-near);transition:opacity 1.2s,scale 6s cubic-bezier(.3,.1,.2,1),height 1.8s cubic-bezier(.4,0,.2,1),width .6s}`);
  // two pictures: the second one is there only while Claude thinks
  out.push(s.busy ? `[data-stage]::after{background-image:var(--dc-two);opacity:0}${BUSY} #root::after{opacity:0}${BUSY} [data-stage]::after{opacity:var(--dc-seen)}` : '[data-stage]::after{display:none}');

  if (s.place === 'page') out.push(`${both}{inset:0}`,
    `[data-stage]::before{content:"";position:fixed;z-index:-7;pointer-events:none;inset:0;background:linear-gradient(90deg,transparent calc(50% - 640px),color-mix(in srgb,var(--dc-page) 62%,transparent) calc(50% - 430px),var(--dc-page) calc(50% - 250px),var(--dc-page) calc(50% + 300px),color-mix(in srgb,var(--dc-page) 62%,transparent) calc(50% + 480px),transparent calc(50% + 690px));opacity:.9;transition:opacity 1.2s}`,
    `${HOME} [data-stage]::before{opacity:.62}`, `@media (max-width:1040px){[data-stage]::before{background:var(--dc-page)}}`, cover);
  if (s.place === 'left' || s.place === 'right') {
    const w = num(s.size * 46), side = s.place;
    out.push(`${both}{${side}:0;bottom:0;width:min(${w}vw,50vw - ${side === 'left' ? 350 : 402}px - var(--dc-side),${num(96 * wide)}vh);aspect-ratio:${num(wide)};background-size:100% 100%;transform-origin:${side} bottom${s.cut ? '' : `;${soft(side)}`}}`,
      `html{--dc-side:0px}html:has(nav[aria-label=Sidebar]:not([data-closed],[data-cut-down],[data-cut-down] *)){--dc-side:118px}`, side === 'left' ? `${both}{left:calc(52px + var(--dc-side)*1.6)}` : '', `${HOME} #root::after{width:min(${w}vw,${num(92 * wide)}vh)}`,
      `@media (max-width:1100px){html:has(main[data-holds-transcript]) :is(#root,[data-stage])::after{display:none}}:root:has([data-pane-split]) :is(#root,[data-stage])::after{display:none}`, cover);
  }
  if (s.place === 'bottom') out.push(`${both}{left:0;right:0;bottom:0;height:min(${num(s.size * 26 + 12)}vh,${num(100 / wide)}vw);transform-origin:50% 100%;-webkit-mask:linear-gradient(transparent,#000 34%);mask:linear-gradient(transparent,#000 34%)}`,
    `${HOME} #root::after,${BUSY} :is(#root,[data-stage])::after{height:min(${num(s.size * 50 + 14)}vh,${num(100 / wide)}vw)}`,
    `html{--dc-strip:min(${num(s.size * 26 + 12)}vh,${num(100 / wide)}vw)}`,
    // words fade out before they reach the picture, and the writing line stands on a little of the page
    'main[data-holds-transcript] #dock::after{top:-46px!important;background:linear-gradient(transparent,var(--dc-page) 50px,color-mix(in srgb,var(--dc-page) 78%,transparent))!important;-webkit-mask:linear-gradient(90deg,transparent calc(50% - 600px),#000 calc(50% - 340px),#000 calc(50% + 340px),transparent calc(50% + 600px));mask:linear-gradient(90deg,transparent calc(50% - 600px),#000 calc(50% - 340px),#000 calc(50% + 340px),transparent calc(50% + 600px))}');

  // on a phone the writing line is at the bottom of the home screen, so the picture stands above it and not under your words
  if (s.place !== 'page') out.push(`@media (max-width:639px){${HOME} #root::after{bottom:calc(var(--dc-desk,146px) + 22px)${s.place === 'bottom' ? ';-webkit-mask:linear-gradient(transparent,#000 34%,#000 78%,transparent);mask:linear-gradient(transparent,#000 34%,#000 78%,transparent)' : ''}}}`);

  // at the side there is no room for words and a picture on a phone. So it is bigger there, and shows while there is nothing to read
  if (s.place === 'left' || s.place === 'right') { const one = s.busy ? '[data-stage]::after' : '#root::after', size = `width:min(${num(s.size * 88 + 8)}vw,${num(42 * wide)}vh)`;
    out.push(`@media (max-width:639px){${HOME} #root::after{${size};left:${s.place === 'left' ? 0 : 'auto'}}${BUSY} ${one}{display:block;${size};left:${s.place === 'left' ? 0 : 'auto'};bottom:var(--dc-desk,146px);opacity:calc(var(--dc-seen)*var(--dc-room));animation:dc-room 1s linear both;animation-timeline:--dc-talk}}`); }

  if (s.place === 'bottom') { const one = s.busy ? '[data-stage]::after' : '#root::after', melt = 'linear-gradient(transparent,#000 34%,#000 78%,transparent)';
    out.push(`@media (max-width:1000px){main[data-holds-transcript] #dock::after{background:var(--dc-page)!important}}@media (max-width:639px){html:has(main[data-holds-transcript]) :is(#root,[data-stage])::after{opacity:0;bottom:var(--dc-desk,146px);-webkit-mask:${melt};mask:${melt}}${BUSY} ${one}{opacity:calc(var(--dc-seen)*var(--dc-room));animation:dc-room 1s linear both;animation-timeline:--dc-talk}}`); }

  // motion only when there is nothing to read, except breathing, which is slow enough to forget
  const alive = { breathe: ['dc-breathe 5.6s ease-in-out infinite alternate', '@keyframes dc-breathe{to{transform:scale(1.004,1.018)}}'], sway: ['dc-sway 7s ease-in-out infinite alternate', '@keyframes dc-sway{from{transform:rotate(-.7deg)}to{transform:rotate(.9deg)}}'], drift: ['dc-drift 70s ease-in-out infinite alternate', '@keyframes dc-drift{to{transform:scale(1.09) translate(-1.6%,-1%)}}'] }[s.life];
  if (alive) out.push(alive[1], s.life === 'breathe' ? `${both}{animation:${alive[0]};transform-origin:50% 100%}` : `${both}{animation:${alive[0]} paused}${HOME} #root::after,${BUSY} :is(#root,[data-stage])::after{animation-play-state:running}`);
  return out.join('\n');
}

// a name for the file, the gallery and the web address
export const slug = s => s.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50) || 'theme';

// Everyone who shares a theme gets a page with all of theirs on it: by/<this>/
export const WEB = 'https://emiliohurtado.github.io/dress-code/';
export const maker = by => by.user ? by.user.toLowerCase() : slug(by.name);
export const site = href => { const h = new URL(href).hostname.replace(/^www\./, ''); return { 'instagram.com': 'Instagram', 'github.com': 'GitHub', 'behance.net': 'Behance', 'dribbble.com': 'Dribbble', 'youtube.com': 'YouTube', 'tiktok.com': 'TikTok', 'x.com': 'X', 'bsky.app': 'Bluesky', 'etsy.com': 'Etsy', 'are.na': 'Are.na', 'artstation.com': 'ArtStation', 'deviantart.com': 'DeviantArt', 'codepen.io': 'CodePen' }[h] ?? h; };

// The label beside a picture: who made it, what it came from, who keeps that, and who it asks you to help.
// Built from elements, never from text, so nothing in a dress can turn into markup.
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter(k => k != null && k !== '')); return e; };
const go = (text, href) => !/^https:\/\//i.test(href) ? text : el('a', { href, target: '_blank', rel: 'noopener noreferrer' }, text);
export function label(d, { heading = 'h3', extra = [] } = {}) {
  // a theme that hangs in the gallery sends you to its maker's page. One that came in a file only knows their link
  const page = d.id && !d.id.startsWith('my-') ? WEB + `by/${maker(d.by)}/` : d.by.link, by = page ? go(d.by.name, page) : d.by.name;
  const from = d.source.map(s => el('p', { className: 'from' }, s.own ? 'Made from ' : 'After ', s.artist, ', ', s.link ? go(s.title, s.link) : el('i', {}, s.title), s.year ? `, ${s.year}` : '', '.', s.keeper ? ` ${s.keeper}.` : ''));
  if (d.private && !from.length) from.push(el('p', { className: 'from' }, 'Only you can see this one. Say where the picture is from when you want to share it.'));
  return el('div', { className: 'label' }, el(heading, {}, d.name), d.line ? el('p', { className: 'line' }, d.line) : null, ...from,
    el('p', { className: 'by' }, 'Theme by ', by, '.', ...(d.after ? [` Remixed from ${d.after.name}`, d.after.by ? ` by ${d.after.by}` : '', '.'] : [])),
    d.by.tip ? el('p', { className: 'tip' }, go(`Buy ${d.by.name} a coffee`, d.by.tip)) : null,
    d.cause ? el('p', { className: 'cause' }, 'Asks you to support ', go(d.cause.name, d.cause.link), '.') : null,
    d.making?.text ? el('details', {}, el('summary', {}, 'How it was made'), el('p', {}, d.making.text, d.making.link ? ' ' : '', d.making.link ? go('See the steps', d.making.link) : '')) : null, ...extra);
}
// A small picture of a dress, for when there is no photo of it yet.
export function mini(d) {
  const t = d.tones ?? tones(d.colors), s = d.scene, p = d.thumb?.data ?? s?.picture?.data, box = el('div', { className: 'mini' });
  box.style.cssText = `background:${t.page};color:${t.bright};font-family:${FONTS[d.font][1]}`;
  if (p && s) { const i = el('i'); i.style.cssText = `background:url("${p}") ${s.x}% ${s.y}%/${s.place === 'left' || s.place === 'right' ? 'contain' : 'cover'} no-repeat;opacity:${s.strength};` + { page: 'inset:0', bottom: 'inset:38% 0 0;-webkit-mask:linear-gradient(transparent,#000 34%);mask:linear-gradient(transparent,#000 34%)', left: 'inset:12% auto 0 0;width:34%', right: 'inset:12% 0 0 auto;width:34%' }[s.place] + ((s.place === 'left' || s.place === 'right') && !s.cut ? ';' + soft(s.place) : ''); box.append(i); }
  const h = el('b', {}, 'Good evening'), l = el('u'); l.style.background = t.line; if (s?.place === 'right') l.style.right = '42%'; if (s?.place === 'left') h.style.left = l.style.left = '40%'; box.append(h, l); return box;
}

// where a finished theme goes
export const FORM = 'https://github.com/EmilioHurtado/dress-code/issues/new?template=theme.yml';

export const SHARED = ['shared/colors.css', 'shared/page.css', 'shared/sign.css', 'shared/picture.css'];
