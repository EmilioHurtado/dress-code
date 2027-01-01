// Writes every theme's ChatGPT version, themes/<id>/chatgpt.css, and how it stands with animations off, still.css and chatgpt-still.css. Run it after changing a theme: node tools/port.mjs
import { readFileSync, writeFileSync, rmSync } from 'node:fs';
import { port, still, gemini } from '../port.js';
const at = f => new URL('../' + f, import.meta.url);
for (const t of JSON.parse(readFileSync(at('themes.json'), 'utf8'))) {
  const own = t.css.filter(f => f.startsWith('themes/') && !/\/(art|sign)\.css$/.test(f)).map(f => readFileSync(at(f), 'utf8')).join('\n');
  writeFileSync(at(`themes/${t.id}/chatgpt.css`), `/* ${t.name}, for ChatGPT. Written by tools/port.mjs from the theme's own rules. Change those, not this. */\n${port(own)}`);
  writeFileSync(at(`themes/${t.id}/gemini.css`), `/* ${t.name}, for Gemini. Written by tools/port.mjs from the theme's own rules. Change those, not this. */\n${gemini(own)}`);
  const pose = still(own), put = (f, text) => { const file = at(`themes/${t.id}/${f}`); if (text) writeFileSync(file, `/* ${t.name}, holding still. Written by tools/port.mjs. */\n${text}`); else rmSync(file, { force: true }); };
  put('still.css', pose); put('chatgpt-still.css', pose && port(pose)); put('gemini-still.css', pose && gemini(pose));
}
writeFileSync(at('shared/chatgpt-still.css'), `/* Animations off, for ChatGPT. Written by tools/port.mjs from shared/still.css. */\n${port(readFileSync(at('shared/still.css'), 'utf8'))}`);
writeFileSync(at('shared/gemini-still.css'), `/* Animations off, for Gemini. Written by tools/port.mjs from shared/still.css. */\n${gemini(readFileSync(at('shared/still.css'), 'utf8'))}`);
// themes.json remembers which themes have a pose of their own
const list = JSON.parse(readFileSync(at('themes.json'), 'utf8'));
for (const t of list) { if (still(t.css.filter(f => f.startsWith('themes/') && !/\/(art|sign)\.css$/.test(f)).map(f => readFileSync(at(f), 'utf8')).join('\n'))) t.pose = true; else delete t.pose; }
writeFileSync(at('themes.json'), JSON.stringify(list, null, 1) + '\n');
