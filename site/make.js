// The theme maker. Everything happens in your browser: pictures are resized here, colors are mixed here, and the file is saved from here.
import { check, css, slug, tones, mix, readable, isDark, FONTS, PLACES, LIVES, FORM } from '../dress.js';
// The same page works on the website and inside the extension. Inside the extension it can put the theme straight on Claude.
const app = globalThis.chrome?.runtime?.id && chrome.storage ? await import('../wear.js') : null;

const $ = s => document.querySelector(s), stage = $('#stage iframe').contentWindow;
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const ROOT = new URL('..', import.meta.url);

// The chat on the right is a whole window, drawn smaller, so you see the margins your theme will really have.
const fit = () => { const b = $('#stage').getBoundingClientRect(), w = Math.max(b.width, b.width < 600 ? 0 : 1380), k = b.width / w; Object.assign($('#stage iframe').style, { width: w + 'px', height: b.height / k + 'px', transform: `scale(${k})` }); };
// measured again whenever the room for it changes: an older Safari is still deciding when the page first asks
if ('ResizeObserver' in window) new ResizeObserver(() => fit()).observe($('#stage'));
fit(); addEventListener('resize', fit);

// what is on the bench
const now = { image: null, busy: null, busyData: null, place: 'page', life: 'still', size: .6, strength: 1, x: 50, y: 50, cut: false, quiet: true, font: 'charter', colors: null, after: null, picks: [], turn: 0, already: false, id: null, unsaved: false };

/* ---- color: work out a room from a picture ---- */
const toLab = ([r, g, b]) => { const l = v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; [r, g, b] = [l(r), l(g), l(b)];
  const L = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b), M = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b), S = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b);
  return [.2104542553 * L + .793617785 * M - .0040720468 * S, 1.9779984951 * L - 2.428592205 * M + .4505937099 * S, .0259040371 * L + .7827717662 * M - .808675766 * S]; };
const toHex = (L, C, h) => { const a = C * Math.cos(h), b = C * Math.sin(h), l = (L + .3963377774 * a + .2158037573 * b) ** 3, m = (L - .1055613458 * a - .0638541728 * b) ** 3, s = (L - .0894841775 * a - 1.291485548 * b) ** 3;
  const g = v => Math.round(255 * Math.min(1, Math.max(0, v <= .0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - .055)));
  return '#' + [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s].map(v => g(v).toString(16).padStart(2, '0')).join(''); };
function paints(image) { // the seven colors that cover the most of it
  const c = new OffscreenCanvas(56, 56), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(image, 0, 0, 56, 56);
  const d = x.getImageData(0, 0, 56, 56).data, px = []; for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 128) px.push(toLab([d[i], d[i + 1], d[i + 2]]));
  if (!px.length) return [];
  px.sort((a, b) => a[0] - b[0]); let mid = Array.from({ length: 7 }, (_, i) => px[Math.floor((i + .5) / 7 * px.length)].slice()), bag;
  for (let r = 0; r < 12; r++) { bag = mid.map(() => [0, 0, 0, 0]);
    for (const p of px) { let best = 0, near = 9; mid.forEach((m, i) => { const q = (p[0] - m[0]) ** 2 + 2.4 * ((p[1] - m[1]) ** 2 + (p[2] - m[2]) ** 2); if (q < near) near = q, best = i; }); const g = bag[best]; g[0] += p[0]; g[1] += p[1]; g[2] += p[2]; g[3]++; }
    mid = bag.map((g, i) => g[3] ? [g[0] / g[3], g[1] / g[3], g[2] / g[3]] : mid[i]); }
  return mid.map((m, i) => ({ L: m[0], C: Math.hypot(m[1], m[2]), h: Math.atan2(m[2], m[1]), n: bag[i][3] / px.length })).filter(p => p.n > .008);
}
function mixRoom(dark) {
  const p = now.picks; if (!p.length) return;
  const by = [...p].sort((a, b) => dark ? a.L - b.L : b.L - a.L), t = now.turn, room = by[t % Math.min(3, by.length)], ink = by.at(-1);
  const bold = [...p].sort((a, b) => b.C * (b.n + .06) ** .3 - a.C * (a.n + .06) ** .3)[Math.floor(t / 3) % Math.min(3, p.length)];
  const page = dark ? toHex(Math.min(.30, Math.max(.21, room.L)), Math.min(.035, room.C * .8), room.h) : toHex(Math.min(.90, Math.max(.82, room.L)), Math.min(.03, room.C * .7), room.h);
  now.colors = dark ? { page, text: readable(toHex(.89, .018, ink.h), page, 9), quiet: readable(toHex(.71, .02, ink.h), page, 5), accent: readable(toHex(Math.max(.72, bold.L), Math.min(.13, Math.max(.06, bold.C)), bold.h), page, 5) }
    : { page, text: readable(toHex(.24, .02, ink.h), page, 10), quiet: readable(toHex(.45, .025, ink.h), page, 5), accent: readable(toHex(Math.min(.44, bold.L), Math.min(.13, Math.max(.06, bold.C)), bold.h), page, 5) };
}

/* ---- pictures ---- */
const load = async src => { const b = src instanceof Blob ? src : await (await fetch(src)).blob(); return createImageBitmap(b); };
function draw(image, most, cut) {
  const k = Math.min(1, most / Math.max(image.width, image.height)), w = Math.round(image.width * k), h = Math.round(image.height * k), c = el('canvas', { width: w, height: h }), x = c.getContext('2d', { willReadFrequently: true });
  x.imageSmoothingQuality = 'high'; x.drawImage(image, 0, 0, w, h); if (!cut) return c;
  // the paper is whatever color runs round the edge. What isn't paper stays, with the paper taken out of its color
  const d = x.getImageData(0, 0, w, h), p = d.data, edge = [[], [], []], m = Math.max(2, Math.round(Math.min(w, h) * .02));
  for (let y = 0; y < h; y += 2) for (let q = 0; q < w; q += 2) if (y < m || q < m || y >= h - m || q >= w - m) { const i = (y * w + q) * 4; for (let n = 0; n < 3; n++) edge[n].push(p[i + n]); }
  const paper = edge.map(e => e.sort((a, b) => a - b)[Math.floor(e.length * .55)]);
  for (let i = 0; i < p.length; i += 4) { const far = Math.max(...paper.map((v, n) => Math.abs(p[i + n] - v))), a = Math.min(1, Math.max(0, (far - 14) / 78)) ** .8;
    if (a > 0) for (let n = 0; n < 3; n++) p[i + n] = Math.min(255, Math.max(0, (p[i + n] - paper[n] * (1 - a)) / a)); p[i + 3] = Math.round(p[i + 3] * a); }
  x.putImageData(d, 0, 0); return c;
}
const pack = c => new Promise(done => c.toBlob(b => { const r = new FileReader(); r.onload = () => done({ data: r.result, w: c.width, h: c.height }); r.readAsDataURL(b); }, 'image/webp', .82));

let packed = {}, wanted = 0;
async function repack() { // picture work is slow, so only the last request counts
  const me = ++wanted; if (!now.image) { packed = {}; return; }
  const cut = now.cut && !now.already; // a theme you opened may have had its paper taken away before
  const scene = await pack(draw(now.image, now.place === 'page' || now.place === 'bottom' ? 1600 : 1100, cut)), busy = now.busy ? await pack(draw(now.busy, 1100, now.cut)) : now.busyData, thumb = await pack(draw(now.image, 360, cut));
  if (me === wanted) { packed = { scene, busy, thumb }; show(); }
}

/* ---- you. Kept in this browser, so the next theme already knows who made it ---- */
const ME = [['#by', 'name'], ['#about', 'about'], ['#bylink', 'link'], ['#also', 'also'], ['#tip', 'tip']];
try { const me = JSON.parse(localStorage.getItem('me') ?? '{}'); for (const [id, k] of ME) if (typeof me[k] === 'string') $(id).value = me[k]; } catch { /* a private window */ }
for (const [id] of ME) $(id).addEventListener('change', () => { try { localStorage.setItem('me', JSON.stringify(Object.fromEntries(ME.map(([i, k]) => [k, $(i).value.trim()])))); } catch { /* fine */ } });

/* ---- the theme, as it stands ---- */
const val = id => $(id).value.trim();
// 'try' is the chat on the right, 'wear' is for you, 'share' has to have a finished label
function dress(why) {
  const share = why === 'share', own = $('#ownart').checked;
  return { dress: 1, name: val('#name') || (share ? '' : val('#s-title').slice(0, 40) || 'My theme'), line: val('#line'), by: { name: val('#by') || (share ? '' : 'you'), ...(why === 'try' ? {} : { link: val('#bylink'), also: val('#also'), tip: val('#tip'), about: val('#about') }) }, colors: now.colors, font: now.font, thumb: packed.thumb, private: !share && !ready(),
    scene: packed.scene ? { picture: packed.scene, busy: packed.busy ?? null, place: now.place, life: now.life, size: now.size, strength: now.strength, x: now.x, y: now.y, quiet: now.quiet, cut: now.cut } : null,
    source: packed.scene && why !== 'try' ? [{ title: val('#s-title'), artist: own ? val('#by') : val('#s-artist'), year: val('#s-year'), keeper: own ? '' : val('#s-keeper'), link: own ? '' : val('#s-link'), own }] : [],
    cause: why !== 'try' && val('#c-name') && val('#c-link') ? { name: val('#c-name'), link: val('#c-link') } : null, making: val('#making') ? { text: val('#making') } : null, after: now.after };
}
// what the label still needs before a theme can be shared
const gaps = () => [!$('#ownart').checked && !val('#s-artist') && ['#s-artist', 'who made the picture'], !val('#s-title') && ['#s-title', 'what the picture is called'], !$('#ownart').checked && !val('#s-link') && ['#s-link', 'a link to the original'], !val('#name') && ['#name', 'a name for your theme'], !val('#by') && ['#by', 'your name']].filter(Boolean);
const ready = () => !gaps().length;
const say = (text, bad) => { $('#said').textContent = text; $('#said').className = bad ? 'bad' : ''; };
function show() {
  if (!now.colors) return;
  const t = tones(now.colors), b = document.body.style;
  for (const [k, v] of Object.entries({ page: t.page, ink: t.bright, text: t.text, soft: t.quiet, mark: t.head, line: t.line, face: FONTS[now.font][1] })) b.setProperty('--' + k, v);
  b.colorScheme = isDark(t.page) ? 'dark' : 'light';
  for (const [id, k] of [['#page', 'page'], ['#text', 'text'], ['#quietc', 'quiet'], ['#accent', 'accent']]) $(id).value = now.colors[k];
  try { stage.postMessage({ css: css(check({ ...dress('try'), private: true })) }, '*'); say(''); } catch (e) { say(e.message, true); }
}
function settle() { // make the controls match the theme
  for (const k of ['size', 'strength']) $('#' + k).value = now[k];
  for (const k of ['cut', 'quiet']) $('#' + k).checked = now[k];
  for (const k of ['place', 'life', 'font']) { const r = $(`#${k} [value=${now[k]}]`); if (r) r.checked = true; }
  if (now.colors) $(`#mode [value=${isDark(now.colors.page) ? 'dark' : 'light'}]`).checked = true;
  const f = $('#focus'), whole = now.place === 'left' || now.place === 'right'; f.hidden = $('#focusnote').hidden = !now.image || whole;
  Object.assign(f.querySelector('i').style, { left: now.x + '%', top: now.y + '%' }); f.setAttribute('aria-valuenow', Math.round(now.x)); f.setAttribute('aria-valuetext', `${Math.round(now.x)}% across, ${Math.round(now.y)}% down`);
  $('#size').closest('label').hidden = now.place === 'page'; $('#nobusy').hidden = !(now.busy || now.busyData);
  for (const id of ['#s-artist', '#s-link', '#s-keeper']) $(id).disabled = $('#ownart').checked;
}
async function use(image, src, tryOn = {}) {
  now.image = image; now.busy = now.busyData = null; now.picks = paints(image); now.turn = 0; Object.assign(now, { place: 'page', life: 'still', size: .6, strength: 1, x: 50, y: 50, cut: false, already: false }, tryOn);
  $('#focus img').src = src; mixRoom(tryOn.dark ?? now.picks.reduce((s, p) => s + p.L * p.n, 0) < .55); settle(); await repack();
}

/* ---- the shelf ---- */
const shelf = await (await fetch(new URL('site/shelf/shelf.json', ROOT))).json();
for (const s of shelf) $('#shelf').append(el('label', { title: `${s.artist}, ${s.title}, ${s.year}` }, el('input', { type: 'radio', name: 'shelf', value: s.id }), el('img', { src: new URL(`site/shelf/${s.id}-s.webp`, ROOT), alt: `${s.title}, by ${s.artist}` })));
async function take(id) {
  const s = shelf.find(q => q.id === id), src = new URL(`site/shelf/${s.id}.webp`, ROOT);
  $('#ownart').checked = false; for (const k of ['artist', 'title', 'year', 'keeper', 'link']) $('#s-' + k).value = s[k];
  now.after = null; await use(await load(src), src, s.try); now.unsaved = false;
}
$('#shelf').addEventListener('change', e => take(e.target.value));

for (const [id, set] of [['place', PLACES], ['life', LIVES]]) for (const [k, v] of Object.entries(set)) $('#' + id).append(el('label', {}, el('input', { type: 'radio', name: id, value: k }), el('span', {}, v)));
for (const [k, [name, stack]] of Object.entries(FONTS)) { const s = el('span', {}, name); s.style.fontFamily = stack; $('#font').append(el('label', {}, el('input', { type: 'radio', name: 'font', value: k }), s)); }

$('#place').addEventListener('change', e => { now.place = e.target.value; settle(); repack(); });
$('#life').addEventListener('change', e => { now.life = e.target.value; show(); });
$('#font').addEventListener('change', e => { now.font = e.target.value; show(); });
$('#mode').addEventListener('change', e => { now.turn = 0; mixRoom(e.target.value === 'dark'); show(); });
$('#again').addEventListener('click', () => { now.turn++; mixRoom($('#mode [value=dark]').checked); show(); });
for (const k of ['size', 'strength']) $('#' + k).addEventListener('input', e => { now[k] = +e.target.value; show(); });
$('#cut').addEventListener('change', e => { now.cut = e.target.checked; repack(); });
$('#quiet').addEventListener('change', e => { now.quiet = e.target.checked; show(); });
$('#ownart').addEventListener('change', settle);
for (const [id, k] of [['#page', 'page'], ['#text', 'text'], ['#quietc', 'quiet'], ['#accent', 'accent']]) $(id).addEventListener('input', e => { now.colors = { ...now.colors, [k]: e.target.value }; show(); });
const focus = $('#focus'), point = e => { const b = focus.getBoundingClientRect(); now.x = Math.min(100, Math.max(0, (e.clientX - b.left) / b.width * 100)); now.y = Math.min(100, Math.max(0, (e.clientY - b.top) / b.height * 100)); settle(); show(); };
focus.addEventListener('pointerdown', e => { focus.setPointerCapture(e.pointerId); point(e); }); focus.addEventListener('pointermove', e => { if (focus.hasPointerCapture(e.pointerId)) point(e); });
focus.addEventListener('keydown', e => { const m = { ArrowLeft: [-4, 0], ArrowRight: [4, 0], ArrowUp: [0, -4], ArrowDown: [0, 4] }[e.key]; if (!m) return; e.preventDefault(); now.x = Math.min(100, Math.max(0, now.x + m[0])); now.y = Math.min(100, Math.max(0, now.y + m[1])); settle(); show(); });
document.querySelector('.show').addEventListener('change', e => stage.postMessage({ show: e.target.value }, '*'));

async function mineFrom(file) {
  if (!file) return;
  let image; try { image = await load(file); } catch { say('That file isn’t a picture this browser can open.', true); return; }
  for (const r of document.querySelectorAll('#shelf input')) r.checked = false;
  for (const k of ['artist', 'title', 'year', 'keeper', 'link']) $('#s-' + k).value = ''; now.after = null;
  await use(image, URL.createObjectURL(file));
}
$('#own').addEventListener('change', e => mineFrom(e.target.files[0]));
$('#busy').addEventListener('change', async e => { try { now.busy = await load(e.target.files[0]); } catch { say('That file isn’t a picture this browser can open.', true); return; } settle(); repack(); });
$('#nobusy').addEventListener('click', () => { now.busy = now.busyData = null; settle(); repack(); });
addEventListener('dragover', e => e.preventDefault());
addEventListener('drop', e => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) now.unsaved = true; if (f) f.type.startsWith('image/') ? mineFrom(f) : openDress(f); });

/* ---- open one, to change it or remix it ---- */
async function openDress(file, remix) {
  let d; try { d = check(JSON.parse(await file.text())); } catch (e) { say(e instanceof SyntaxError ? 'That isn’t a Dress Code theme file.' : e.message, true); return; }
  for (const r of document.querySelectorAll('#shelf input')) r.checked = false;
  const s = d.scene, o = d.source[0] ?? {};
  if (s) { now.image = await load(await (await fetch(s.picture.data)).blob()); now.busy = null; now.busyData = s.busy; now.picks = paints(now.image); $('#focus img').src = s.picture.data; for (const k of ['place', 'life', 'size', 'strength', 'x', 'y', 'quiet', 'cut']) now[k] = s[k]; now.already = s.cut; packed = { scene: s.picture, busy: s.busy, thumb: d.thumb ?? s.picture }; }
  now.colors = d.colors; now.font = d.font; now.after = remix ? { name: d.name, by: d.by.name } : d.after;
  $('#ownart').checked = !!o.own; for (const k of ['artist', 'title', 'year', 'keeper', 'link']) $('#s-' + k).value = o[k] ?? '';
  $('#name').value = remix ? '' : d.name; $('#line').value = remix ? '' : d.line; if (!remix) for (const [id, k] of ME) if (d.by[k]) $(id).value = k === 'name' && d.by.name === 'you' ? '' : d.by[k]; $('#making').value = d.making?.text ?? ''; $('#c-name').value = d.cause?.name ?? ''; $('#c-link').value = d.cause?.link ?? '';
  settle(); show(); if (remix) say(`Remixing ${d.name} by ${d.by.name}. Their name stays on the label.`);
}
$('#open').addEventListener('change', e => { if (e.target.files[0]) openDress(e.target.files[0]); });

/* ---- what you can do with it ---- */
const busyStill = () => !packed.scene && now.image && (say('Still working on the picture. Try again in a second.', true), true);
function save(d) {
  const a = el('a', { href: URL.createObjectURL(new Blob([JSON.stringify(d)], { type: 'application/json' })), download: slug(d.name) + '.json' });
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1e4); now.unsaved = false; return a.download;
}
const orSay = f => async () => { try { await f(); } catch (e) { say(e.message, true); } };
$('#save').addEventListener('click', orSay(() => { if (busyStill()) return; const f = save(check(dress('wear'))); say(app ? `Saved as ${f}.` : `Saved as ${f}. To wear it, open the gallery in Dress Code and click Add a theme file.`); }));
$('#wear').addEventListener('click', orSay(async () => {
  if (busyStill()) return;
  now.id = await app.keep(JSON.stringify(dress('wear')), now.id ?? 'my-' + Date.now().toString(36));
  await app.wear({ theme: now.id }); now.unsaved = false; $('#see').hidden = false; $('#wear').textContent = 'Update it'; say('It’s on. Keep changing things and press Update it.');
}));
$('#see').addEventListener('click', orSay(() => app.showOn('claude')));
$('#share').addEventListener('click', orSay(async () => {
  if (busyStill()) return;
  for (const l of document.querySelectorAll('.missing')) l.classList.remove('missing');
  const need = gaps();
  if (need.length) {
    for (const [id] of need) $(id).closest('.line').classList.add('missing');
    const list = need.map(n => n[1]); say(`Before you share it, the label needs ${list.length > 1 ? list.slice(0, -1).join(', ') + ' and ' + list.at(-1) : list[0]}.`, true);
    $(need[0][0]).focus({ preventScroll: true }); $(need[0][0]).closest('.line').scrollIntoView({ block: 'center', behavior: 'smooth' }); return;
  }
  const d = check(dress('share')); if (app && now.id) await app.keep(JSON.stringify(d), now.id);
  $('#filename').textContent = save(d); $('#form').href = `${FORM}&title=${encodeURIComponent('Theme: ' + d.name)}`; say(''); $('#send').showModal();
}));
$('#back').addEventListener('click', () => $('#send').close());
$('#tools').addEventListener('submit', e => e.preventDefault());
$('#tools').addEventListener('input', e => { now.unsaved = true; e.target.closest('.missing')?.classList.remove('missing'); });
addEventListener('beforeunload', e => { if (now.unsaved) e.preventDefault(); });
if (app) { $('#wear').hidden = false; $('#tools footer').className = 'app'; $('#gallery').href = 'panel.html'; $('.mark').href = 'welcome.html'; }

// wait for the stand-in chat, then put something on the bench
const ask = new URLSearchParams(location.search), from = ask.get('from'), edit = ask.get('mine');
const getDress = async id => { const r = await fetch(new URL(`gallery/${id}.json`, ROOT)).catch(() => null); return r?.ok ? r : fetch(`${app.HOME}gallery/${id}.json`); };
const begin = async () => {
  const kept = app && edit && (await app.mine())[edit];
  if (kept) { await openDress(new Blob([JSON.stringify(kept)])); now.id = edit; $('#wear').textContent = 'Update it'; if (ask.has('share')) $('#share').click(); }
  else if (from && /^[a-z0-9-]+$/.test(from)) await openDress(await getDress(from), true);
  else { $('#shelf input').checked = true; await take(shelf[0].id); } document.body.dataset.ready = 'yes'; };
let begun; addEventListener('message', m => { if (m.source === stage && m.data?.dressCode === 'ready' && !begun) { begun = true; begin(); } });
stage.postMessage({ hello: 1 }, '*');
