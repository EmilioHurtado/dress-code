// Puts a theme on. It hands Safari a list of style files for claude.ai and chatgpt.com, and nothing else:
// no script of ours runs inside a chat, and nothing leaves the phone.
const SITES = { claude: 'https://claude.ai/*', chatgpt: 'https://chatgpt.com/*' };
const siteOf = url => Object.keys(SITES).find(s => url?.startsWith(SITES[s].slice(0, -1)));
const looks = async () => (await fetch(browser.runtime.getURL('looks.json'))).json();
const wearing = async () => (await browser.storage.local.get('on')).on;

// The app and this add-on share one note: which theme is on. Either one can change it.
async function app(message) { try { return await browser.runtime.sendNativeMessage('application.id', message) ?? {}; } catch { return {}; } }

async function wear(id, still = false) {
  const look = (await looks()).find(l => l.id === id), old = await browser.scripting.getRegisteredContentScripts();
  if (old.length) await browser.scripting.unregisterContentScripts({ ids: old.map(s => s.id) });
  if (look) await browser.scripting.registerContentScripts(Object.entries(SITES).map(([site, page]) => ({
    id: site, matches: [page], css: [...look[site], ...(still ? look[site + 'Still'] : []), 'phone.css'], runAt: 'document_start', persistAcrossSessions: true,
  })));
  await browser.storage.local.set({ on: id, still });
}
