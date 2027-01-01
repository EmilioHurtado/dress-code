// Packs every theme for the app: node tools/looks.mjs [the dress-code folder]
// Themes are never edited here. They come from the project next door, so a new or changed theme there is in the app after the next build.
import { readFileSync, writeFileSync, readdirSync, rmSync, mkdirSync, existsSync, copyFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const here = resolve(dirname(fileURLToPath(import.meta.url)), '..'), from = resolve(process.argv[2] ?? (existsSync(join(here, '..', 'themes.json')) ? join(here, '..') : join(here, '..', 'dress-code'))), out = join(here, 'Looks'), both = join(here, 'Shared');
if (!existsSync(join(from, 'themes.json'))) { console.log(`No themes at ${from}. Keeping the ones already packed.`); process.exit(0); }
const use = f => import(pathToFileURL(join(from, f)).href), read = f => readFileSync(join(from, f), 'utf8');
const { port, still, front, gemini } = await use('port.js'), { check, css, maker } = await use('dress.js');
rmSync(out, { recursive: true, force: true }); mkdirSync(out);
const lean = s => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\n\s*/g, '\n').replace(/\n{2,}/g, '\n').trim() + '\n';
const put = (name, text) => { writeFileSync(join(out, name), lean(text)); return name; };

put('front.css', readFileSync(join(here, 'App/front.css'), 'utf8')); put('claude-colors.css', read('shared/colors.css')); put('claude-page.css', read('shared/page.css')); put('claude-picture.css', read('shared/picture.css')); put('claude-sign.css', read('shared/sign.css')); put('chatgpt-shared.css', read('shared/chatgpt.css')); put('claude-still.css', read('shared/still.css')); put('chatgpt-still.css', read('shared/chatgpt-still.css')); put('gemini-shared.css', read('shared/gemini.css')); put('gemini-still.css', read('shared/gemini-still.css'));
// with animations off, these go on last
const held = (id, rules) => { const pose = still(rules); return { claudeStill: ['claude-still.css', ...(pose ? [put(`claude-${id}-still.css`, pose)] : [])], chatgptStill: ['chatgpt-still.css', ...(pose ? [put(`chatgpt-${id}-still.css`, port(pose))] : [])], geminiStill: ['gemini-still.css', ...(pose ? [put(`gemini-${id}-still.css`, gemini(pose))] : [])] }; };

// The app itself wears the theme too, so it needs a few of its colors. The last one written wins, except the ones for the home screen.
function colors(text) {
  const c = {}, home = {};
  for (const m of text.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (/data-mode=light|@/.test(m[1])) continue;
    for (const [, k, v] of m[2].matchAll(/--dc-(page|panel|deep|q|a|mute|head|mark|line):\s*(#[0-9a-fA-F]{6})\b/g)) (/data-layout=home/.test(m[1]) ? home : c)[k] ??= v;
  }
  return { ...c, ...(home.page && { home: home.page }) };
}
const luma = h => { const [r, g, b] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); return (r * .299 + g * .587 + b * .114) / 255; };
const list = [];
const art = {};
for (const t of JSON.parse(read('themes.json'))) {
  const arts = t.css.filter(f => f.endsWith('/art.css')), signs = t.css.filter(f => f.endsWith('/sign.css')), own = t.css.filter(f => f.startsWith('themes/') && !/\/(art|sign)\.css$/.test(f));
  const packed = arts.map(f => art[f] ??= put(`art-${f.split('/')[1]}.css`, read(f)));
  const rules = own.map(read).join('\n'), last = read(own.at(-1)), c = { ...colors(rules), ...colors(last) };
  list.push({
    id: t.id, name: t.name, line: t.line, by: t.by?.name ?? '', maker: t.by?.name ? maker(t.by) : null, dark: luma(c.page) < .5, colors: c, source: t.source ?? [], cause: t.cause?.link ? t.cause : null,
    claude: [...t.css.filter(f => f.startsWith('shared/')).map(f => `claude-${f.slice(7)}`), ...packed, ...signs.map(f => put(`sign-${t.id}.css`, read(f))), put(`claude-${t.id}.css`, rules), put(`front-${t.id}.css`, front(rules)), 'front.css'],
    chatgpt: ['chatgpt-shared.css', ...packed, put(`chatgpt-${t.id}.css`, port(rules))],
    gemini: ['gemini-shared.css', ...packed, put(`gemini-${t.id}.css`, gemini(rules))], ...held(t.id, rules),
    // a picture that moves, as a real film: the app plays it with the part of the phone that is made for that
    // one that runs in two pieces, like the sea, or several that each have their moment: home, or busy
    films: [t.film ?? []].flat().filter(f => existsSync(join(from, f.file))).map(f => { const name = `${t.id}${f.when ? '-' + f.when : ''}.mp4`; copyFileSync(join(from, f.file), join(out, name)); return { file: name, off: f.off, when: f.when ?? null }; }),
  });
}
for (const f of readdirSync(join(from, 'gallery')).filter(f => f.endsWith('.json') && f !== 'index.json')) {
  const d = check(JSON.parse(read('gallery/' + f))), id = f.slice(0, -5), text = css(d), c = colors(text);
  list.push({
    id, name: d.name, line: d.line ?? '', by: d.by?.name ?? '', maker: maker(d.by), dark: luma(c.page) < .5, colors: c, source: [d.source ?? []].flat().filter(s => s?.link), cause: d.cause?.link ? d.cause : null,
    claude: ['claude-colors.css', 'claude-page.css', 'claude-sign.css', 'claude-picture.css', put(`claude-${id}.css`, text), put(`front-${id}.css`, front(text)), 'front.css'], chatgpt: ['chatgpt-shared.css', put(`chatgpt-${id}.css`, port(text))], gemini: ['gemini-shared.css', put(`gemini-${id}.css`, gemini(text))], ...held(id, text),
  });
}

// The Mac app: the same few lines that keep the theme on, and a wide picture of every theme for its list.
const mac = join(here, 'Mac');
if (existsSync(mac)) {
  const shared = readFileSync(join(here, 'App/stage.js'), 'utf8').split(/^.*<shared.*$/m)[1].split(/^.*<\/shared>.*$/m)[0];
  writeFileSync(join(mac, 'stage-mac.js'), `// Written by tools/looks.mjs from App/stage.js. Puts the theme on the page and keeps it on. It reads no words and sends nothing anywhere.
(() => {
  if (window.dressCode || !/(^|\\.)(claude\\.ai|chatgpt\\.com|gemini\\.google\\.com)$/.test(location.hostname)) return;
${shared}
  let sig = '', beat = 0;
  const gpt = /chatgpt/.test(location.hostname), star = /gemini/.test(location.hostname), streaming = () => { const all = document.querySelectorAll('main article'), e = all[all.length - 1]; return e?.dataset.perfRowStreaming === 'true' && !!e.querySelector('.standard-markdown'); };
  // five short looks a second: what is the page doing? Only when that changes are the questions asked again
  const sign = () => {
    if (star) return [document.readyState, !!document.querySelector('.input-area-container.is-zero-state'), !!document.querySelector('.conversation-container'), !!document.querySelector('.send-button.stop'), !!document.querySelector('.conversation-container:last-of-type .markdown p'), !!document.querySelector('chat-app.side-nav-open'), document.body?.classList.contains('dark-theme'), location.pathname].join(' ');
    if (gpt) return [!!document.getElementById('web-mobile-root'), !!document.querySelector('[data-message-streaming]'), !!document.querySelector('[data-message-streaming][data-assistant-content-started]'), !!document.querySelector('[data-app-shell]:not([data-new-conversation])'), !!document.querySelector('[data-default-home][data-new-conversation],[data-streamed-home-composer]'), document.readyState, !!document.querySelector('[data-talvt-turn-state=in_progress] [data-response-body]'), !!document.querySelector('[data-talvt-turn-state=in_progress]'), !!document.querySelector('[data-turn-transcript]'), !!document.querySelector('[data-app-shell-sidebar-open=true]'), location.pathname].join(' ');
    const m = document.querySelector('main'), dock = document.getElementById('dock'), busy = dock?.dataset.busy === 'true', nav = document.querySelector('aside[data-app-frame-sidebar],nav[aria-label=Sidebar]');
    return [!!m, document.readyState, !!document.querySelector('[data-signin-column]'), m?.dataset.layout, m?.hasAttribute('data-holds-transcript'), !!dock, busy, busy && streaming(), nav?.offsetWidth, !!dock?.querySelector('[data-cds=Banner]'), !!document.querySelector('[data-code-composer-column=landing]'), !!document.querySelector('[data-pane-split]'), location.pathname].join(' ');
  };
  const look = () => { beat++; if (!(beat % 5)) on(); const now = sign(); if (now !== sig || !(beat % 50)) { sig = now; answer(); } };
  window.dressCode = { wear(css) { asks.clear(); fresh(); sheet.replaceSync(MARK + '{color:red}' + hoist(css) + FRESH); on(); sig = ''; look(); const r = document.getElementById('web-mobile-root'); if (r) requestAnimationFrame(() => { r.style.display = 'none'; void r.offsetHeight; r.style.removeProperty('display'); }); } };
  document.addEventListener('animationstart', e => { if (e.animationName === 'dc-sign') for (const a of e.target.getAnimations()) if (a.animationName === 'dc-sign') a.startTime = 0; }, true);
  document.addEventListener('click', () => { for (const t of [60, 250, 600]) setTimeout(look, t); }, true);
  window.dressCode.wear(DRESS); setInterval(look, 200);
})();
`);
  rmSync(join(mac, 'pictures'), { recursive: true, force: true }); mkdirSync(join(mac, 'pictures'));
  for (const l of list) if (existsSync(join(from, `wear/${l.id}.jpg`))) copyFileSync(join(from, `wear/${l.id}.jpg`), join(mac, 'pictures', `wide-${l.id}.jpg`));
}

mkdirSync(both, { recursive: true }); writeFileSync(join(both, 'looks.json'), JSON.stringify(list, null, 1));
console.log(`${list.length} looks packed`);
