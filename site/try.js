// Puts a real theme on a stand-in chat, and plays a pretend answer.
// ?wear=<a theme that comes with Dress Code>, ?dress=<a theme file in the gallery>, or ?live for the theme maker, which sends its own.
import { check, css, SHARED } from '../dress.js';
const ask = new URLSearchParams(location.search), id = ask.get('wear') || 'eight-arms', file = ask.get('dress'), live = ask.has('live');
const ours = live || file ? null : (await (await fetch('../themes.json')).json()).find(t => t.id === id), still = ask.has('still');
const files = [...(ours?.css ?? SHARED), ...(still ? ['shared/still.css', ...(ours?.pose ? [`themes/${id}/still.css`] : [])] : [])];
await Promise.all(files.map(f => new Promise(done => {
  const l = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: '../' + f });
  l.onload = l.onerror = done; document.head.append(l);
})));
const dress = document.head.appendChild(document.createElement('style'));
if (file && /^[a-z0-9-]+$/.test(file)) dress.textContent = css(check(await (await fetch(`../gallery/${file}.json`)).json()));

const column = document.querySelector('[data-column]');
if (ours) document.documentElement.dataset.for = id;
if (id === 'vellum') document.documentElement.dataset.mode = 'light'; // in the dark it turns the lamp down, and this is the page to see first
const arrow = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6"/></svg>';
const composer = (kind, hint, value = '') => `<form><fieldset data-form="${kind}"><div data-cds-part="composer-card">
  <input data-testid="chat-input" aria-label="Your question" placeholder="${hint}" value="${value}" maxlength="140" autocomplete="off"><button aria-label="Send message">Send ${arrow}</button></div></fieldset></form>`;
const hour = new Date().getHours();
const hello = ask.get('show') === 'card' && ask.get('name') || (hour < 5 ? 'Still up?' : hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening');

const answer = `<p>This chat is a stand-in, so everyone gets the same answer. The theme is the real one. What you just watched is what you would see while Claude thinks.</p>
<p><strong>And now it goes quiet.</strong> A theme can show off until there are words to read. After that it stays out of the way.</p>
<p>Ask again, or put something else on.</p>`;

const wait = ms => new Promise(r => setTimeout(r, ms));
let turn = 0;
const small = innerWidth < 640, [long, short] = { swallowed: ['Should I text my ex?'], 'your-majesty': ['Should I get bangs?'], company: ['Do cats actually like us?', 'Do cats like us?'], uphill: ['Will my thesis ever be finished?', 'Is my thesis done yet?'], 'eight-arms': ['Where does an octopus keep its brain?', 'Do octopuses dream?'], 'heavy-lifting': ['How do I survive a group project?', 'Who did all the slides?'], 'night-shift': ['How do I survive a group project?', 'Who did all the slides?'], 'night-road': ['Why do I think better at night?', 'Why am I still up?'], divalicious: ['What goes with burgundy velvet?', 'What goes with velvet?'], vellum: ['Why did monks write in red?', 'Why write in red?'], rubric: ['Why did monks write in red?', 'Why write in red?'], offshore: ['Why does the sea calm people down?', 'Why is the sea salty?'] }[id] ?? ['Why does the way home always feel shorter?', 'Why is the sea salty?'];
const question = small && short || long;

const home = () => { turn++; column.innerHTML = `<main data-layout="home"><div data-greets><div><div data-greeting-line></div></div></div>
  <div id="dock" data-busy="false">${composer('new', 'Ask it anything', question)}</div></main>`; const line = column.querySelector('[data-greeting-line]'); line.textContent = hello;
  if (ask.get('show') === 'card') line.style.cssText = 'font-size:78px!important;line-height:1!important;letter-spacing:-.02em;white-space:nowrap'; };

home();
if (['thinking', 'reading'].includes(ask.get('show'))) queueMicrotask(() => send(question, ask.get('show')));

document.addEventListener('submit', e => { e.preventDefault(); const said = e.target.querySelector('input').value.trim(); if (said) send(said); });
// hold: 'thinking' stays there, 'reading' skips straight to the answer
async function send(said, hold) {
  const mine = ++turn;
  column.innerHTML = `<main data-layout="home" data-holds-transcript="true"><div data-autoscroll-container><div data-turns><div>
    <article data-perf-row="human"><div data-cds="UserMessage"><div class="cds-message-bubble"><p style="margin:0"></p></div></div></article>
    <article data-perf-row="assistant" data-perf-row-streaming="true" aria-live="polite"><div class="wait">Thinking</div></article></div></div>
    <div id="dock" data-busy="true">${composer('reply', 'Reply')}<div data-chat-covered-edge></div><div data-chat-content-end-edge></div></div></div></main>`;
  column.querySelector('.cds-message-bubble p').textContent = said;
  const [dock, reply, button] = ['#dock', 'article[data-perf-row=assistant]', 'button'].map(s => column.querySelector(s));
  button.disabled = true;
  if (hold === 'thinking') return;
  if (!hold) await wait(!live && !file && id === 'quiet-page' ? 1600 : 7600);
  if (mine !== turn) return;
  reply.innerHTML = `<div class="standard-markdown">${answer}</div>`;
  const parts = [...reply.firstChild.children];
  parts.forEach((p, i) => { p.hidden = i > 0; });
  for (const p of parts.slice(1)) { if (!hold) await wait(1100); p.hidden = false; }
  if (!hold) await wait(900);
  if (mine !== turn) return;
  dock.dataset.busy = reply.dataset.perfRowStreaming = 'false';
  button.disabled = false;
}
if (live) addEventListener('message', e => {
  if (e.source !== parent) return;
  if (typeof e.data?.css === 'string') dress.textContent = e.data.css;
  if (e.data?.show === 'home') home();
  if (['thinking', 'reading'].includes(e.data?.show)) send(question, e.data.show);
});
parent.postMessage({ dressCode: 'ready' }, '*');
if (live) addEventListener('message', e => { if (e.source === parent && e.data?.hello) parent.postMessage({ dressCode: 'ready' }, '*'); });
