// The changing room: swap the stand-in chat, and let the page wear the same colors.
const room = document.querySelector('.fitting'), stage = document.querySelector('.stage');
document.querySelector('.rack').addEventListener('change', e => {
  const next = document.createElement('iframe'), name = e.target.nextElementSibling.textContent, tell = document.querySelector('#this');
  Object.assign(tell.dataset, { show: `wear/${e.target.value}/`, title: `${name}, a theme for Claude, ChatGPT and Gemini` }); tell.textContent = `Show someone ${name}`;
  e.target.parentElement.scrollIntoView({ inline: 'center', block: 'nearest', behavior: calm ? 'auto' : 'smooth' });
  next.title = stage.firstElementChild.title;
  next.src = `site/try.html?wear=${e.target.value}`;
  next.className = 'coming';
  stage.append(next);
  addEventListener('message', function ready(m) {
    if (m.source !== next.contentWindow || m.data?.dressCode !== 'ready') return;
    removeEventListener('message', ready);
    room.dataset.wear = e.target.value;
    next.classList.remove('coming');
    setTimeout(() => { for (const f of [...stage.children]) if (f !== stage.lastElementChild) f.remove(); }, 700);
  });
});

// The film strips: drag, hover or use the arrow keys. Each one plays through once when you first reach it.
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
for (const s of document.querySelectorAll('.study')) {
  const strip = s.querySelector('.strip'), slider = strip.querySelector('input'), n = +slider.max + 1;
  const show = f => s.style.setProperty('--at', f);
  let film;
  const stop = () => { clearInterval(film); film = 0; };
  slider.addEventListener('input', () => { stop(); show(+slider.value); });
  strip.addEventListener('pointermove', e => {
    stop();
    const box = strip.getBoundingClientRect();
    show(slider.value = Math.max(0, Math.min(n - 1, Math.floor((e.clientX - box.left) / box.width * n))));
  });
  if (calm) continue;
  new IntersectionObserver((seen, eye) => {
    if (!seen[0].isIntersecting) return;
    eye.disconnect();
    let f = 0;
    film = setInterval(() => { show(slider.value = ++f % n); if (f >= n * 3) stop(); }, 1000 / 12);
  }, { threshold: .6 }).observe(s.querySelector('.walk'));
}

// chrome:// addresses can't be links, so clicking this one copies it
for (const b of document.querySelectorAll('[data-copy]')) b.addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(b.dataset.copy); } catch { return; }
  b.classList.add('copied'); setTimeout(() => b.classList.remove('copied'), 1600);
});
