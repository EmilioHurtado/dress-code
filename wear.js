// Puts a theme on. It hands the browser styling for claude.ai, and for chatgpt.com and gemini.google.com if you asked for those, and nothing else:
// no script of ours ever runs inside a chat.
import { check, css, slug, SHARED, LIMIT, WEB as HOME } from './dress.js';
export { HOME };
import { port, gemini, still as pose } from './port.js';

const CLAUDE = 'https://claude.ai/', CHATGPT = 'https://chatgpt.com/', GEMINI = 'https://gemini.google.com/';
// what each site is called in our files, and how a theme written for Claude gets its names
const KIND = { [CLAUDE]: { file: '', names: x => x }, [CHATGPT]: { file: 'chatgpt', names: port }, [GEMINI]: { file: 'gemini', names: gemini } };
const own = (site, what) => `${KIND[site].file ? KIND[site].file + '-' : ''}${what}.css`;
// The other two are only dressed once you have said yes to the browser's own question about them
export const TOO = { chatgpt: { origins: [CHATGPT + '*'] }, gemini: { origins: [GEMINI + '*'] } };
export const too = name => chrome.permissions.contains(TOO[name]);
export const sites = async () => [CLAUDE, ...await too('chatgpt') ? [CHATGPT] : [], ...await too('gemini') ? [GEMINI] : []];
const siteOf = url => [CLAUDE, CHATGPT, GEMINI].find(s => url?.startsWith(s));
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

// what a theme that came with the extension puts on each site. On the other two it is the same art, and its rules with that site's names in them (tools/port.mjs)
const sheets = (t, site) => site === CLAUDE ? t.css : [`shared/${KIND[site].file}.css`, ...t.css.filter(f => f.endsWith('/art.css')), `themes/${t.id}/${KIND[site].file}.css`];

// what goes on after a theme: Claude's tools out of the way, and everything holding still, if you asked for those
const after = (t, site, { quiet, still }) => [...(quiet ? [`shared/${own(site, 'quiet')}`] : []), ...(still ? [`shared/${own(site, 'still')}`, ...(t?.pose ? [`themes/${t.id}/${own(site, 'still')}`] : [])] : [])];

export async function wear(change = {}) {
  await chrome.storage.local.set(change);
  const want = await saved(), { theme } = want, ids = ['look', 'look-chatgpt', 'look-gemini'];
  const now = await chrome.scripting.getRegisteredContentScripts({ ids });
  if (now.length) await chrome.scripting.unregisterContentScripts({ ids: now.map(s => s.id) });
  const pick = (await themes()).find(t => t.id === theme);
  if (!pick) return; // "off", one of your own (see dressTab), or a theme that has since been removed
  // Some phone browsers can't keep a style file on standby. There, every theme goes on the way your own do: as the page loads
  try {
    await chrome.scripting.registerContentScripts((await sites()).map(site => ({
      id: site === CLAUDE ? 'look' : `look-${KIND[site].file}`,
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
// After an update the pages that are open get the new version at once, over the old one. The next time they load there is only the new one.
export async function dressOpen() {
  for (const t of await chrome.tabs.query({ url: (await sites()).map(s => s + '*') })) await dressTab(t.id, t.url, true).catch(() => {});
}
export async function dressTab(tabId, url, now_ = false) {
  const site = siteOf(url), now = await saved(), { theme } = now, d = theme.startsWith('my-') && (await mine())[theme];
  if (!site || !(await sites()).includes(site)) return;
  let sheet = '';
  if (d) {
    const mine = css(check(d)), shared = site === CLAUDE ? SHARED : [`shared/${KIND[site].file}.css`], { names } = KIND[site];
    const held = now.still ? pose(mine) : '';
    sheet = [...await Promise.all([...shared, ...after(null, site, now)].map(file)), names(mine), names(held)].join('\n');
  } else if (now_ || (await chrome.storage.local.get('byHand')).byHand) {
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

// The three we dress, in the order we list them. Claude is always on. The other two are on once you say so.
export const PLACES = [['claude', 'Claude', CLAUDE + 'new'], ['chatgpt', 'ChatGPT', CHATGPT], ['gemini', 'Gemini', GEMINI + 'app']];
export const on = async id => id === 'claude' || await too(id);
// Go and show it off: the tab you used last, or a new one.
export async function showOn(id) {
  const url = PLACES.find(p => p[0] === id)[2], site = siteOf(url);
  const tab = (await chrome.tabs.query({ url: site + '*' })).sort((a, b) => (b.lastAccessed ?? 0) - (a.lastAccessed ?? 0))[0];
  if (!tab) return chrome.tabs.create({ url });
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
