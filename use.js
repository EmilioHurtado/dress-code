// Claude, ChatGPT and Gemini, side by side, with the ones we dress ticked. The same row is on the welcome page and in the menu.
// ChatGPT and Gemini are other sites, so the browser asks you about them, in its own words. Turning one off gives the permission back.
import { PLACES, TOO, on } from './wear.js';
export async function using(row, said) {
  for (const [id, name] of PLACES) {
    const label = document.createElement('label'), box = document.createElement('input'), word = document.createElement('span');
    Object.assign(box, { type: 'checkbox', id, checked: await on(id), disabled: id === 'claude' }); word.textContent = name; label.append(box, word); row.append(label);
    box.addEventListener('change', async e => {
      e.stopPropagation();
      box.checked = box.checked ? await chrome.permissions.request(TOO[id]) : !(await chrome.permissions.remove(TOO[id]));
      said(name, box.checked, id);
    });
  }
}
