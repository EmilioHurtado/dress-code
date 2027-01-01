const $ = s => document.querySelector(s);
const NAME = { claude: 'Claude', chatgpt: 'ChatGPT' };
(async () => {
  const [[tab], list] = await Promise.all([browser.tabs.query({ active: true, currentWindow: true }), looks()]);
  const site = siteOf(tab?.url);
  if (site) $('h1').textContent = `What should ${NAME[site]} wear?`;
  const paint = on => {
    const look = list.find(l => l.id === on);
    if (look) for (const k of ['page', 'q', 'a', 'mute', 'head']) document.documentElement.style.setProperty('--' + k, look.colors[k]);
    for (const b of $('#rack').children) b.setAttribute('aria-checked', b.dataset.id === on);
  };
  const first = await app({ ask: 'look' }), moves = $('#moves input'); moves.checked = !first.still;
  const put = async id => { paint(id); await wear(id, !moves.checked); await app({ wear: id, still: !moves.checked }); if (site) { await browser.tabs.reload(tab.id); window.close(); } else say(`It’s on. Open Claude or ChatGPT to see it.`); };
  const say = (text, ...more) => { $('#said').replaceChildren(text, ...more); $('#said').hidden = false; };
  $('#rack').replaceChildren(...list.map(l => {
    const b = Object.assign(document.createElement('button'), { type: 'button' }), name = Object.assign(document.createElement('span'), { textContent: l.name });
    b.dataset.id = l.id; b.setAttribute('role', 'radio'); b.append(Object.assign(new Image(), { src: `pic-${l.id}.jpg`, alt: '' }), name);
    b.addEventListener('click', () => put(l.id)); return b;
  }));
  $('#off').addEventListener('click', () => put('off'));
  paint(first.look ?? await wearing());
  moves.addEventListener('change', async () => put(first.look ?? await wearing()));
  // Safari asks you about each site. Until you have said yes, nothing can be dressed.
  const no = [];
  for (const s of Object.keys(SITES)) if (!await browser.permissions.contains({ origins: [SITES[s]] }).catch(() => true)) no.push(s);
  if (no.length) {
    const yes = Object.assign(document.createElement('button'), { type: 'button', textContent: `Let it dress ${no.map(s => NAME[s]).join(' and ')}` });
    yes.addEventListener('click', async () => { if (await browser.permissions.request({ origins: no.map(s => SITES[s]) })) { $('#said').hidden = true; if (no.includes(site)) browser.tabs.reload(tab.id); } });
    say('Safari asks first. Choose Always Allow. It warns about every add-on the same way; this one only adds styling and reads nothing.', yes);
  }
})();
