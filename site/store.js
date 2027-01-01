// The day Dress Code is in the Chrome Web Store, its address goes between these two quotes. Every page then offers one button and no folder.
export const STORE = '';
if (STORE) {
  document.documentElement.dataset.store = '';
  for (const a of document.querySelectorAll('a[data-store]')) a.href = STORE;
  // on a computer, the buttons on the other pages go straight there
  if (!matchMedia('(pointer:coarse)').matches) for (const a of document.querySelectorAll('a.get[href="index.html#install"]')) a.href = STORE;
}
