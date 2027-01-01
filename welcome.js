// First run: pick something, see it, and learn where the menu is.
import { themes, saved, wear, showClaude } from './wear.js';
const $ = s => document.querySelector(s), el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const { theme } = await saved(), all = await themes();
for (const t of all) $('#themes').append(el('label', {}, el('input', { type: 'radio', name: 'theme', value: t.id, checked: t.id === theme }), el('img', { src: `site/hang/${t.id}.webp`, alt: '' }), el('b', {}, t.name), el('small', {}, t.line)));
const dressPage = id => { document.body.dataset.wear = id; };
if (all.some(t => t.id === theme)) dressPage(theme);
$('#themes').addEventListener('change', async e => {
  const t = all.find(q => q.id === e.target.value); dressPage(t.id); await wear({ theme: t.id });
  $('#on p').textContent = `${t.name} is on.`; $('#on').hidden = false;
});
$('#on button').addEventListener('click', showClaude);
const { shortcut } = (await chrome.commands?.getAll() ?? []).find(c => c.name === 'choose') ?? {};
if (shortcut) $('#key').textContent = `Or press ${shortcut}. That works when Claude has its own window, too.`;
