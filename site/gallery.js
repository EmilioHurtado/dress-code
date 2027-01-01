// Hangs the themes on the wall. The ones that come with Dress Code first, then the ones people have sent.
import { label, mini, fromList, isDark } from '../dress.js';
const $ = s => document.querySelector(s), el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const get = async f => (await fetch(new URL('../' + f, import.meta.url))).json();
const [ours, sent] = await Promise.all([get('themes.json'), get('gallery/index.json').then(fromList).catch(() => [])]);

const inside = $('#step'), view = src => { inside.querySelector('iframe').src = src; inside.showModal(); };
inside.querySelector('button').addEventListener('click', () => inside.close());
inside.addEventListener('close', () => { inside.querySelector('iframe').src = 'about:blank'; });
inside.addEventListener('click', e => { if (e.target === inside) inside.close(); });

const acts = (...a) => el('div', { className: 'acts' }, ...a), link = (text, href, more = {}) => el('a', { href, ...more }, text);
const show = t => { const b = el('button', { type: 'button' }, 'Show someone'); Object.assign(b.dataset, { show: `wear/${t.id}/`, title: `${t.name}, a theme for Claude, ChatGPT and Gemini` }); return b; };
const all = [
  ...ours.map(t => ({ d: t, tags: t.tags, face: el('img', { src: `site/hang/${t.id}.webp`, alt: '', loading: 'lazy' }), src: `site/try.html?wear=${t.id}`, more: acts(el('span', {}, 'Comes with Dress Code'), show(t)) })),
  ...sent.toSorted((a, b) => (b.added > a.added) - (b.added < a.added)).map(t => ({ d: t, tags: [t.calm ? 'calm' : 'alive', isDark(t.colors.page) ? 'dark' : 'light'], face: mini(t), src: `site/try.html?dress=${t.id}`, more: acts(link('Download it', `gallery/${t.id}.json`, { download: `${t.id}.json` }), link('Remix it', `make.html?from=${t.id}`), show(t)) })),
];
// a salon hang: no two neighbors the same size
const pattern = [[8, 0], [4, 90], [5, 0], [7, 60], [7, 0], [5, 110], [4, 0], [4, 70], [4, 20], [5, 0], [7, 50], [6, 0], [6, 60], [4, 0], [8, 40], [7, 0], [5, 60]];
function hang(tag) {
  $('#room').replaceChildren(...all.filter(a => tag === 'all' || a.tags.includes(tag)).map((a, i) => {
    const face = el('button', { type: 'button' }, a.face); face.setAttribute('aria-label', `Step inside ${a.d.name}`); face.addEventListener('click', () => view(a.src));
    const h = el('article', { className: 'hang' }, face, label(a.d, { heading: 'h2', extra: [a.more] })), [w, drop] = pattern[i % pattern.length];
    h.style.setProperty('--w', w); h.style.setProperty('--drop', drop + 'px'); return h;
  }));
}
$('.rack').addEventListener('change', e => hang(e.target.value)); hang('all'); document.body.dataset.ready = 'yes';
