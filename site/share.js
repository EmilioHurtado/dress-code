import './store.js';
// Show someone. On a phone it opens the phone's own share sheet; on a computer it copies the link. Nothing is counted or sent anywhere.
const phone = matchMedia('(pointer:coarse)').matches && navigator.share;
addEventListener('click', async e => {
  const b = e.target.closest?.('[data-show]'); if (!b) return;
  const url = new URL(b.dataset.show, document.baseURI).href, was = b.textContent;
  if (phone) { try { await navigator.share({ title: b.dataset.title, url }); } catch { /* closed it */ } return; }
  try { await navigator.clipboard.writeText(url); b.textContent = 'Link copied. It opens wearing this'; }
  catch { b.textContent = url; }
  setTimeout(() => { b.textContent = was; }, 2600);
});
