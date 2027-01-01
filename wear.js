// Puts a theme on. It hands the browser styling for claude.ai, and for chatgpt.com if you asked for that, and nothing else:
// no script of ours ever runs inside a chat.
import { check, css, slug, SHARED, LIMIT } from './dress.js';
import { port, still as pose } from './port.js';

const CLAUDE = 'https://claude.ai/', CHATGPT = 'https://chatgpt.com/';
const STILL = { [CLAUDE]: 'shared/still.css', [CHATGPT]: 'shared/chatgpt-still.css' };
const QUIET = { [CLAUDE]: 'shared/quiet.css', [CHATGPT]: 'shared/chatgpt-quiet.css' };
// ChatGPT is only dressed once you have said yes to the browser's own question about it
export const CHATGPT_TOO = { origins: [CHATGPT + '*'] };
export const chatgptToo = () => chrome.permissions.contains(CHATGPT_TOO);
export const sites = async () => await chatgptToo() ? [CLAUDE, CHATGPT] : [CLAUDE];
const siteOf = url => [CLAUDE, CHATGPT].find(s => url?.startsWith(s));
export const HOME = 'https://emiliohurtado.github.io/dress-code/';
// Where a theme lives on the website. A theme you got from the gallery remembers which one it was.
export const pageOf = async id => { const { pages } = await chrome.storage.local.get({ pages: {} }), at = id.startsWith('my-') ? pages[id] : id; return at ? `${HOME}wear/${at}/` : ''; };
export async function copyPage(id, button) {
  const was = button.textContent, url = await pageOf(id);
  try { await navigator.clipboard.writeText(url); button.textContent = 'Link copied'; } catch { button.textContent = url; }
  setTimeout(() => { button.textContent = was; }, 2200);
}
export const themes = async () => (await fetch(chrome.runtime.getURL('themes.json'))).json();
export const saved = () => chrome.storage.local.get({ theme: 'offshore', quiet: true, still: false });
// themes you added yourself, from a file or the gallery
export const mine = async () => (await chrome.storage.local.get({ mine: {} })).mine;

// what a theme that came with the extension puts on each site. On ChatGPT it is the same art, and its rules with ChatGPT's names in them (tools/port.mjs)
const sheets = (t, site) => site === CLAUDE ? t.css : ['shared/chatgpt.css', ...t.css.filter(f => f.endsWith('/art.css')), `themes/${t.id}/chatgpt.css`];

// what goes on after a theme: Claude's tools out of the way, and everything holding still, if you asked for those
const after = (t, site, { quiet, still }) => [...(quiet ? [QUIET[site]] : []), ...(still ? [STILL[site], ...(t?.pose ? [`themes/${t.id}/${site === CLAUDE ? '' : 'chatgpt-'}still.css`] : [])] : [])];

export async function wear(change = {}) {
  await chrome.storage.local.set(change);
  const want = await saved(), { theme } = want, ids = ['look', 'look-chatgpt'];
  const now = await chrome.scripting.getRegisteredContentScripts({ ids });
  if (now.length) await chrome.scripting.unregisterContentScripts({ ids: now.map(s => s.id) });
  const pick = (await themes()).find(t => t.id === theme);
  if (!pick) return; // "off", one of your own (see dressTab), or a theme that has since been removed
  // Some phone browsers can't keep a style file on standby. There, every theme goes on the way your own do: as the page loads
  try {
    await chrome.scripting.registerContentScripts((await sites()).map(site => ({
      id: site === CLAUDE ? 'look' : 'look-chatgpt',
      matches: [site + '*'],
      css: [...sheets(pick, site), ...after(pick, site, want)],
      runAt: 'document_start',
    })));
    await chrome.storage.local.set({ byHand: false });
  } catch { await chrome.storage.local.set({ byHand: true }); }
}

// The browser only remembers style files that came with the extension. Your own themes didn't, so each Claude page gets them as it loads.
// Claude also changes its address without loading a page, and the two look the same from here. So there are two copies, a and b:
// put the new one on, then take the old one off. A page never wears more than one, and never goes without.
const file = async f => (await fetch(chrome.runtime.getURL(f))).text();
export async function dressTab(tabId, url) {
  const site = siteOf(url), now = await saved(), { theme } = now, d = theme.startsWith('my-') && (await mine())[theme];
  if (!site || !(await sites()).includes(site)) return;
  let sheet = '';
  if (d) {
    const own = css(check(d)), shared = site === CLAUDE ? SHARED : ['shared/chatgpt.css'];
    const held = now.still ? pose(own) : '';
    sheet = [...await Promise.all([...shared, ...after(null, site, now)].map(file)), site === CLAUDE ? own : port(own), site === CLAUDE ? held : port(held)].join('\n');
  } else if ((await chrome.storage.local.get('byHand')).byHand) {
    const pick = (await themes()).find(t => t.id === theme);
    if (pick) sheet = (await Promise.all([...sheets(pick, site), ...after(pick, site, now)].map(file))).join('\n');
  }
  if (!sheet) return;
  const last = 'tab ' + tabId, { [last]: old } = await chrome.storage.session.get(last), side = old === 'a' ? 'b' : 'a', target = { tabId };
  await chrome.scripting.insertCSS({ target, css: `${sheet}/* ${side} */` });
  if (old) await chrome.scripting.removeCSS({ target, css: `${sheet}/* ${old} */` });
  await chrome.storage.session.set({ [last]: side });
}

// Reads a theme file, checks it, and keeps it. Throws in plain words when something is wrong.
export async function keep(text, id) {
  if (text.length > LIMIT) throw new Error('That theme is too big to put on. Try a smaller picture.');
  let raw; try { raw = JSON.parse(text); } catch { throw new Error('That isn’t a Dress Code theme file.'); }
  const d = check(raw), all = await mine();
  id ??= 'my-' + slug(`${d.name} ${d.by.name}`);
  await chrome.storage.local.set({ mine: { ...all, [id]: d } });
  return id;
}
export async function drop(id) {
  const all = await mine(); delete all[id];
  await chrome.storage.local.set({ mine: all });
  if ((await saved()).theme === id) await wear({ theme: 'off' });
}

const lastClaude = async () => (await chrome.tabs.query({ url: CLAUDE + '*' })).sort((a, b) => (b.lastAccessed ?? 0) - (a.lastAccessed ?? 0))[0];
// Go to Claude and show it off: the tab you used last, or a new one.
export async function showClaude() {
  const tab = await lastClaude();
  if (!tab) return chrome.tabs.create({ url: CLAUDE + 'new' });
  await chrome.tabs.reload(tab.id);
  await chrome.tabs.update(tab.id, { active: true });
  await chrome.windows.update?.(tab.windowId, { focused: true })?.catch?.(() => {});
}
// A page of ours goes in an ordinary browser window. When there isn't one, because Claude is all you have open, it gets one.
export async function open(page) {
  const url = chrome.runtime.getURL(page);
  try {
    const wins = await chrome.windows.getAll({ windowTypes: ['normal'] }), last = wins.find(w => w.focused) ?? wins.at(-1);
    if (!last) return await chrome.windows.create({ url, focused: true });
    await chrome.tabs.create({ url, windowId: last.id });
    await chrome.windows.update(last.id, { focused: true });
  } catch { if (!(await chrome.tabs.query({})).some(t => t.url === url)) await chrome.tabs.create({ url }); } // a phone has tabs, not windows
}
// The menu and the gallery in a small window of their own, near the top right of the window you were in. Never two of them.
export async function small(page, near) {
  const urls = ['popup.html', 'panel.html'].map(p => chrome.runtime.getURL(p));
  for (const w of await chrome.windows.getAll({ populate: true, windowTypes: ['popup'] })) {
    const tab = w.tabs?.find(t => urls.some(u => t.url?.startsWith(u)));
    if (tab) { if (!tab.url.endsWith(page)) await chrome.tabs.update(tab.id, { url: chrome.runtime.getURL(page) }); return chrome.windows.update(w.id, { focused: true }); }
  }
  const width = 480, height = 660, at = near?.width ? { left: Math.max(0, near.left + near.width - width - 40), top: Math.max(0, near.top + 60) } : {};
  return chrome.windows.create({ url: chrome.runtime.getURL(page), type: 'popup', width, height, ...at });
}

// A look goes on as the page loads, so refresh: the tab you are looking at, or else the one you used last.
// That second part is for people who keep Claude in its own window and open this menu from another one.
export async function refresh() {
  const [here] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
  const tab = siteOf(here?.url) ? here : (await chrome.tabs.query({ url: (await sites()).map(s => s + '*') })).sort((a, b) => (b.lastAccessed ?? 0) - (a.lastAccessed ?? 0))[0];
  if (!tab) return false;
  await chrome.tabs.reload(tab.id); return true;
}
