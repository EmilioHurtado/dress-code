import { wear, dressTab, dressOpen, small } from './wear.js';
// The browser forgets the choice when the extension updates, so put it back on.
chrome.runtime.onInstalled.addListener(({ reason }) => {
  wear().then(() => (reason === 'update' || reason === 'install') && dressOpen());
  if (reason === 'install') chrome.tabs.create({ url: 'welcome.html' });
});
chrome.runtime.onStartup.addListener(() => wear());
// You said yes or no to ChatGPT in the browser's own question. The menu may have closed behind it, so this part listens for the answer.
// The pages you have open are dressed there and then, so there is nothing to refresh.
chrome.permissions.onAdded.addListener(() => wear().then(dressOpen));
chrome.permissions.onRemoved.addListener(() => wear());
// Only the pages we dress have an address we can see from here.
chrome.tabs.onUpdated.addListener((id, change, tab) => {
  if (!change.status || !tab.url) return;
  if (change.status === 'loading') dressTab(id, tab.url).catch(() => {}); else if (tab.url.startsWith('https://claude.ai/')) catchUp();
});
// On from a folder instead of a store? The browser won't notice when the folder has a newer version in it, so we look, each time
// Claude has finished loading. From a store the two numbers are always the same and this does nothing.
async function catchUp() {
  try {
    const { version } = await (await fetch(chrome.runtime.getURL('manifest.json'), { cache: 'no-store' })).json();
    if (version !== chrome.runtime.getManifest().version) chrome.runtime.reload();
  } catch { /* half copied. Next time */ }
}
chrome.tabs.onRemoved.addListener(id => chrome.storage.session.remove('tab ' + id));

// Option+Shift+D (Alt+Shift+D on Windows) opens the menu from anywhere in the browser.
// If you keep Claude in its own window there is no toolbar to hang it from, so it opens as a small window of its own.
chrome.commands?.onCommand.addListener(async name => {
  if (name !== 'choose') return;
  const now = await chrome.windows.getLastFocused();
  if (now.type === 'normal') { try { return await chrome.action.openPopup({ windowId: now.id }); } catch { /* fall through */ } }
  await small('popup.html', now);
});
