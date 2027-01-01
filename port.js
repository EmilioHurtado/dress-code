// Themes are written once, for Claude. This turns one into the same theme for ChatGPT.
// The two pages are built differently but have the same parts: a home screen, your question, the answer, a line to write on.
// So it only has to change the names. Rules about something ChatGPT doesn't have are left out.
const HOME = '[data-streamed-home-composer]', CHAT = '[data-turn-transcript]', WORK = '[data-talvt-turn-state=in_progress]', SAID = `${WORK} [data-response-body]`;
const FOOT = '[data-thread-scroll-footer]', CARD = '[data-composer-surface-variant]', OPEN = '[data-app-shell-sidebar-open=true]';

// in this order: the long names first
const NAMES = [
  // what is going on
  [':has(main[data-holds-transcript] #dock[data-busy=true])', `:has(${WORK})`],
  [':has(#dock[data-busy=true])', `:has(${WORK})`],
  [':has(article[data-perf-row-streaming=true] .standard-markdown)', `:has(${SAID})`],
  [':has(main[data-holds-transcript])', `:has(${CHAT})`],
  [':has(:is(main[data-layout=home]:not([data-holds-transcript]),[data-code-composer-column=landing]))', `:has(${HOME})`],
  [':has(:is(main[data-layout=home],[data-code-composer-column=landing]))', ':has([data-chatgpt-composer],#web-mobile-root)'],
  [':has(main[data-layout=home]:not([data-holds-transcript]))', `:has(${HOME})`],
  [':has(main[data-layout=home])', ':has([data-chatgpt-composer],#web-mobile-root)'],
  ['html:has(nav[aria-label=Sidebar]:not([data-closed],[data-cut-down],[data-cut-down] *))', `html:has(${OPEN})`],
  // where things are
  ['main[data-holds-transcript] #dock[data-busy=true]', `html:has(${WORK}) ${FOOT}`],
  ['main[data-holds-transcript] #dock#dock', FOOT + FOOT],
  ['main[data-holds-transcript] #dock', FOOT],
  ['main[data-layout=home]:not([data-holds-transcript]) form:has(>fieldset[data-form=new])', HOME],
  ['main[data-layout=home]:not([data-holds-transcript]) [data-greets]', `main:has(${HOME}) [data-anchor-first-row] :has(>*>:is(h1,h2))`],
  ['main[data-layout=home]:not([data-holds-transcript]) [data-greeting-line]', `main:has(${HOME}) [data-anchor-first-row] :is(h1,h2)`],
  ['[data-greeting-line]', '[data-anchor-first-row] :is(h1,h2)'],
  ['fieldset[data-form=new] ', HOME + ' '],
  ['fieldset[data-form=new]', HOME + ' form'],
  ['[data-cds-part=composer-card]', CARD],
  ['[data-testid=chat-input][data-doc-empty=true]', '[data-chatgpt-composer] .ProseMirror [data-placeholder]'],
  ['[data-testid=chat-input]', '[data-chatgpt-composer] .ProseMirror'],
  ['.cds-message-bubble', '[data-user-message-bubble]'],
  ['article .standard-markdown', '[data-response-body]'],
  ['[data-autoscroll-container]', '[data-app-action-timeline-scroll]'],
  ['nav[aria-label=Sidebar]:not([data-closed],[data-cut-down],[data-cut-down] *)', `${OPEN} aside.app-shell-left-panel`],
  // where the art hangs
  ['[data-engine=hub]', 'body'], ['[data-engine]', 'body'], ['[data-stage]', '#root>div'], ['[data-column]', 'main'],
  ['[data-chat-covered-edge]', `main:has(${CHAT}) [data-app-shell-main-pane]`],
  ['[data-chat-content-end-edge]::after', `main:has(${CHAT}) [data-app-shell-focus-area]::before`],
  ['[data-chat-content-end-edge]::before', `main:has(${CHAT}) [data-app-shell-main-pane]::after`],
  ['html[data-mode=dark][data-mode]', 'html[data-theme=dark]'], ['html[data-mode=dark]', 'html[data-theme=dark]'], ['html[data-mode=light]', 'html[data-theme=light]'],
  ['html[data-mode]', 'html.chatgpt-theme'],
];
// Before you sign in, ChatGPT is another page altogether. There it is only about the picture and the colors, on the home screen
const HI = '[data-default-home][data-new-conversation]', TALK = '[data-app-shell]:not([data-new-conversation])', PEN = '[data-message-role=assistant][data-message-streaming]', GUEST = [
  [':has(main[data-holds-transcript] #dock[data-busy=true])', `:has(${PEN})`], [':has(#dock[data-busy=true])', `:has(${PEN})`],
  [':has(article[data-perf-row-streaming=true] .standard-markdown)', `:has(${PEN}[data-assistant-content-started])`],
  ['main[data-holds-transcript] #dock#dock', `html:has(${TALK}) footer[data-ds-composer]`], ['main[data-holds-transcript] #dock', `html:has(${TALK}) footer[data-ds-composer]`],
  [':has(:is(main[data-layout=home]:not([data-holds-transcript]),[data-code-composer-column=landing]))', `:has(${HI})`],
  [':has(:is(main[data-layout=home],[data-code-composer-column=landing]))', ':has(#web-mobile-root)'],
  [':has(main[data-holds-transcript])', `:has(${TALK})`],
  ['#root', '#web-mobile-root'], ['[data-engine=hub]', 'body'], ['[data-engine]', 'body'], ['[data-stage]', '[data-testid=ds-document-layout]'], ['[data-column]', 'main[data-slot=conversation]'],
  ['html[data-mode]', 'html[data-conversation-stream-protocol]'],
], GUEST_ART = /^(html(?![\w-])[^ ]*$|html[^ ]* body$|.*(#web-mobile-root|ds-document-layout\]|slot=conversation\]|ds-composer\]|body\)?)[^ ]*::(before|after)$)/;
// Claude's own front door, before you sign in, is one more page. Only the apps dress it: in a browser you have usually been let in long ago.
const DOOR = '[data-signin-column]', FRONT = [
  [':has(:is(main[data-layout=home]:not([data-holds-transcript]),[data-code-composer-column=landing]))', `:has(${DOOR})`],
  [':has(:is(main[data-layout=home],[data-code-composer-column=landing]))', `:has(${DOOR})`],
  ['#root', 'body>[data-platform]'], ['[data-engine=hub]', '.root'], ['[data-engine]', '.root'], ['[data-stage]', '[data-signin-above-footer]'], ['[data-column]', '[data-signin-stack]'],
], FRONT_ART = /^(html[^ ]* )?(body>\[data-platform\]|\.root|:is\([^ ]*\)|\[data-signin-(above-footer|stack)\]|html[^ ]*)::(before|after)$|^html(?![\w-])[^ ]*$/;
// Gemini. Its parts have names of their own, and they are good ones
const GH = '.input-area-container.is-zero-state', GW = '.send-button.stop', GS = '.conversation-container:last-of-type .markdown p', GC = '.conversation-container', GFOOT = 'chat-window input-container';
const STAR = [
  [':has(main[data-holds-transcript] #dock[data-busy=true])', `:has(${GW})`],
  [':has(#dock[data-busy=true])', `:has(${GW})`],
  [':has(article[data-perf-row-streaming=true] .standard-markdown)', `:has(${GS})`],
  [':has(main[data-holds-transcript])', `:has(${GC})`],
  [':has(:is(main[data-layout=home]:not([data-holds-transcript]),[data-code-composer-column=landing]))', `:has(${GH})`],
  [':has(:is(main[data-layout=home],[data-code-composer-column=landing]))', ':has(chat-window)'],
  [':has(main[data-layout=home]:not([data-holds-transcript]))', `:has(${GH})`],
  [':has(main[data-layout=home])', ':has(chat-window)'],
  ['html:has(nav[aria-label=Sidebar]:not([data-closed],[data-cut-down],[data-cut-down] *))', 'html:has(chat-app.side-nav-open)'],
  ['main[data-holds-transcript] #dock[data-busy=true]', `html:has(${GW}) ${GFOOT}`],
  ['main[data-holds-transcript] #dock#dock', `html ${GFOOT}.input-gradient-overlay`],
  ['main[data-holds-transcript] #dock', GFOOT],
  ['main[data-layout=home]:not([data-holds-transcript]) form:has(>fieldset[data-form=new])', GH],
  ['main[data-layout=home]:not([data-holds-transcript]) [data-greets]', '.zero-state-container .top-section-container'],
  ['main[data-layout=home]:not([data-holds-transcript]) [data-greeting-line]', '.zero-state-container h1'],
  ['[data-greeting-line]', '.zero-state-container h1'],
  ['fieldset[data-form=new] ', GH + ' '],
  ['fieldset[data-form=new]', GH],
  ['[data-cds-part=composer-card]', 'input-area-v2'],
  ['[data-testid=chat-input][data-doc-empty=true]', 'rich-textarea .ql-editor.ql-blank'],
  ['[data-testid=chat-input]', 'rich-textarea .ql-editor'],
  ['.cds-message-bubble', '.user-query-bubble-with-background'],
  ['article .standard-markdown', 'message-content .markdown'],
  ['[data-autoscroll-container]', '#chat-history'],
  ['nav[aria-label=Sidebar]:not([data-closed],[data-cut-down],[data-cut-down] *)', 'chat-app.side-nav-open bard-sidenav'],
  ['[data-engine=hub]', 'body'], ['[data-engine]', 'body'], ['[data-stage]', 'chat-app'], ['[data-column]', 'main.chat-app'], ['#root', '#app-root'],
  ['[data-chat-covered-edge]', `html:has(${GC}) bard-sidenav-content`],
  ['[data-chat-content-end-edge]::after', `html:has(${GC}) chat-window::before`],
  ['[data-chat-content-end-edge]::before', `html:has(${GC}) chat-window::after`],
  ['html[data-mode=dark][data-mode]', 'html:has(body.dark-theme)'], ['html[data-mode=dark]', 'html:has(body.dark-theme)'], ['html[data-mode=light]', 'html:has(body:not(.dark-theme))'],
  ['html[data-mode]', 'html:has(body.theme-host)'],
];
// names that only mean something on Claude's page. A rule that still has one has nothing to do here
const ONLY = /data-cds|#dock|kf-|kr-|kp-|data-new-page|claude-ai|data-pane-split|data-perf-row|data-layout|data-holds|data-greet|data-mode|data-form|data-turns|data-chat-/;

// one selector out of a list: split at commas that aren't inside brackets
const list = s => { const out = []; let d = 0, at = 0; for (let i = 0; i < s.length; i++) { if ('(['.includes(s[i])) d++; else if (')]'.includes(s[i])) d--; else if (s[i] === ',' && !d) { out.push(s.slice(at, i)); at = i + 1; } } return [...out, s.slice(at)]; };
function name(sel, names) {
  // :is([data-chat-covered-edge],[data-chat-content-end-edge])::before has to come apart before its parts can be renamed
  const m = sel.match(/^(.*?):is\(([^()]*)\)(::(?:before|after).*)$/);
  if (m) return list(m[2]).flatMap(x => name(m[1] + x.trim() + m[3], names));
  for (const [a, b] of names) sel = sel.replaceAll(a, b);
  if (names !== FRONT && /data-signin/.test(sel)) return [];
  if (names === FRONT) {
    if (ONLY.test(sel.replace(/\[data-mode[^\]]*\]/g, '')) || !FRONT_ART.test(sel)) return [];
    // only ever on that page: other pages have parts with the same plain names
    return sel.includes(DOOR) ? [sel] : /^html(?![\w-])/.test(sel) ? [] : [`html:has(${DOOR}) ${sel}`];
  }
  return ONLY.test(sel) || (names === GUEST && (!GUEST_ART.test(sel) || /nav\[aria-label/.test(sel))) ? [] : [sel];
}

export const gemini = css => turn(css, STAR);
// css in, css out. Works on whole rules, so it reads the braces and leaves everything between them alone
export const port = css => turn(css, NAMES) + turn(css, GUEST).replace(/^@(keyframes|property)[^\n]*\n/gm, '');
export const front = css => turn(css, FRONT).replace(/^@(keyframes|property)[^\n]*\n/gm, '');
function turn(css, names) {
  css = css.replace(/\/\*[\s\S]*?\*\//g, '');
  let out = '', i = 0;
  while (i < css.length) {
    const open = css.indexOf('{', i); if (open < 0) break;
    let end = open + 1, d = 1, q = '';
    for (; d && end < css.length; end++) { const c = css[end]; if (q) { if (c === q) q = ''; } else if (c === '"' || c === "'") q = c; else if (c === '{') d++; else if (c === '}') d--; }
    const head = css.slice(i, open).trim(), body = css.slice(open + 1, end - 1); i = end;
    if (/^@(media|supports)/.test(head)) { const inner = turn(body, names); if (inner) out += `${head}{${inner}}\n`; }
    else if (head.startsWith('@')) out += `${head}{${body}}\n`;
    else { const s = list(head).flatMap(x => name(x.trim(), names)); if (s.length) out += `${s.join(',')}{${body}}\n`; }
  }
  return out;
}
// A theme says how it stands when nothing may move, in its rules for people who asked their computer for less motion. This lifts those out,
// so they can also be put on for anyone who turns animations off here.
export function still(css) {
  let out = '', at = 0; const mark = /@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{/g;
  css = css.replace(/\/\*[\s\S]*?\*\//g, '');
  for (let m; (mark.lastIndex = at, m = mark.exec(css));) { let d = 1, i = mark.lastIndex; const from = i; for (; d && i < css.length; i++) { if (css[i] === '{') d++; else if (css[i] === '}') d--; } out += css.slice(from, i - 1).trim() + '\n'; at = i; }
  return out;
}
export const CHATGPT = 'https://chatgpt.com/', CHATGPT_SHARED = ['shared/chatgpt.css'];
