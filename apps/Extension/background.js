// Safari keeps the style files on by itself. This only notices when you picked something else in the app.
async function catchUp() {
  const { look, still = false } = await app({ ask: 'look' }), now = await browser.storage.local.get(['on', 'still']);
  if (!look || (look === now.on && still === !!now.still)) return false;
  await wear(look, still); return true;
}
browser.runtime.onInstalled.addListener(async () => { await browser.storage.local.remove('on'); await catchUp(); });
browser.runtime.onStartup.addListener(() => catchUp());
browser.tabs.onUpdated.addListener(async (id, change, tab) => {
  if (change.status !== 'loading' || !siteOf(tab.url)) return;
  if (await catchUp()) browser.tabs.reload(id);
});
