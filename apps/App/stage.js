// Runs beside the page, not in it. It puts the theme on, keeps it on, and does the small things that make a page feel like an app.
// It reads no words and sends nothing anywhere. All it tells the app is: home, chat or busy, and "sent" when you press Send.
(() => {
  const say = text => webkit.messageHandlers.stage.postMessage(text);
  // How much of the page is free under the box you are about to write in, so the page moves up just enough for the keyboard.
  if (!window.dressFocus) {
    window.dressFocus = true;
    document.addEventListener('focusin', e => {
      if (!e.target.matches?.('[contenteditable=true],textarea,input,select')) return;
      const free = innerHeight - e.target.getBoundingClientRect().bottom;
      say(`focus ${Math.round(free > innerHeight * .42 ? free : 0)}`);
    }, true);
  }
  if (window.dressCode || !/(^|\.)(claude\.ai|chatgpt\.com)$/.test(location.hostname)) return;
  // <shared: the Mac app uses this part too, see tools/looks.mjs>
  // A page may keep a copy of every sheet it finds, ours too. Then the last theme would stay on under the next one, so copies go: the first rule says whose it is.
  const MARK = '#dress-code-mark', sheet = new CSSStyleSheet(), copy = s => s !== sheet && s.cssRules[0]?.selectorText === MARK;
  const on = () => { const all = [...document.adoptedStyleSheets]; if (!all.includes(sheet) || all.some(copy)) document.adoptedStyleSheets = [...all.filter(s => s !== sheet && !copy(s)), sheet]; };
  // ---- a light touch ----
  // Most of what a theme asks about the page is one of a few questions, like "is it answering?". When the style sheet asks them itself, the phone goes over
  // the whole chat each time a letter changes. So they are asked here, only when something that matters has changed, and the answers go on the page as short notes.
  // Each note weighs as much as the question did, so the rules keep their order.
  const asks = new Map();
  const weigh = sel => {
    let best = [0, 0, 0], now = [0, 0, 0], i = 0, fresh = true; const more = (a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
    const inside = () => { let d = 1, j = i; for (; d && i < sel.length; i++) d += (sel[i] === '(') - (sel[i] === ')'); return sel.slice(j, i - 1); };
    while (i < sel.length) {
      const c = sel[i];
      if (c === ',') { if (more(now, best) > 0) best = now; now = [0, 0, 0]; fresh = true; i++; }
      else if (c === '[') { now[1]++; i = sel.indexOf(']', i) + 1; fresh = false; }
      else if (c === '#' || c === '.') { now[c === '#' ? 0 : 1]++; i++; while (/[\w-]/.test(sel[i] ?? '')) i++; fresh = false; }
      else if (c === ':') { const m = /^::?[\w-]+/.exec(sel.slice(i, i + 40))[0]; i += m.length; if (sel[i] === '(') { i++; const w = inside(); if (/^:(is|not|has)$/.test(m)) { const g = weigh(w); now = now.map((v, k) => v + g[k]); } else if (m !== ':where') now[1]++; } else now[m[1] === ':' ? 2 : 1]++; fresh = false; }
      else if (/[\s>+~]/.test(c)) { fresh = true; i++; }
      else if (/[\w]/.test(c)) { if (fresh) now[2]++; i++; while (/[\w-]/.test(sel[i] ?? '')) i++; fresh = false; }
      else i++;
    }
    return more(now, best) > 0 ? now : best;
  };
  const hoist = css => {
    let out = '', from = 0, i = 0;
    while ((i = css.indexOf(':has(', i)) >= 0) {
      let j = i, deep = 0; for (; j > 0; j--) { const c = css[j - 1]; if (c === ')' || c === ']') deep++; else if (c === '(' || c === '[') { if (deep) deep--; } else if (!deep && /[\s,>+~{}]/.test(c)) break; }
      let k = i + 5, d = 1; for (; d && k < css.length; k++) d += (css[k] === '(') - (css[k] === ')');
      const q = css.slice(i + 5, k - 1).trim();
      if (!/^(html|:root|#root)(?![\w-])/.test(css.slice(j, j + 8)) || /^[>+~]/.test(q)) { i += 5; continue; }
      if (!asks.has(q)) asks.set(q, asks.size);
      const [a, b, c] = weigh(q);
      out += `${css.slice(from, i)}:is([data-dc-q${asks.get(q)}],${'x '.repeat(Math.max(0, c - 1))}${c ? 'x' : ''}${'#x'.repeat(a)}${'.x'.repeat(b) || (a || c ? '' : '.x')})`; from = i = k;
    }
    return out + css.slice(from);
  };
  const answer = () => {
    const on = [document.documentElement, document.getElementById('root')].filter(Boolean);
    for (const [q, n] of asks) { let yes = false; try { yes = !!document.querySelector(q); } catch { } for (const e of on) if (e.hasAttribute(`data-dc-q${n}`) !== yes) e.toggleAttribute(`data-dc-q${n}`, yes); }
  };
  // A new theme is simply there. Its pictures don't slide in from where the last theme had them
  const FRESH = 'html[data-dc-new] *,html[data-dc-new] *::before,html[data-dc-new] *::after{transition:none!important}';
  const fresh = () => { const h = document.documentElement; h.setAttribute('data-dc-new', ''); setTimeout(() => h.removeAttribute('data-dc-new'), 120); };
  // </shared>

  const has = s => !!document.querySelector(s), writing = () => document.activeElement?.matches?.('[contenteditable=true],textarea,input') ? document.activeElement : null;
  let last = '', waited = 0;
  let lifted = 0, held = null, kept = [], later = 0, stirred = 0;
  const set = (e, k, v) => { kept.push([e, k, e.style.getPropertyValue(k), e.style.getPropertyPriority(k)]); e.style.setProperty(k, v, 'important'); };
  const undo = list => { while (list.length) { const [e, k, v, p] = list.pop(); v ? e.style.setProperty(k, v, p) : e.style.removeProperty(k); } };
  const chat = () => [...document.querySelectorAll(ROOM)].find(e => { const b = e.getBoundingClientRect(); return b.width > innerWidth * .6 && b.height > innerHeight * .3; });
  // the words of the chat, without the writing line
  const words = room => { let e = room?.querySelector('article[data-perf-row],[data-virtualized-turn],[data-user-message-bubble]'); while (e && e.parentElement !== room && !e.parentElement.querySelector(FOOT)) e = e.parentElement; return e; };
  // What you just sent stands at the top with its answer under it. The page does that by itself, but the keyboard going down makes it lose its way
  const SAID = 'article[data-perf-row=human],[data-message-author-role=user],[data-message-role=user]', said = room => { const all = room.querySelectorAll(SAID); return all[all.length - 1]; };
  const arrive = (room, was) => {
    const go = () => {
      const e = said(room); if (!e || down || lifted || !room.isConnected) return;
      const a = room.getBoundingClientRect(), top = e.getBoundingClientRect().top;
      if (was !== undefined) { room.scrollTop += top - was; was = undefined; }
      const off = e.getBoundingClientRect().top - a.top - 52;
      if (off < -44 || off > 40) room.scrollTo({ top: room.scrollTop + off, behavior: 'smooth' });
    };
    requestAnimationFrame(() => requestAnimationFrame(go)); setTimeout(go, 700); setTimeout(go, 1500);
  };
  // While you write, the part of the chat that has gone up behind the clock is taken off its top, so everything in it can still be scrolled to where you see it.
  // Nothing inside the chat is touched, and if the writing line would move even a little, all of it is put back.
  const hold = by => {
    const room = chat() ?? held; if (!room) { undo(kept); held = null; document.documentElement.removeAttribute('data-dc-up'); return; }
    const text = words(room), foot = document.querySelector(FOOT), top = e => e?.getBoundingClientRect().top ?? 0, end = e => e?.getBoundingClientRect().bottom ?? 0;
    // you sent something, and the page is on its way to it. Touching its place now would stop it halfway
    if (!by && has('#dock[data-busy=true],[data-talvt-turn-state=in_progress],[data-message-streaming]')) { const spot = said(room)?.getBoundingClientRect().top; undo(kept); held = null; document.documentElement.removeAttribute('data-dc-up'); at = null; arrive(room, spot); return; }
    const was = top(text), base = end(foot), spot = room.scrollTop;
    undo(kept); held = null;
    if (by) {
      const a = room.getBoundingClientRect(), c = getComputedStyle(room), extra = c.boxSizing === 'border-box' ? 0 : a.height - parseFloat(c.height), tall = `${a.height - by - extra}px`;
      if (a.height - by > 120) {
        set(room, 'margin-top', `${(parseFloat(c.marginTop) || 0) + by}px`); for (const k of ['height', 'min-height', 'max-height']) set(room, k, tall);
        held = room;
        room.scrollTop = spot + top(text) - was;
        const b = room.getBoundingClientRect();
        if (Math.abs(b.top - a.top - by) > 1.5 || Math.abs(b.bottom - a.bottom) > 1.5 || (Math.abs(end(foot) - base) > 2 && Math.abs(end(foot) - b.bottom) > 2)) { undo(kept); room.scrollTop = spot; }
      }
    }
    document.documentElement.toggleAttribute('data-dc-up', !!kept.length);
    if (!text) return;
    if (Math.abs(top(text) - was) > .5) room.scrollTop += top(text) - was;
    at = null;
    // a short chat has nowhere to scroll, so its words glide to their place as the keyboard moves
    const left = top(text) - was;
    if (Math.abs(left) > 2) text.animate([{ translate: `0 ${-left}px` }, { translate: '0 0' }], { duration: 400, easing: 'cubic-bezier(.2,.8,.2,1)' });
  };
  window.dressCode = {
    // the page has gone this far up to make room for the keyboard
    lift(by) {
      if (by === lifted && (!by || later || held?.isConnected)) return;
      if (by !== lifted) { aside(false); quiet = Date.now() + 1200; run = 0; } lifted = by; document.documentElement.toggleAttribute('data-dc-write', by > 0);
      // While the keyboard is on its way, or you are scrolling, nothing is moved around. In a chat longer than the page you can't tell the difference
      clearTimeout(later); later = 0;
      const room = by && chat();
      if (room && room.scrollHeight > room.clientHeight + by) { const wait = ms => { later = setTimeout(() => { if (down || Date.now() - stirred < 300) wait(150); else { later = 0; hold(lifted); } }, ms); }; wait(560); } else hold(by);
    },
    wear(css) {
      asks.clear(); fresh(); sheet.replaceSync(`${MARK}{color:red}` + hoist(css) + FRESH); on(); answer(); last = sig = '';
      // ChatGPT's small page keeps pieces of the last picture on the glass unless it is laid out again
      const r = document.getElementById('web-mobile-root'); if (r && !writing()) requestAnimationFrame(() => { r.style.display = 'none'; void r.offsetHeight; r.style.removeProperty('display'); });
    },
    // a swipe from the left edge: the list of chats if the page has one, or back
    drawer() {
      const button = [...document.querySelectorAll('button[aria-label]')].find(b => { const r = b.getBoundingClientRect(); return /side ?bar|^(open |close )?menu$/i.test(b.getAttribute('aria-label')) && r.width && r.top < 140 && r.left < innerWidth; });
      button ? button.click() : history.back();
    },
  };
  // For when something looks off: the shape of the page around the writing line. Names of parts, sizes and colors, and none of your words.
  const part = (e, deep) => {
    const c = getComputedStyle(e), b = e.getBoundingClientRect(), a = getComputedStyle(e, '::after');
    const names = [...e.attributes].filter(x => /^(data-|role$|aria-label$)/.test(x.name)).map(x => x.name === 'aria-label' ? '' : `${x.name.slice(0, 40)}${/^[a-z][a-z-]{0,22}$/i.test(x.value) ? '=' + x.value : ''}`).filter(Boolean).slice(0, 8).join(' ');
    return `${'  '.repeat(deep)}${e.tagName.toLowerCase()}${/^[a-z-]{1,20}$/i.test(e.id) ? '#' + e.id : ''} [${names}] ${c.position} z${c.zIndex} ${c.overflowY} bg ${c.backgroundColor}${c.backgroundImage === 'none' ? '' : '+image'} ${[b.left, b.top, b.width, b.height].map(Math.round).join(' ')}${a.content === 'none' ? '' : ` after(${a.position} ${a.top} ${a.backgroundColor})`}`;
  };
  window.dressCode.tidy = css => { const out = hoist(css); answer(); return out; };
  window.dressCode.pace = () => new Promise(done => { let n = 0, long = 0, was = performance.now(); const first = was, step = t => { n++; long = Math.max(long, t - was); was = t; if (t - first < 1500) requestAnimationFrame(step); else done(`${Math.round(n / (t - first) * 1000)} pictures a second, longest wait ${Math.round(long)} ms, own look ${worst.toFixed(1)} ms, ${document.querySelectorAll('*').length} parts, film ${window.dressCode.reel ?? '-'} ${far ? (far.paused ? 'rests' : 'runs') : ''}`); }; requestAnimationFrame(step); });
  window.dressCode.outline = () => {
    const wide = [...document.querySelectorAll('body *')].filter(e => { const b = e.getBoundingClientRect(); return b.width && b.right > innerWidth + 8 && !e.closest('pre,table,svg'); }).slice(0, 12), box = document.querySelector('[data-cds-part=composer-card],[data-composer-surface-variant]') ?? document.querySelector('[contenteditable=true],textarea'), out = [`${location.hostname} ${innerWidth}x${innerHeight} at ${devicePixelRatio}, ${visualViewport.scale}, seen ${Math.round(visualViewport.height)} from ${Math.round(visualViewport.offsetTop)}, long ${document.documentElement.scrollHeight} ${document.body.scrollHeight}, scrolled ${Math.round(scrollY)}, lifted ${lifted}${lifted ? held && kept.length ? ' held' : ' let go' : ''}, chat ${(r => r && [r.scrollTop, r.scrollHeight, r.clientHeight].map(Math.round).join(' '))(chat())}, ${document.querySelector('meta[name=viewport]')?.content}`];
    const up = []; for (let e = box; e; e = e.parentElement) up.unshift(e);
    up.forEach((e, i) => out.push(part(e, i)));
    const down = (e, deep, left) => { if (left) for (const k of [...e.children].slice(0, 14)) { out.push(part(k, deep)); down(k, deep + 1, left - 1); } };
    for (const top of [document.querySelector('#dock'), document.querySelector('main header') ?? document.querySelector('header')]) if (top) { out.push('--'); out.push(part(top, 0)); down(top, 1, 3); }
    const talk = words(chat()); if (talk) { out.push('-- the chat'); const line = []; for (let e = talk; e && e.tagName !== 'BODY'; e = e.parentElement) line.unshift(e); line.forEach((e, i) => { const c = getComputedStyle(e); out.push(`${part(e, i)} ${c.display} ${c.flexDirection} p ${c.padding} m ${c.margin} min ${c.minHeight}`); }); for (const e of [...chat().children, ...talk.parentElement.children].slice(0, 12)) out.push(part(e, 1)); }
    // the small sign that something is happening, and how it moves
    const sparks = [...document.querySelectorAll('main span[style*="background-image"],[data-cds=TurnStatus] :is(span,div,svg,canvas)')].slice(-14);
    if (sparks.length) { out.push('-- the sign'); for (const e of sparks) { const c = getComputedStyle(e), w = e.getAnimations?.() ?? []; out.push(`${part(e, 1)} size ${c.backgroundSize} at ${c.backgroundPosition} ${c.transform} ${c.translate} style(${(e.getAttribute('style') ?? '').replace(/url\([^)]*\/([^/)]*)\)/g, 'url(…/$1)').slice(0, 260)}) anim ${c.animationName} ${c.animationDuration} ${c.animationTimingFunction.slice(0, 40)} ${w.map(a => `${a.constructor.name} ${a.playState} ${JSON.stringify(a.effect?.getKeyframes?.() ?? []).slice(0, 300)}`).join(' & ')} in ${e.parentElement.tagName} ${getComputedStyle(e.parentElement).overflow} ${Math.round(e.parentElement.getBoundingClientRect().width)}x${Math.round(e.parentElement.getBoundingClientRect().height)}`); } }
    // a page with a writing line in the middle of it, like a new piece of work in Code
    const land = document.querySelector('[data-code-composer-column=landing]'); if (land) {
      const more = e => { const c = getComputedStyle(e); return `${c.display} ${c.flexDirection} ${c.justifyContent} ${c.alignItems} flex ${c.flex} p ${c.padding} m ${c.margin} h ${c.minHeight}/${c.maxHeight} .${String(e.className?.baseVal ?? e.className).slice(0, 160)}`; };
      out.push('-- landing'); for (const m of document.querySelectorAll('main')) out.push(`${part(m, 0)} ${getComputedStyle(m).display}`);
      const line = []; for (let e = land.parentElement; e && !e.matches('[data-tile-overflow-anchor]'); e = e.parentElement) line.unshift(e); line.forEach((e, i) => out.push(`${part(e, i)} ${more(e)}`));
      const all = (e, deep) => { out.push(`${part(e, deep)} ${more(e)}`); if (deep < 11 && !e.matches('svg,[data-cds-part=composer-card]')) for (const k of e.children) all(k, deep + 1); }; all(land, 1);
    }
    for (const b of document.querySelectorAll('main button')) if (/scroll|latest/i.test(b.getAttribute('aria-label') ?? '') || b.matches('[data-jump-to-latest]')) { out.push('-- the way down'); const line = []; for (let e = b; e && e.tagName !== 'MAIN'; e = e.parentElement) line.unshift(e); line.forEach((e, i) => { const c = getComputedStyle(e); out.push(`${part(e, i)} ${c.display} bottom ${c.bottom} ${c.translate} ${c.transform} ${e.getAttribute('aria-label') ?? ''}`); }); }
    out.push('-- floating'); for (const e of [...document.body.children].filter(e => e.id !== 'root' && !/^(SCRIPT|STYLE|LINK|NOSCRIPT)$/.test(e.tagName)).slice(-8)) { out.push(part(e, 0)); down(e, 1, 4); }
    const big = [...document.querySelectorAll('img')].filter(e => { const b = e.getBoundingClientRect(); return b.width > innerWidth * .5 && b.right > 0 && b.left < innerWidth && b.bottom > 0 && b.top < innerHeight && !e.closest(`${ROOM},article`); }).at(-1);
    if (big) { out.push(`-- a picture ${!!shown()}`); const line = []; for (let e = big; e && e.tagName !== 'BODY'; e = e.parentElement) line.unshift(e); line.forEach((e, i) => { const c = getComputedStyle(e); out.push(`${part(e, i)} ${c.display} ${c.pointerEvents} scroll ${e.scrollHeight}/${e.clientHeight} buttons ${e.querySelectorAll('button').length}`); }); out.push(`src ${(big.currentSrc || big.src).slice(0, 60)}`); }
    const over = [...document.querySelectorAll('[role=dialog]')].at(-1); if (over) { out.push('-- on top'); out.push(part(over, 0)); down(over, 1, 6); }
    if (wide.length) { out.push('-- wider than the glass'); for (const e of wide) out.push(part(e, 1)); }
    return out.join('\n').slice(0, 60000);
  };
  // A plain box behind the writing line would hide the picture. If the theme draws its own fade there, the box goes.
  const unbox = () => {
    const card = document.querySelector('main[data-holds-transcript] #dock [data-cds-part=composer-card]'), dock = card?.closest('#dock');
    if (!dock || getComputedStyle(dock, '::after').content === 'none') return;
    for (let e = card.parentElement; e && e.tagName !== 'MAIN'; e = e.parentElement) {
      const b = e.getBoundingClientRect();
      if (b.width > innerWidth * .9 && b.height < innerHeight * .6 && !/, 0\)$|transparent/.test(getComputedStyle(e).backgroundColor)) e.style.setProperty('background-color', 'transparent', 'important');
    }
  };
  // The page is exactly as wide as the glass and never zooms by itself. Left alone, an iPhone stretches the page when one thing on it is too wide.
  // The app has a setting for bigger words.
  // For bigger words the page is laid out for a narrower phone, and that fills the glass. So everything still fits.
  let stretched = 0, cut = 0, size = GLASS_SIZE;
  const still = () => {
    const m = document.querySelector('meta[name=viewport]'); if (!m) return false;
    const wide = Math.round(screen.width / size), s = size === 1 ? 1 : Math.floor(screen.width / wide * 1e5) / 1e5;
    const ours = `width=${size === 1 ? 'device-width' : wide}, initial-scale=${s}, minimum-scale=${s}, maximum-scale=${s}, user-scalable=no, shrink-to-fit=no`;
    if (!m.content.endsWith(ours)) { m.content = `${/viewport-fit\s*=\s*cover/.test(m.content) ? 'viewport-fit=cover, ' : ''}${ours}`; stretched = 0; }
    // stretched anyway? Change the setting a little and put it back, and the iPhone measures again. Never take it away: for a moment the page then no longer asks for
    // the whole glass, and now and then an iPhone stays with that and leaves out the clock and the home bar
    else if (innerWidth > wide * 1.03 && ++stretched < 6) { const was = m.content; m.content = was.replace(/maximum-scale=[\d.]+/, `maximum-scale=${s * 1.2}`); requestAnimationFrame(() => { m.content = was; }); }
    // shorter than the glass all the same? Only the app can put that right
    else if (/ edge full/.test(last) && !lifted && innerWidth < innerHeight && screen.height / size - innerHeight > 24 && ++cut < 9) say('short');
    return true;
  };
  window.dressCode.size = n => { size = n; still(); };
  if (!still()) { const early = new MutationObserver(() => { if (still()) early.disconnect(); }); early.observe(document, { childList: true, subtree: true }); }
  // Send: a tick under your thumb, and the keyboard goes down at once.
  /* copy, edit and the rest wait under the newest answer. Tap any other message and its own come up */
  document.addEventListener('click', e => {
    const at = e.target.closest?.('article[data-perf-row]'), was = document.querySelector('[data-dc-near]');
    if (e.target.closest?.('button,a,input,textarea,[contenteditable=true]') || String(getSelection?.() ?? '')) return;
    if (was) was.removeAttribute('data-dc-near');
    if (at && at !== was) at.setAttribute('data-dc-near', '');
  }, { capture: true, passive: true });
  document.addEventListener('click', e => {
    const b = e.target.closest?.('button');
    if (!b || b.disabled || !(/^send\b/i.test(b.getAttribute('aria-label') ?? '') || b.dataset.testid === 'send-button')) return;
    say('sent'); setTimeout(() => writing()?.blur(), 60);
  }, true);
  // Three pages side by side: your chats, the chat, the themes. From the chat, a swipe in from the right edge opens the themes and one from the left edge opens your chats.
  // With your chats open, a swipe to the left anywhere pushes them away again, under your finger, and you are back in the chat. Another one is needed for the themes.
  let push = null;
  const list = () => {
    const nav = [...document.querySelectorAll('nav')].find(n => { const r = n.getBoundingClientRect(); return r.width > innerWidth * .6 && r.height > innerHeight * .5 && r.left > -20 && r.left < innerWidth * .3 && n.contains(document.elementFromPoint(r.left + r.width / 2, innerHeight * .5)); }); if (!nav) return;
    let panel = nav; for (let p = nav.parentElement; p && p !== document.body && !p.querySelector('main') && Math.abs(p.getBoundingClientRect().width - nav.getBoundingClientRect().width) < 4; p = p.parentElement) panel = p;
    const shut = panel.querySelector('[data-phone-sheet-close]') ?? [...panel.querySelectorAll('button')].find(b => /^(close|hide)\b/i.test(b.getAttribute('aria-label') ?? '') && b.offsetWidth); return shut && { panel, shut };
  };
  const moved = (x, time) => { const s = push.panel.style; s.setProperty('transition', time ? `translate ${time}ms cubic-bezier(.3,.75,.3,1)` : 'none', 'important'); s.setProperty('translate', typeof x === 'number' ? `${x}px 0` : x, 'important'); };
  const clear = p => { for (const k of ['transition', 'translate']) p.style.removeProperty(k); };
  const letGo = e => {
    if (!push) return; const was = push, t = e.changedTouches?.[0], by = t ? t.clientX - was.x : 0;
    if (was.on) {
      if (e.type === 'touchend' && (by < innerWidth * -.3 || was.speed < -.35)) { say('drawer'); moved('-104% 0', 190); setTimeout(() => { was.shut.click(); setTimeout(() => clear(was.panel), 600); }, 180); }
      else { moved(0, 260); setTimeout(() => clear(was.panel), 280); }
    }
    push = null;
  };
  document.addEventListener('touchstart', e => { const t = e.touches[0], open = e.touches.length === 1 && list(); push = open ? { ...open, x: t.clientX, y: t.clientY, at: t.clientX, time: e.timeStamp, speed: 0, on: false } : null; }, { capture: true, passive: true });
  document.addEventListener('touchmove', e => {
    if (!push) return; const t = e.touches[0], by = t.clientX - push.x, down = Math.abs(t.clientY - push.y);
    if (!push.on) { if (down > 14 && down > -by) { push = null; return; } if (by > -12 || -by < down * 1.3) return; push.on = true; }
    const ms = e.timeStamp - push.time; if (ms > 0) push.speed = push.speed * .4 + (t.clientX - push.at) / ms * .6; push.at = t.clientX; push.time = e.timeStamp; moved(Math.min(0, by + 12));
  }, { capture: true, passive: true });
  document.addEventListener('touchend', letGo, { capture: true, passive: true }); document.addEventListener('touchcancel', letGo, { capture: true, passive: true });
  let edge = null;
  document.addEventListener('touchstart', e => { const t = e.touches[0]; edge = push ? null : e.touches.length > 1 ? null : t.clientX > innerWidth - 24 ? [-1, t.clientX, t.clientY] : t.clientX < 24 ? [1, t.clientX, t.clientY] : null; }, { capture: true, passive: true });
  document.addEventListener('touchmove', e => {
    if (!edge) return; const t = e.touches[0], [way, x, y] = edge, across = (t.clientX - x) * way, down = Math.abs(t.clientY - y);
    if (down > 26 && down > across) edge = null; else if (across > 46) { edge = null; if (way < 0) say('wardrobe'); else { say('drawer'); window.dressCode.drawer(); } }
  }, { capture: true, passive: true });
  // Scroll, and the writing line steps aside to give you the whole page. It comes back at the end of the chat, when you turn round, or when you tap.
  const ROOM = '[data-autoscroll-container],[data-app-action-timeline-scroll]', FOOT = '#dock,[data-thread-scroll-footer]';
  let quiet = 0, away = false, hid = 0, keep = 0, aim = 0, run = 0, at = null, down = false, until = 0, tap = null;
  const draft = () => [...document.querySelectorAll('[data-cds-part=composer-card] :is([contenteditable=true],textarea),[data-composer-surface-variant] :is([contenteditable=true],textarea)')].some(e => e.dataset.docEmpty !== 'true' && (e.value ?? e.textContent).trim());
  let slide = null;
  const aside = on => {
    if (on === away) return; away = on;
    const root = document.documentElement, foot = document.querySelector(FOOT), top = () => foot?.getBoundingClientRect().top ?? 0, was = top(), low = foot && /sticky|absolute|fixed/.test(getComputedStyle(foot).position);
    slide?.cancel(); slide = null;
    if (on) { if (foot) root.style.setProperty('--dc-low', `${foot.offsetHeight + 52}px`); root.setAttribute('data-dc-away', low ? 'low' : ''); } else root.removeAttribute('data-dc-away');
    const by = was - top(); if (foot && Math.abs(by) > 1 && !matchMedia('(prefers-reduced-motion:reduce)').matches) slide = foot.animate([{ translate: `0 ${by}px` }, { translate: '0 0' }], { duration: 420, easing: 'cubic-bezier(.3,.85,.3,1)' });
  };
  document.addEventListener('touchstart', e => { down = true; tap = [e.touches[0].clientX, e.touches[0].clientY]; }, { capture: true, passive: true });
  document.addEventListener('touchend', e => {
    down = false; until = Date.now() + 1400;
    const t = e.changedTouches[0]; if (away && tap && Math.hypot(t.clientX - tap[0], t.clientY - tap[1]) < 8) { aside(false); keep = 0; }
  }, { capture: true, passive: true });
  document.addEventListener('scroll', e => {
    const s = e.target; if (!s.matches?.(ROOM)) return; stirred = Date.now();
    const y = s.scrollTop, by = at === null ? 0 : y - at; at = y;
    if (s.scrollHeight - y - s.clientHeight < 90 || y < 6) { aside(false); hid = keep = run = 0; return; }
    if (!by || !(down || Date.now() < until)) return;
    const way = Math.sign(by); if (way !== aim) { aim = way; run = 0; } run += Math.abs(by);
    if (run < 44 || lifted || Date.now() < quiet) return;
    if (away) { if (way !== hid) { aside(false); keep = way; } }
    else if (way !== keep && (document.querySelector(FOOT)?.offsetHeight ?? 999) < 250 && !draft()) { writing()?.blur(); aside(true); hid = way; keep = 0; }
  }, { capture: true, passive: true });

  // A picture you have opened. The app lays its own over it, which you can pull bigger with two fingers, and the page keeps its buttons.
  let pic = null;
  const shown = () => {
    const at = document.elementFromPoint(innerWidth / 2, innerHeight * .55); if (!at || at.closest(`${ROOM},article`)) return;
    const box = [at, ...up_(at)].find(p => { const r = p.getBoundingClientRect(); return r.height > innerHeight * .8 && r.width > innerWidth * .7 && p.querySelector('img') && p.querySelector('button'); }); if (!box || box.matches('#root,main') || box.querySelector(`${ROOM},[contenteditable=true]`)) return;
    const all = [...box.querySelectorAll('img')].map(img => ({ img, box, b: img.getBoundingClientRect() })).filter(({ img, b }) => img.complete && img.naturalWidth > 40 && b.width > innerWidth * .3 && b.height > 30 && Math.abs((b.left + b.right) / 2 - innerWidth / 2) < 24);
    return all.length === 1 ? all[0] : undefined; // several is a page with pictures on it, not a picture
  };
  const up_ = function* (e) { for (e = e.parentElement; e && e !== document.body; e = e.parentElement) yield e; };
  // Some pages put the button that closes a thing under the clock, where the iPhone takes the tap for itself. It comes down to where a thumb can have it, and gets bigger to touch.
  let clockLow = 0;
  const reach = () => {
    if (!clockLow) { const p = document.createElement('div'); p.style.cssText = 'position:fixed;visibility:hidden;height:env(safe-area-inset-top)'; document.documentElement.append(p); clockLow = p.getBoundingClientRect().height; p.remove(); if (!clockLow) return; }
    for (const box of new Set([...document.querySelectorAll('[role=dialog],[aria-modal=true]'), shown()?.box].filter(Boolean))) for (const b of box.querySelectorAll('button,a[href]')) {
      const r = b.getBoundingClientRect(); if (r.width < 8 || r.height < 8 || r.width > 120 || r.top + r.height / 2 > clockLow || r.bottom < 0 || r.right > innerWidth + 2 || r.left < 0) continue;
      let row = b; while (row.parentElement && row.parentElement !== box && row.parentElement.offsetHeight < 96 && row.parentElement.offsetHeight > 0) row = row.parentElement;
      const was = Number(row.dataset.dcReach ?? 0), by = was + Math.round(clockLow + 22 + 4 - (r.top + r.height / 2)); row.dataset.dcReach = by; row.style.setProperty('translate', `0 ${by}px`, 'important'); row.style.setProperty('z-index', '2147483000', 'important'); if (getComputedStyle(row).position === 'static') row.style.setProperty('position', 'relative', 'important');
      b.toggleAttribute('data-dc-thumb', true); if (getComputedStyle(b).position === 'static') b.style.setProperty('position', 'relative', 'important');
      b.style.setProperty('--dc-thumb', `${-Math.max(0, Math.ceil((48 - Math.min(r.width, r.height)) / 2))}px`);
    }
  };
  // whatever lies over it, a tap on it or close beside it is a tap on it
  document.addEventListener('click', e => {
    if (!e.isTrusted) return;
    for (const b of document.querySelectorAll('[data-dc-thumb]')) {
      const r = b.getBoundingClientRect(), pad = Math.max(6, (52 - Math.min(r.width, r.height)) / 2); if (!r.width || e.clientX < r.left - pad || e.clientX > r.right + pad || e.clientY < r.top - pad || e.clientY > r.bottom + pad) continue;
      if (!b.contains(e.target)) { e.preventDefault(); e.stopImmediatePropagation(); b.click(); } return;
    }
  }, true);
  const open_ = () => {
    reach();
    const now = shown();
    if (!now) { if (pic) { pic.img.style.removeProperty('opacity'); pic = null; say('picture gone'); } return; }
    const { img, b, box } = now, src = img.currentSrc || img.src, rest = pic?.img === img && pic.src === src;
    const buttons = [...box.querySelectorAll('button,a[href]')].map(e => e.getBoundingClientRect()).filter(r => r.width > 8 && r.height > 8 && r.right > 0 && r.left < innerWidth && r.bottom > 0 && r.top < innerHeight);
    const top = Math.max(0, ...buttons.filter(r => r.bottom <= b.top + 6 && r.bottom < innerHeight * .4).map(r => r.bottom + 9)), low = Math.min(innerHeight, ...buttons.filter(r => r.top >= b.bottom - 6 && r.top > innerHeight * .6).map(r => r.top - 9));
    const spot = [b.left, b.top, b.width, b.height, top, low].map(v => Math.round(v * 10) / 10), sig = spot.join();
    if (rest && pic.sig === sig) return;
    const holes = buttons.filter(r => r.top > top && r.bottom < low).map(r => [r.left, r.top, r.width, r.height]), note = { key: src.slice(0, 300), name: img.alt || '', spot, holes };
    if (rest) { pic.sig = sig; if (pic.sent) say(note); return; }
    if (pic) { pic.img.style.removeProperty('opacity'); }
    const mine = pic = { img, src, sig, box, sent: false };
    // its own bytes if the page lets us have them, and else what it looks like
    fetch(src).then(r => r.ok ? r.blob() : Promise.reject()).then(f => /svg/.test(f.type) ? Promise.reject() : new Promise((yes, no) => { const r = new FileReader(); r.onload = () => yes(r.result); r.onerror = no; r.readAsDataURL(f); })).catch(() => {
      const c = document.createElement('canvas'), k = Math.min(1, 4096 / Math.max(img.naturalWidth, img.naturalHeight)); c.width = img.naturalWidth * k; c.height = img.naturalHeight * k; c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); return c.toDataURL('image/png');
    }).then(url => { if (pic !== mine || !img.isConnected) return; mine.sent = true; say({ ...note, data: url.slice(url.indexOf(',') + 1) }); }).catch(() => {});
  };
  // the app has it, or you pulled it down to put it away
  window.dressCode.held = yes => {
    if (!pic) { say('picture gone'); return; }
    if (yes) { pic.img.style.setProperty('opacity', '0', 'important'); return; }
    const top = [...pic.box.querySelectorAll('button')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 8 && r.bottom < innerHeight * .25 && r.right <= innerWidth + 2; }).sort((a, b) => b.getBoundingClientRect().right - a.getBoundingClientRect().right)[0];
    (pic.box.querySelector('[data-testid=close-file-preview]') ?? top)?.click(); setTimeout(open_, 60); setTimeout(open_, 350);
    const was = pic; setTimeout(() => { if (pic === was && pic) { pic.img.style.removeProperty('opacity'); pic.sent = false; say('picture gone'); } }, 900); // it stayed open: then it is the page's own again
  };

  // A video. The page draws its own player in a wide box, whatever shape the video is, and its full-screen button asks for something a page on an iPhone can't have.
  // So the box takes the shape of the video, as big as there is room for, and the button opens the iPhone's own player.
  const WHOLE = /full.?screen|pantalla completa/i, named = b => `${b.getAttribute('aria-label') ?? ''} ${b.title ?? ''}`;
  const film = e => { for (let p = e, n = 0; p && n < 8 && !p.matches('main,article,body'); p = p.parentElement, n++) { const v = [...p.querySelectorAll('video')].find(v => !v.closest('[data-dc-film]')); if (v) return v; } };
  document.addEventListener('click', e => {
    const b = e.target.closest?.('button,[role=button]'), v = b && WHOLE.test(named(b)) && film(b); if (!v || !v.webkitEnterFullscreen) return;
    e.preventDefault(); e.stopImmediatePropagation(); v.play()?.catch(() => {});
    // it goes up once there is a first picture to show, or it comes out small
    let up = false; const go = () => { if (up) return; up = true; try { v.webkitEnterFullscreen(); } catch {} };
    if (v.readyState > 1) go(); else { v.addEventListener('loadeddata', () => setTimeout(go, 60), { once: true }); setTimeout(go, 1500); }
  }, true);
  document.addEventListener('webkitbeginfullscreen', () => say('whole on'), true); document.addEventListener('webkitendfullscreen', () => say('whole off'), true);
  const frame = () => {
    for (const v of document.querySelectorAll('video')) {
      if (!v.videoWidth || v.closest('[data-dc-film]')) continue;
      const b = v.getBoundingClientRect(), shape = v.videoWidth / v.videoHeight, all = [v];
      if (b.width < innerWidth * .5 || b.height < 60 || b.bottom < 0 || b.top > innerHeight || getComputedStyle(v).objectFit === 'cover') continue;
      for (let p = v.parentElement; p && p !== document.body; p = p.parentElement) { const r = p.getBoundingClientRect(); if (Math.abs(r.width - b.width) > 3 || Math.abs(r.height - b.height) > 3) break; all.push(p); }
      const host = all[all.length - 1], put = (e, o) => { for (const k in o) e.style.setProperty(k, o[k], 'important'); };
      if (Math.abs(b.width / b.height / shape - 1) > .03) for (const e of all) {
        if (/absolute|fixed/.test(getComputedStyle(e).position)) continue;
        put(e, { 'aspect-ratio': `${v.videoWidth}/${v.videoHeight}`, height: 'auto', 'max-height': 'none', width: e === host ? `min(100%,${Math.round(innerHeight * .72 * shape)}px)` : '100%' }); if (e === host) put(e, { 'margin-inline': 'auto', flex: 'none' });
      }
      // a player with no such button gets one
      const own = host.querySelector('.dc-whole'), theirs = [...host.querySelectorAll('button')].some(x => x !== own && WHOLE.test(named(x)));
      if (own && (theirs || v.controls)) own.remove(); else if (!own && !theirs && !v.controls && host !== v && v.webkitEnterFullscreen) {
        const k = document.createElement('button'); k.type = 'button'; k.className = 'dc-whole'; k.setAttribute('aria-label', 'Full screen'); k.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#fff" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7"/></svg>';
        put(k, { position: 'absolute', right: '4px', bottom: '4px', width: '44px', height: '44px', display: 'grid', 'place-items': 'center', background: 'none', border: '0', 'z-index': '5', filter: 'drop-shadow(0 1px 3px #000)' }); if (getComputedStyle(host).position === 'static') put(host, { position: 'relative' }); host.append(k);
      }
    }
  };
  document.addEventListener('loadedmetadata', e => { if (e.target.matches?.('video')) requestAnimationFrame(frame); }, true);

  // You left while it was still answering. The app waits here for as long as the iPhone lets it, and rings when the answer is done.
  window.dressCode.done = () => new Promise(yes => { let calm = 0; const t = setInterval(() => { sign(); calm = kind === 'busy' ? 0 : calm + 1; if (calm > 2) { clearInterval(t); yes(true); } }, 400); });

  // Where nothing scrolls, a swipe down puts the keyboard away.
  let pull = null;
  document.addEventListener('touchstart', e => { const t = e.touches[0]; pull = e.touches.length === 1 && writing() && !e.target.closest?.(`${ROOM},[contenteditable=true],textarea,input,[role=dialog],[role=menu],[role=listbox]`) ? [t.clientX, t.clientY] : null; }, { capture: true, passive: true });
  document.addEventListener('touchmove', e => {
    if (!pull) return; const t = e.touches[0], fall = t.clientY - pull[1]; if (fall > 34 && fall > Math.abs(t.clientX - pull[0]) * 1.5) { pull = null; writing()?.blur(); }
  }, { capture: true, passive: true });

  // Anything as wide as the glass that can be pushed sideways, can't.
  const steady = () => {
    for (let e = document.elementFromPoint(innerWidth / 2, innerHeight / 2); e && e !== document.body; e = e.parentElement) {
      if (e.scrollWidth <= e.clientWidth + 1 || e.clientWidth < innerWidth * .86 || /^(PRE|CODE|TABLE)$/.test(e.tagName)) continue;
      const c = getComputedStyle(e); if (/auto|scroll/.test(c.overflowX) && /auto|scroll/.test(c.overflowY) && e.scrollHeight > e.clientHeight + 40) { e.style.setProperty('overflow-x', 'hidden', 'important'); e.style.setProperty('touch-action', 'pan-y', 'important'); }
    }
  };
  // The page leaves a lot of nothing between the last words and the writing line. On a phone that is room for a few more lines, so most of it goes.
  // First the padding, then boxes with nothing in them, and then the writing line itself moves up over what is left, but never over a word.
  let tries = 0, where = '';
  const LEAF = 'p,li,pre,td,h1,h2,h3,span,button,a,small,svg,img';
  const seen = e => { const b = e.getBoundingClientRect(); return b.width > 4 && b.height > 4 && (e.matches('svg,img') || !!e.textContent.trim()); };
  const finalWord = (room, foot) => { const all = room.querySelectorAll(LEAF); let low = null, n = 0; for (let i = all.length - 1; i >= 0 && n < 60; i--) { const e = all[i]; if (foot.contains(e) || !seen(e)) continue; n++; if (!low || e.getBoundingClientRect().bottom > low.getBoundingClientRect().bottom) low = e; } return low; };
  const close = () => {
    const room = chat(), foot = room?.querySelector(FOOT), card = foot?.querySelector('[data-cds-part=composer-card],[data-composer-surface-variant]');
    if (!card || lifted || away || innerWidth > 639 || room.scrollHeight < room.clientHeight + 120 || has('#dock[data-busy=true],[data-talvt-turn-state=in_progress],[data-message-streaming]')) return;
    const key = `${location.pathname} ${room.querySelectorAll('article,[data-virtualized-turn]').length}`; if (where !== key) { where = key; tries = 0; } if (tries > 3) return;
    const low = finalWord(room, foot); if (!low) return;
    const rest = () => room.scrollHeight - room.scrollTop - room.clientHeight, bottom = () => low.getBoundingClientRect().bottom - rest();
    const high = () => Math.min(card.getBoundingClientRect().top, ...[...foot.querySelectorAll(LEAF)].filter(seen).map(e => e.getBoundingClientRect().top)), over = () => high() - bottom() - 30;
    const much = over(); if (much < 20 || much > 240) return; tries++; // more than that is not a gap but something still on its way
    const mine = [], base = foot.getBoundingClientRect().bottom, put = (e, k, v) => { mine.push([e, k, e.style.getPropertyValue(k), e.style.getPropertyPriority(k)]); e.style.setProperty(k, v, 'important'); };
    const up = (e, stop) => { const list = []; for (; e && e !== stop; e = e.parentElement) list.push(e); return list; }, mix = up(low, room).find(e => e.contains(foot)) ?? room;
    const below = up(low, mix), above = up(card.parentElement, foot.parentElement);
    for (const [list, sides] of [[below, ['padding-bottom', 'margin-bottom']], [above, ['padding-top', 'margin-top']]]) for (const e of list) for (const k of sides) {
      const v = parseFloat(getComputedStyle(e).getPropertyValue(k)), o = over(); if (v > 12 && o > 4) put(e, k, `${Math.max(0, v - o)}px`);
    }
    const empty = e => { const c = getComputedStyle(e), b = e.getBoundingClientRect(); return b.height > 12 && b.height < 200 && !/absolute|fixed/.test(c.position) && !e.contains(foot) && !e.contains(card) && !(e.matches(LEAF) && seen(e)) && ![...e.querySelectorAll(LEAF + ',input,textarea,video,canvas,iframe')].some(seen); };
    const shrink = e => { const o = over(), h = e.getBoundingClientRect().height; if (o < 5) return; for (const k of ['min-height', 'padding-top', 'padding-bottom']) put(e, k, '0px'); put(e, 'flex', 'none'); put(e, 'height', `${Math.max(0, h - o)}px`); };
    for (const e of below) for (let n = e.nextElementSibling; n; n = n.nextElementSibling) if (empty(n)) shrink(n);
    for (const e of [card, ...above]) if (e !== foot) for (let n = e.previousElementSibling; n; n = n.previousElementSibling) if (empty(n)) shrink(n);
    for (let n = foot.previousElementSibling; n && !n.contains(low); n = n.previousElementSibling) if (empty(n)) shrink(n);
    const clear = Math.min(over(), foot.getBoundingClientRect().top - bottom() - 6); if (clear > 10) put(foot, 'margin-top', `${(parseFloat(getComputedStyle(foot).marginTop) || 0) - clear}px`);
    // does it hold at both ends of the chat?
    const spot = room.scrollTop, off = [0, 1e7].some(y => { room.scrollTop = y; return Math.abs(foot.getBoundingClientRect().bottom - base) > 2; }); room.scrollTop = spot; at = null;
    if (off || high() - bottom() < 18) { undo(mine); tries = 9; }
  };
  // Text drawn see-through, for a shimmer, can't be read over a picture. It gets a color of its own.
  const solid = () => {
    if (!has('#dock[data-busy=true],[data-talvt-turn-state=in_progress],[data-message-streaming]')) return;
    const all = chat()?.querySelectorAll('span,p,div,button,small') ?? [];
    for (let i = all.length - 1, n = 0; i >= 0 && n < 120; i--, n++) { const e = all[i]; if (e.hasAttribute('data-dc-solid')) continue; const c = getComputedStyle(e); if (/text/.test(c.webkitBackgroundClip || c.backgroundClip) || /, 0\)$|transparent/.test(c.webkitTextFillColor)) e.setAttribute('data-dc-solid', ''); }
  };
  // If something out of sight makes the page longer than the glass, it can be cut off: the writing line is where it should be and the chat scrolls by itself.
  const fit = () => {
    const d = document.documentElement, all = d.clientHeight; if (writing() || d.hasAttribute('data-dc-fits') || Math.max(d.scrollHeight, document.body?.scrollHeight ?? 0) <= all + 2 || !has(ROOM)) return;
    const b = document.querySelector('[data-cds-part=composer-card],[data-composer-surface-variant]')?.getBoundingClientRect();
    if (b?.width && b.bottom + scrollY <= all + 2 && b.top > all * .4) d.setAttribute('data-dc-fits', '');
  };
  // How much of the bottom the writing line takes, so a picture can stand on it and not behind your words.
  let desk = 0;
  const measure = () => {
    if (away || writing()) return;
    const card = [...document.querySelectorAll('[data-cds-part=composer-card],[data-composer-surface-variant],[data-mobile-composer]')].find(e => { const b = e.getBoundingClientRect(); return b.width && b.top > innerHeight * .5; }); if (!card) return;
    // in a chat the cloth under the writing line starts a little above it, and a picture should stand on that
    const foot = card.closest(FOOT), cloth = foot && getComputedStyle(foot, '::after').content !== 'none' ? foot.getBoundingClientRect().top - 2 : 1e5;
    const now = Math.round(innerHeight - Math.min(card.getBoundingClientRect().top, cloth > innerHeight * .55 ? cloth : 1e5)); if (Math.abs(now - desk) > 2 && now < 320) { desk = now; document.documentElement.style.setProperty('--dc-desk', `${now}px`); }
  };
  // ---- the sea, and anything else that is a real film ----
  // The phone has a part of its own for playing film, so it costs almost nothing. One copy lies behind the words and one under the writing line.
  let reel = null, far = null, near = null, acts = [];
  const screen_ = way => { const v = document.createElement('video'); v.muted = v.loop = v.playsInline = v.disableRemotePlayback = v.disablePictureInPicture = true; for (const a of ['muted', 'playsinline', 'loop', 'aria-hidden']) v.setAttribute(a, 'true'); v.preload = 'auto'; way(v); return v; };
  const runs = (v, name) => v.paused && v.play().then(() => document.documentElement.setAttribute(name, ''), () => {});
  const roll = () => {
    const root = document.getElementById('root') ?? document.body, foot = document.querySelector('main[data-holds-transcript] #dock'), busy = foot?.dataset.busy === 'true', talk = !!foot && !(busy && !streaming());
    // films that each have their moment: one for the home page, one for while it works. A new moment starts at the beginning
    const now = busy && !streaming() ? 'busy' : document.querySelector('main[data-layout=home]:not([data-holds-transcript]),[data-code-composer-column=landing]') ? 'home' : '';
    for (const act of acts) {
      const on = act.when === now;
      if (on && !act.screen?.isConnected) { act.screen = screen_(act.way); act.screen.dataset.dcAct = act.when; root.append(act.screen); }
      if (!act.screen) continue;
      if (on && !act.on) { act.screen.currentTime = 0; } act.on = on; act.screen.toggleAttribute('data-on', on);
      if (on) { act.rest = 0; runs(act.screen, 'data-dc-film'); } else if (!act.screen.paused && ++act.rest > 2) act.screen.pause();
    }
    if (!reel) return;
    if (!far?.isConnected) { far = screen_(reel); far.dataset.dcFilm = 'far'; root.append(far); }
    if (foot && !near?.isConnected) { near = document.createElement('div'); near.dataset.dcFilm = 'near'; near.style.setProperty('--dc-film-x', `${40 - foot.getBoundingClientRect().left}px`); near.append(screen_(reel)); foot.append(near); }
    const b = near?.isConnected ? near.firstChild : null;
    // only what you can see is running
    if (b) runs(b, 'data-dc-film');
    if (talk && since > 20) { if (!far.paused) far.pause(); } else runs(far, 'data-dc-film');
    if (b && !b.paused && !far.paused && Math.abs(b.currentTime - far.currentTime) > .06 && b.readyState > 2 && far.readyState > 2) { if (talk) far.currentTime = b.currentTime; else b.currentTime = far.currentTime; }
  };
  window.dressCode.film = async films => {
    for (const e of [far, near, ...acts.map(a => a.screen)]) e?.remove(); far = near = reel = null; acts = []; document.documentElement.removeAttribute('data-dc-film');
    for (const { data, when } of films ?? []) {
      const raw = atob(data), bytes = new Uint8Array(raw.length); for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
      const blob = new Blob([bytes], { type: 'video/mp4' }); let url; const ways = [v => { v.src = url ??= URL.createObjectURL(blob); }, v => { v.src = `data:video/mp4;base64,${data}`; }, v => { v.srcObject = blob; }];
      for (const [i, way] of ways.entries()) {
        const v = screen_(way), fine = await new Promise(done => { v.onloadeddata = () => done(true); v.onerror = () => done(false); setTimeout(() => done(v.readyState > 1), 3000); v.load(); });
        v.removeAttribute('src'); v.load(); if (fine) { when ? acts.push({ when, way }) : reel = way; window.dressCode.reel = i; break; }
      }
    }
    roll();
  };

  // ---- the watch ----
  // Five short looks a second, each at a handful of things. The longer ones only after something has changed, and never while you type.
  let sig = '', since = 0, beat = 0, alive = false, nav = null, rows = null, kind = 'away';
  const streaming = () => { const m = document.querySelector('main'); if (!m) return false; if (rows?.root !== m) rows = { root: m, all: m.getElementsByTagName('article') }; const e = rows.all[rows.all.length - 1]; return e?.dataset.perfRowStreaming === 'true' && !!e.querySelector('.standard-markdown'); };
  const gpt = /chatgpt/.test(location.hostname), guest = () => !!document.getElementById('web-mobile-root');
  const sign = () => {
    if (gpt) { const t = document.querySelector('[data-talvt-turn-state=in_progress],[data-message-streaming]'), c = has('[data-turn-transcript],[data-app-shell]:not([data-new-conversation])'); kind = t ? 'busy' : c ? 'chat' : has('[data-streamed-home-composer],[data-default-home][data-new-conversation]') || !has('main') ? 'home' : 'away'; return `${kind} ${!!t?.querySelector('[data-response-body]') || !!t?.hasAttribute('data-assistant-content-started')} ${location.pathname}`; }
    const m = document.querySelector('main'), dock = document.getElementById('dock'), holds = m?.hasAttribute('data-holds-transcript'), busy = dock?.dataset.busy === 'true';
    if (!nav?.isConnected && !(beat % 5)) nav = document.querySelector('nav[aria-label=Sidebar]');
    kind = busy ? 'busy' : holds ? 'chat' : !m || m.dataset.layout === 'home' || has('[data-code-composer-column=landing]') ? 'home' : 'away';
    return [kind, !!m, m?.dataset.layout, holds, !!dock, busy && streaming(), nav?.hasAttribute('data-closed'), !!nav?.closest('[data-cut-down]'), !!dock?.querySelector('[data-cds=Banner]'), location.pathname].join(' ');
  };
  // what is at the top of the glass, so the strip behind the clock can match it
  const peek = () => {
    const top = document.elementFromPoint(innerWidth / 2, innerHeight * .09); let ground = '';
    for (let e = top; e && !ground; e = e.parentElement) { if (e.tagName === 'IFRAME') { ground = 'frame'; break; } const c = getComputedStyle(e).backgroundColor; if (!/, 0\)$|transparent/.test(c)) ground = c.replace(/\s/g, ''); }
    const now = [kind === 'home' && top?.closest('nav[aria-label=Sidebar],[role=dialog],[role=menu]') ? 'away' : kind, /viewport-fit\s*=\s*cover/.test(document.querySelector('meta[name=viewport]')?.content ?? '') ? 'edge' : 'inside', !gpt || guest() ? 'full' : 'under', ground].join(' ');
    if (now !== last) { if (!now.startsWith('chat') && !now.startsWith('busy')) aside(false); last = now; say(now); }
  };
  document.addEventListener('click', () => { for (const t of [90, 320, 700]) setTimeout(() => { if (alive) { look(); peek(); open_(); } }, t); }, true);
  // the sign that it is working goes on where it was when the page draws that row again
  document.addEventListener('animationstart', e => { if (e.animationName === 'dc-sign') for (const a of e.target.getAnimations()) if (a.animationName === 'dc-sign') a.startTime = 0; }, true);
  let worst = 0;
  const look = () => {
    const began = performance.now(), typing = !!writing(); beat++;
    if (!(beat % 5)) { on(); still(); }
    if (!alive) {
      // Nothing to see after fifteen seconds, or a blank page after four: say so, and the app loads it again.
      alive = !!document.querySelector('main') || !!document.body?.innerText.trim();
      if (!alive) { const blank = document.readyState === 'complete' && document.documentElement.outerHTML.length < 500; if (++waited === (blank ? 20 : 75)) say('empty'); return; }
    }
    const now = sign();
    if (now !== sig) { sig = now; since = 0; answer(); still(); } else if (!(++since % 60)) answer();
    if (since === 0 || since === 3 || !(since % 8)) roll();
    if (kind === 'busy' && since < 90 && since % 4 === 1) solid();
    // one at a time, so none of them is long enough to notice
    if (!typing && since < 100) { const turn = [1, 5, 10, 20, 40, 90].map(t => since - t).find(d => d >= 0 && d < 5); if (turn !== undefined) [unbox, measure, steady, fit, close][turn](); }
    if (lifted && !(beat % 3) && !held?.isConnected) window.dressCode.lift(lifted);
    if (since < 3 || (!typing && !(beat % 6))) peek();
    if (!typing && (pic || !(beat % 3))) open_();
    if (!typing && beat % 3 === 1) frame();
    // while it works, is there still nothing where the picture stands?
    if (kind === 'busy' && !(beat % 3)) { const e = rows?.all[rows.all.length - 1], b = e?.getBoundingClientRect(); let low = 0; if (b) for (const k of e.querySelectorAll('button,span,p,img')) { const c = k.getBoundingClientRect(); if (c.width > 4 && c.height > 4 && c.top < innerHeight) low = Math.max(low, c.bottom); } document.documentElement.toggleAttribute('data-dc-full', low > innerHeight * .46); }
    else if (kind !== 'busy') document.documentElement.removeAttribute('data-dc-full');
    worst = Math.max(worst * .98, performance.now() - began);
  };
  window.dressCode.wear(DRESS);
  say('picture gone'); setInterval(look, 200); look(); setTimeout(() => say('film'), 900);
})();
