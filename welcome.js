// First run: say which ones you use, pick something, go and see it, and learn where the menu is.
import { themes, saved, wear, showOn, on, PLACES } from './wear.js';
import { using } from './use.js';
const $ = s => document.querySelector(s), el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const { theme } = await saved(), all = await themes();
for (const t of all) $('#themes').append(el('label', {}, el('input', { type: 'radio', name: 'theme', value: t.id, checked: t.id === theme }), el('img', { src: `site/hang/${t.id}.webp`, alt: '' }), el('b', {}, t.name), el('small', {}, t.line)));
// What you have on, and a button for each place to go and see it.
const tell = async id => {
  const t = all.find(q => q.id === id); if (t) document.body.dataset.wear = id;
  $('#on>p').textContent = t ? `${t.name} is on.` : 'Nothing is on yet.';
  $('#on .go').replaceChildren(...(await Promise.all(PLACES.map(async ([site, name]) => await on(site) && el('button', { type: 'button', onclick: () => showOn(site) }, `See it on ${name}`)))).filter(Boolean));
};
let now = theme; await tell(now);
$('#themes').addEventListener('change', async e => { now = e.target.value; await tell(now); await wear({ theme: now }); });
await using($('.use'), (name, yes) => { $('#ask').textContent = yes ? `${name} is dressed too.` : `${name} keeps its own look.`; tell(now); });

// The browser hides new things behind a puzzle piece. This sees when you have taken ours out.
const look = async () => {
  const out = (await chrome.action?.getUserSettings?.().catch(() => null))?.isOnToolbar;
  if (out === undefined) { $('#tie').hidden = true; return; }
  document.body.toggleAttribute('data-out', out);
  $('#on .later').textContent = out ? 'To change it, click the bow tie at the top right.' : '';
  if (!out && !$('#on .later a')) $('#on .later').append('To change it later, ', el('a', { href: '#tie' }, 'keep the bow tie in sight'), '.');
};
await look(); setInterval(() => document.hidden || look(), 900); document.addEventListener('visibilitychange', look);

const { shortcut } = (await chrome.commands?.getAll() ?? []).find(c => c.name === 'choose') ?? {};
if (shortcut) $('#key').textContent = `Or press ${shortcut}.`;
