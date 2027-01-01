// Reads every theme file in gallery/, checks it, and writes gallery/index.json. Run it after adding one: node tools/gallery/index.mjs
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { check, css, LIMIT } from '../../dress.js';
const dir = new URL('../../gallery/', import.meta.url), out = []; let bad = 0;
const before = Object.fromEntries((await readFile(new URL('index.json', dir), 'utf8').then(JSON.parse).catch(() => [])).map(t => [t.id, t.added])), today = new Date().toISOString().slice(0, 10);
for (const f of (await readdir(dir)).sort()) {
  if (!f.endsWith('.json') || f === 'index.json' || f.startsWith('inbox-')) continue;
  try {
    const id = f.slice(0, -5), text = await readFile(new URL(f, dir), 'utf8');
    if (!/^[a-z0-9-]{1,60}$/.test(id)) throw new Error('The file name can only have small letters, numbers and dashes.');
    if (text.length > LIMIT) throw new Error('It is too big. Use a smaller picture.');
    const d = check(JSON.parse(text)); css(d);
    if (d.private) throw new Error('Its label isn’t finished. Open it in the theme maker and press Share it.');
    const { name, line, by, colors, font, source, cause, making, after, thumb, scene } = d;
    out.push({ id, added: before[id] ?? today, name, line, by, source, cause, making, after, colors, font, calm: !scene || scene.life === 'still' || scene.life === 'breathe', thumb, scene: scene && { place: scene.place, strength: scene.strength, cut: scene.cut, x: scene.x, y: scene.y } });
    console.log('ok ', f);
  } catch (e) { bad++; console.log('NO ', f, e.message); }
}
await writeFile(new URL('index.json', dir), JSON.stringify(out) + '\n');
process.exitCode = bad ? 1 : 0;
