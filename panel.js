// The gallery, beside your chat. Click a picture and the page next to it changes.
import { themes, saved, mine, wear, keep, drop, refresh, copyPage, HOME } from './wear.js';
import { label, mini, fromList, LIMIT } from './dress.js';

const $ = s => document.querySelector(s), el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const say = t => { $('#said').textContent = t; };
const acts = (...a) => el('div', { className: 'acts' }, ...a), act = (text, onclick) => el('button', { type: 'button', onclick }, text), link = (text, href) => el('a', { href, target: '_blank' }, text);

const tell = id => act('Show someone', e => copyPage(id, e.target)); // copies a link to the theme's own page

// what people have hung lately. The list comes from the project's own page, and a copy came with the extension in case that is out of reach
let base = HOME;
async function sent() {
  try { const r = await fetch(HOME + 'gallery/index.json', { cache: 'no-cache', signal: AbortSignal.timeout(6000) }); if (r.ok) return fromList(await r.json()); } catch { /* use the copy */ }
  base = chrome.runtime.getURL(''); try { return fromList(await (await fetch(base + 'gallery/index.json')).json()); } catch { return []; }
}
const ours = await themes(), list = await sent();

async function put(id) { await wear({ theme: id }); await room(); say(await refresh() ? 'It’s on.' : 'It’s on. Open Claude, or refresh it, to see it.'); }
async function fetchDress(t) { say(`Getting ${t.name}…`); const r = await fetch(`${base}gallery/${t.id}.json`); if (!r.ok) throw new Error('That one couldn’t be reached. Try again in a minute.'); const text = await r.text(); if (text.length > LIMIT) throw new Error('That theme is too big to put on.'); const id = await keep(text), { pages } = await chrome.storage.local.get({ pages: {} }); await chrome.storage.local.set({ pages: { ...pages, [id]: t.id } }); return id; }
const orSay = f => async () => { try { await f(); } catch (e) { say(e.message); } };

function hang(d, face, on, click, more) {
  const b = el('button', { type: 'button', onclick: orSay(click) }, face); b.setAttribute('aria-label', on ? `${d.name}, wearing it now` : `Put on ${d.name}`);
  return el('article', { className: on ? 'hang on' : 'hang' }, b, label(d, { extra: more ? [more] : [] }));
}
async function room() {
  const { theme } = await saved(), yours = Object.entries(await mine()), at = scrollY;
  const own = yours.map(([id, d]) => hang(d, mini(d), id === theme, () => put(id), acts(link('Change it', `make.html?mine=${id}`), link('Share it', `make.html?mine=${id}&share`), act('Remove it', async () => { await drop(id); await room(); say(`${d.name} is gone.`); if (id === theme) refresh(); }))));
  const from = list.toSorted((a, b) => (b.added > a.added) - (b.added < a.added)).filter(t => !yours.some(([, d]) => d.name === t.name && d.by.name === t.by.name)).map(t => hang(t, mini(t), false, async () => put(await fetchDress(t)), acts(link('Remix it', `make.html?from=${t.id}`), tell(t.id))));
  const under = (name, set) => set.length ? [el('h2', { className: 'of' }, name), ...set] : [];
  $('#room').replaceChildren(...under('Yours', own), ...under('New in the gallery', from), ...under('Come with Dress Code', ours.map(t => hang(t, el('img', { src: `themes/${t.id}/preview.webp`, alt: '' }), t.id === theme, () => put(t.id), acts(tell(t.id))))));
  scrollTo(0, at);
}
$('#file').addEventListener('change', orSay(async () => { const f = $('#file').files[0]; $('#file').value = ''; if (!f) return; if (f.size > LIMIT) throw new Error('That theme is too big to put on.'); const id = await keep(await f.text()); await put(id); scrollTo(0, 0); }));
chrome.storage.onChanged.addListener((c, area) => { if (area === 'local' && (c.theme || c.mine)) room(); });
await room();
