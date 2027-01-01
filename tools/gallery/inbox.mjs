// Reads a theme somebody sent through the form. Runs on GitHub, never in anyone's browser.
//   node tools/gallery/inbox.mjs read    checks the file in the post and writes inbox/: a clean copy and the reply
//   node tools/gallery/inbox.mjs accept  moves the copy that was checked into the gallery
// Everything in a post is a stranger's words. It is only ever read as data here, and only a file that passes check() is written out again.
import { mkdir, readFile, writeFile, access, appendFile } from 'node:fs/promises';
import { check, css, slug, maker, LIMIT } from '../../dress.js';

const root = new URL('../../', import.meta.url), at = p => new URL(p, root), n = process.env.NUMBER;
if (!/^\d{1,9}$/.test(n ?? '')) throw new Error('NUMBER should be the number of the post.');
const plain = s => String(s).replace(/[^\p{L}\p{N} .,;:!?'’“”–-]/gu, c => `&#${c.codePointAt(0)};`); // no links, mentions or markup out of a label
const tell = (k, v) => process.env.GITHUB_OUTPUT ? appendFile(process.env.GITHUB_OUTPUT, `${k}=${v}\n`) : console.log(k, v);

async function fetchTheme(body) {
  const hosts = process.env.TEST_FILES ? `${process.env.TEST_FILES}|` : '';
  const found = body.match(new RegExp(`(?:${hosts}https://github\\.com/user-attachments/files|https://github\\.com/[\\w.-]+/[\\w.-]+/files)/\\d+/[\\w.%-]+`));
  if (!found) throw new Error('There is no theme file in the post.');
  const r = await fetch(found[0]); if (!r.ok) throw new Error('GitHub couldn’t open the file. Try adding it again.');
  if (+r.headers.get('content-length') > LIMIT * 2) throw new Error('The file is too big. Use a smaller picture.');
  const text = await r.text(); if (text.length > LIMIT) throw new Error('The file is too big. Use a smaller picture.');
  let raw; try { raw = JSON.parse(text); } catch { throw new Error('That isn’t a Dress Code theme file.'); }
  const d = check(raw); if (d.private) throw new Error('The label isn’t finished. Open the file in the theme maker and press Share it.');
  css(d);
  d.by.user = /^[a-z\d][a-z\d-]{0,38}$/i.test(process.env.AUTHOR ?? '') ? process.env.AUTHOR : ''; // whoever sent it, not whoever the file says
  return d;
}

if (process.argv[2] === 'read') {
  await mkdir(at('inbox/'), { recursive: true });
  try {
    const d = await fetchTheme(process.env.BODY ?? '');
    await writeFile(at(`inbox/${n}.json`), JSON.stringify(d));
    await writeFile(at(`gallery/inbox-${n}.json`), JSON.stringify(d)); // only so it can be photographed
    const from = d.source.map(s => `${s.own ? 'Made from' : 'After'} ${plain(s.artist)}, ${plain(s.title)}${s.year ? ', ' + plain(s.year) : ''}.${s.link ? ` The original: \`${s.link.replace(/`/g, '')}\`` : ''}`);
    await writeFile(at('inbox/reply.md'), [`Thank you! **${plain(d.name)}** by ${plain(d.by.name)} works. This is how it looks:`, '', 'IMAGES', '', ...from, d.cause ? `It asks people to support ${plain(d.cause.name)}: \`${d.cause.link.replace(/`/g, '')}\`` : '', '',
      ...(d.by.about || d.by.link || d.by.also || d.by.tip ? [`Their page: ${[d.by.about && plain(d.by.about), ...[d.by.link, d.by.also, d.by.tip].filter(Boolean).map(l => '`' + l.replace(/`/g, '') + '`')].filter(Boolean).join(' ')}`, ''] : []),
      'A person takes a look next. Want to change something? Edit your post and swap in the new file.', '', '<sub>For whoever looks after the gallery: check the picture, the names and every link. If it’s good, add the label **add to gallery** and it goes up by itself.</sub>'].join('\n'));
    await tell('ok', 'yes');
  } catch (e) {
    await writeFile(at('inbox/reply.md'), `Thank you for sending this. The file has a problem: ${plain(e.message)}\n\nFix it in the [theme maker](https://emiliohurtado.github.io/dress-code/make.html) (Open a theme file, then Share it). Then edit your post and swap in the new file. The robot looks again by itself.`);
    await tell('ok', 'no');
  }
} else if (process.argv[2] === 'accept') {
  const d = check(JSON.parse(await readFile(at(`inbox/${n}.json`), 'utf8')));
  let id = slug(d.name), k = 1;
  const free = async f => { try { const old = check(JSON.parse(await readFile(at(`gallery/${f}.json`), 'utf8'))); return old.by.name === d.by.name && old.name === d.name; } catch { return access(at(`gallery/${f}.json`)).then(() => false, () => true); } };
  if (id === 'index') id = 'index-theme';
  while (!await free(k === 1 ? id : `${id}-${k}`)) k++;
  if (k > 1) id += `-${k}`;
  await writeFile(at(`gallery/${id}.json`), JSON.stringify(d)); await tell('id', id); await tell('maker', maker(d.by));
}
