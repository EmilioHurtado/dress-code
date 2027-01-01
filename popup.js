import { themes, saved, mine, wear, refresh, open, small, pageOf, copyPage, too, TOO } from './wear.js';
import { label, mini } from './dress.js';

const $ = s => document.querySelector(s);
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };

const now = await saved(), ours = await themes(), yours = await mine(), here = await chrome.windows?.getCurrent?.() ?? { type: 'normal' };
$('#quiet').checked = now.quiet; $('#move').checked = !now.still;
const card = (id, name, face) => el('label', { className: 'look' }, el('input', { type: 'radio', name: 'theme', value: id, checked: id === now.theme }), face, el('b', {}, name));
for (const [id, d] of Object.entries(yours)) $('#themes').append(card(id, d.name, mini(d)));
for (const t of ours) $('#themes').append(card(t.id, t.name, el('img', { src: `themes/${t.id}/preview.webp`, alt: '' })));
$('#themes').append(el('label', { className: 'look plain' }, el('input', { type: 'radio', name: 'theme', value: 'off', checked: now.theme === 'off' }), el('b', {}, 'None. Show me Claude’s own look')));

// who made what you're wearing, and what it was made from
const credit = async id => {
  const d = yours[id] ?? ours.find(t => t.id === id), has = d && await pageOf(id);
  const tell = el('button', { type: 'button', onclick: e => copyPage(id, e.target) }, 'Show someone this theme');
  $('#wearing').replaceChildren(...(d ? [label(d, { heading: 'h2', extra: has ? [el('div', { className: 'acts' }, tell)] : [] })] : []));
};
await credit(now.theme);

// ChatGPT and Gemini are other sites, so the browser asks you about them, in its own words. Turning one off gives the permission back.
for (const [id, name] of [['chatgpt', 'ChatGPT'], ['gemini', 'Gemini']]) {
  const box = $(`#${id}`); box.checked = await too(id);
  box.addEventListener('change', async e => {
    e.stopPropagation();
    box.checked = box.checked ? await chrome.permissions.request(TOO[id]) : !(await chrome.permissions.remove(TOO[id]));
    $(`#${id}-said`).textContent = box.checked ? `On. Open ${name}, or refresh it, to see it.` : `Off. ${name} goes back to its own look when you refresh it.`;
  });
}
$('form').addEventListener('change', async () => {
  const theme = $('[name=theme]:checked').value;
  credit(theme);
  await wear({ theme, quiet: $('#quiet').checked, still: !$('#move').checked });
  $('#said').textContent = await refresh() ? 'Changed. Other tabs change when you refresh them.' : 'It’s on. Open Claude, or refresh it, to see it.';
});
$('#make').addEventListener('click', () => open('make.html'));
$('#more').addEventListener('click', async () => {
  // Beside your chat, in an ordinary browser window. A small window, or Claude in a window of its own, has nowhere to put
  // a side panel, and asking for one there closes the whole of Brave. So there the gallery takes this menu's place.
  if (here.type === 'popup') { location.href = 'panel.html'; return; }
  if (here.type === 'normal') { try { await chrome.sidePanel.open({ windowId: here.id }); return close(); } catch { await open('panel.html'); return close(); } }
  await small('panel.html', here); close();
});

// the keys that open this menu, as this computer writes them
const { shortcut } = (await chrome.commands?.getAll() ?? []).find(c => c.name === 'choose') ?? {};
if (shortcut) $('#key').textContent = `${shortcut} opens this menu from anywhere in the browser.`;

// If you put Dress Code on from a folder, the browser doesn't notice when the folder changes. This does.
const inFolder = (await (await fetch(chrome.runtime.getURL('manifest.json'), { cache: 'no-store' })).json()).version;
if (inFolder !== chrome.runtime.getManifest().version) { $('#update').hidden = false; $('#update').addEventListener('click', () => chrome.runtime.reload()); }
