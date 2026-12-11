// RopeClip content script: draws the rope, detects copies, runs the snip tool, handles drag & drop.
(() => {
  if (window.top !== window) return;
  // After SnapLine is reloaded or updated, scripts left in already-open tabs lose their link to the extension
  // ("Extension context invalidated"). alive() detects that so the old copy can switch itself off quietly.
  const alive = () => { try { return !!(chrome.runtime && chrome.runtime.id); } catch (e) { return false; } };
  if (window.__snaplineAlive && window.__snaplineAlive()) return;
  let dead = false, remountTimer = null; const observers = [];
  window.__snaplineAlive = () => !dead && alive(); window.__ropeclip = true;
  const ac = new AbortController(), sig = ac.signal;   // removes every page listener when this copy retires

  let items = [];
  let open = false;
  const cache = {};    // file bytes (dataUrl) loaded from disk for cards that don't carry them
  const state = {};    // id -> 'loading' | 'failed'
  let dragging = null; // {file, accepted} while one of our cards is being dragged
  let noAccess = false; // true when Chrome blocks reading downloads from disk

  const host = document.createElement('div');
  host.style.cssText = 'all:initial;position:fixed;top:0;left:0;right:0;height:0;z-index:2147483647;';
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `
  <style>
    *{box-sizing:border-box;font-family:system-ui,Segoe UI,sans-serif}
    .rope{position:fixed;top:0;left:0;width:100%;height:26px;pointer-events:none}
    .rope path{fill:none;stroke:#c99a5b;stroke-width:3;vector-effect:non-scaling-stroke}
    .hit{position:fixed;top:0;left:0;right:0;height:14px;cursor:pointer;pointer-events:auto}
    .badge{position:fixed;top:6px;right:16px;pointer-events:auto;cursor:pointer;background:#0f172a;color:#f3d9a8;
      border:1px solid #c99a5b;border-radius:999px;font-size:12px;font-weight:700;padding:3px 10px}
    .shelf{position:fixed;top:0;left:50%;transform:translateX(-50%);--gap:50px;width:min(1140px,calc(100vw - 170px));display:none;pointer-events:none}
    .open .shelf{display:block}
    .tray{display:flex;gap:var(--gap);overflow-x:auto;padding:14px 0 44px;scrollbar-width:none;pointer-events:none;
      scroll-snap-type:x proximity;touch-action:pan-x;overscroll-behavior-x:contain}
    .tray::-webkit-scrollbar{display:none}
    .tray.more-r{-webkit-mask-image:linear-gradient(90deg,#000 calc(100% - 26px),transparent);mask-image:linear-gradient(90deg,#000 calc(100% - 26px),transparent)}
    .tray.more-l{-webkit-mask-image:linear-gradient(270deg,#000 calc(100% - 26px),transparent);mask-image:linear-gradient(270deg,#000 calc(100% - 26px),transparent)}
    .tray.more-l.more-r{-webkit-mask-image:linear-gradient(90deg,transparent,#000 26px,#000 calc(100% - 26px),transparent);mask-image:linear-gradient(90deg,transparent,#000 26px,#000 calc(100% - 26px),transparent)}
    .dots{position:absolute;top:152px;left:0;right:0;display:flex;justify-content:center;gap:7px;pointer-events:none}
    .dots i{width:7px;height:7px;border-radius:50%;background:#475569;cursor:pointer;pointer-events:auto;transition:all .2s}
    .dots i.on{background:#f3b95f;width:18px;border-radius:4px}
    .empty{pointer-events:auto;margin:22px auto;background:#0f172a;color:#cbd5e1;padding:10px 16px;border-radius:10px;font-size:13px}
    .card{position:relative;flex:0 0 auto;width:calc((100% - 5 * var(--gap)) / 6);scroll-snap-align:start;margin-top:6px;padding:8px;background:#15233b;color:#e8eefc;
      border:1px solid #2a3b5c;border-radius:10px;box-shadow:0 8px 20px rgba(0,0,0,.35);cursor:grab;pointer-events:auto;
      transform-origin:top center;animation:swing .9s ease-out}
    .card:active{cursor:grabbing}
    .pin{position:absolute;top:-12px;left:50%;width:12px;height:26px;margin-left:-6px;z-index:2;background:#c99a5b;border-radius:3px;
      box-shadow:0 2px 4px rgba(0,0,0,.4)}
    .prev{height:76px;margin-top:8px;border-radius:6px;background:#0d1729;overflow:hidden;display:flex;align-items:center;justify-content:center}
    .prev img{max-width:100%;max-height:100%;object-fit:contain}
    .prev.text{align-items:flex-start;justify-content:flex-start;padding:6px;font-size:10.5px;line-height:1.35;color:#cbd5e1;
      white-space:pre-wrap;word-break:break-word}
    .ext{font-weight:800;font-size:18px;color:#7dd3a8}
    .lbl{margin-top:6px;font-size:12px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .acts{position:absolute;top:-6px;right:-6px;display:none;gap:4px}
    .card:hover .acts{display:flex}
    .acts button{width:26px;height:26px;border-radius:50%;border:0;background:#ef4444;color:#fff;font-size:13px;cursor:pointer;padding:0;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 8px rgba(0,0,0,.45);transition:transform .15s}
    .acts button:hover{transform:scale(1.15)}.acts button svg{width:14px;height:14px}
    .acts button.rv{background:#60a5fa}
    @keyframes swing{0%{transform:rotate(-8deg)}30%{transform:rotate(5deg)}60%{transform:rotate(-3deg)}100%{transform:rotate(0)}}
    .card.loading{opacity:.6}.card.failed{outline:2px dashed #f87171}
    .warn{position:fixed;top:196px;left:50%;transform:translateX(-50%);display:none;align-items:center;gap:10px;pointer-events:auto;
      background:#3b1d1d;color:#fecaca;border:1px solid #f87171;border-radius:10px;padding:8px 14px;font-size:13px}
    .warn button{background:#f87171;color:#2a0a0a;border:0;border-radius:999px;padding:5px 12px;font-weight:700;cursor:pointer}
    .noacc .warn{display:flex}

    .mixer{position:fixed;left:50%;bottom:0;width:200px;height:280px;margin-left:-100px;transform:translateY(115%);transition:transform .6s cubic-bezier(.2,1.3,.4,1);pointer-events:none;z-index:5;--acc:#60a5fa}
    .mixer.up{transform:none}
    .mixer .floor{position:absolute;left:-30px;right:-30px;bottom:-18px;height:40px;background:radial-gradient(ellipse at center,rgba(0,0,0,.6),transparent 70%)}
    .mixer .halo{position:absolute;left:14px;right:14px;bottom:-8px;height:30px;border-radius:50%;background:var(--acc);filter:blur(18px);opacity:0;transition:opacity .4s,background .4s}
    .mixer.up .halo{opacity:.28}.mixer.grind .halo{opacity:.75;animation:halo .45s ease-in-out infinite alternate}
    @keyframes halo{to{transform:scaleX(1.18);opacity:.45}}
    .mx{position:absolute;inset:0}.mx svg{position:absolute;inset:0;width:200px;height:280px;overflow:visible}
    .jarfx{position:absolute;left:57px;top:71px;width:86px;height:112px;overflow:hidden;clip-path:polygon(0 0,100% 0,95% 92%,85% 100%,15% 100%,5% 92%)}
    .pc{position:absolute;left:0;top:0;border-radius:1.5px;will-change:transform}
    .bub{position:absolute;bottom:0;border-radius:50%;border:1.5px solid rgba(255,255,255,.7)}
    .powder{position:absolute;left:0;right:0;bottom:0;height:0;opacity:0;transition:height 1.8s ease-out,opacity .5s;border-radius:40% 40% 0 0/12px 12px 0 0}
    .vortex{position:absolute;left:-17px;bottom:-46px;width:120px;height:120px;border-radius:50%;opacity:0;transform:scaleY(.32);transition:opacity .3s;
      background:repeating-conic-gradient(rgba(255,255,255,0) 0 16deg,rgba(255,255,255,.26) 16deg 24deg)}
    .mixer.grind .vortex{opacity:1;animation:vort .3s linear infinite}
    @keyframes vort{from{transform:scaleY(.32) rotate(0)}to{transform:scaleY(.32) rotate(360deg)}}
    .shine{position:absolute;top:-30px;bottom:-30px;left:-50px;width:24px;background:linear-gradient(90deg,transparent,rgba(255,255,255,.45),transparent);transform:skewX(-18deg)}
    .mixer.up .shine{animation:shine 1s .4s ease-out both}
    @keyframes shine{to{left:130px}}
    .lid{transform-origin:52px 66px;transition:transform .34s cubic-bezier(.3,1.5,.5,1)}
    .mixer.open .lid{transform:translate(-4px,-30px) rotate(-15deg)}
    .lidline{fill:var(--acc);transition:fill .3s}
    .blade{transform-origin:100px 176px}.mixer.grind .blade{animation:spin .12s linear infinite;opacity:.75}
    @keyframes spin{50%{transform:scaleX(-1)}}
    .ring{stroke:var(--acc);stroke-dasharray:138.2;stroke-dashoffset:138.2;transform:rotate(-90deg);transform-origin:100px 232px;transition:stroke .3s}
    .mixer.grind .ring{animation:prog 1.9s linear forwards;filter:drop-shadow(0 0 3px var(--acc))}
    .mixer.done .ring{stroke-dashoffset:0}
    @keyframes prog{to{stroke-dashoffset:0}}
    .knob{transform-origin:100px 232px;transition:transform .5s}.mixer.grind .knob{transform:rotate(300deg);transition:transform 1.9s linear}
    .pwr,.ok{transition:opacity .25s}.ok{opacity:0}.mixer.done .pwr{opacity:0}.mixer.done .ok{opacity:1}
    .gbar{fill:var(--acc);opacity:.35}.mixer.up .gbar{animation:breathe 1.6s ease-in-out infinite}
    .mixer.grind .gbar{opacity:1;animation:none;filter:drop-shadow(0 0 4px var(--acc))}
    @keyframes breathe{50%{opacity:.9}}
    .mixer.grind .mx{animation:shake .07s linear infinite}
    @keyframes shake{25%{transform:translate(-1.4px,.7px) rotate(-.4deg)}50%{transform:translate(1.2px,-.5px) rotate(.35deg)}75%{transform:translate(-.9px,-.7px) rotate(-.25deg)}}
    .spl{position:absolute;left:97px;top:66px;width:6px;height:6px;border-radius:50%;pointer-events:none}
    .fly{position:fixed;margin:0;z-index:9;pointer-events:none;animation:none!important;transform-origin:50% 50%}
    .toast{position:fixed;top:70px;left:50%;transform:translateX(-50%);background:#0f172a;color:#fff;padding:8px 14px;border-radius:8px;
      font-size:13px;pointer-events:none;opacity:0;transition:opacity .2s}
    .toast.on{opacity:1}
    .snip{position:fixed;inset:0;cursor:crosshair;pointer-events:auto;background:rgba(0,0,0,.25)}
    .sel{position:fixed;border:2px solid #f3b95f;box-shadow:0 0 0 99999px rgba(0,0,0,.45);display:none}
  </style>
  <div id="app">
    <svg class="rope" viewBox="0 0 100 10" preserveAspectRatio="none"><path d="M0,2 Q50,7 100,2"/></svg>
    <div class="hit" title="Open / close the rope"></div>
    <div class="badge"></div>
    <div class="shelf"><div class="tray"></div><div class="dots"></div></div>
    <div class="warn">Files cannot be dragged until Chrome allows file access. <button id="fixacc">Open settings</button></div>
    <div class="mixer" id="mixer" aria-hidden="true"><div class="floor"></div><div class="halo"></div><div class="mx">
      <svg viewBox="0 0 200 280"><defs>
        <linearGradient id="gl" x1="0" x2="1"><stop offset="0" stop-color="#e0f2fe" stop-opacity=".34"/><stop offset=".45" stop-color="#e0f2fe" stop-opacity=".07"/><stop offset="1" stop-color="#bae6fd" stop-opacity=".24"/></linearGradient>
        <linearGradient id="bs" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#334155"/><stop offset=".18" stop-color="#1e293b"/><stop offset="1" stop-color="#0b1120"/></linearGradient>
        <linearGradient id="mt" x1="0" x2="1"><stop offset="0" stop-color="#64748b"/><stop offset=".5" stop-color="#e2e8f0"/><stop offset="1" stop-color="#475569"/></linearGradient>
        <radialGradient id="dg" cx=".5" cy=".35" r=".7"><stop offset="0" stop-color="#1f2937"/><stop offset="1" stop-color="#030712"/></radialGradient></defs>
        <path d="M141 86 H158 Q168 86 168 96 V146 Q168 158 156 158 H137" fill="none" stroke="#0f172a" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M141 86 H158 Q168 86 168 96 V146 Q168 158 156 158 H137" fill="none" stroke="#334155" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" opacity=".8"/>
        <path d="M56 70 H144 L139 170 Q137 184 124 184 H76 Q63 184 61 170 Z" fill="url(#gl)" stroke="rgba(226,232,240,.6)" stroke-width="1.5"/>
        <g stroke="rgba(255,255,255,.42)" stroke-width="1.4" stroke-linecap="round"><path d="M128 98h7M129 118h5M130 138h4M131 158h3"/></g>
        <g class="blade"><path d="M74 176 Q100 166 126 176 Q100 181 74 176Z" fill="#e5e7eb"/><rect x="96" y="171" width="8" height="12" rx="2" fill="#94a3b8"/></g>
        <rect x="60" y="183" width="80" height="11" rx="3" fill="url(#mt)"/>
        <path d="M42 194 H158 Q170 194 169 207 L165 259 Q164 272 151 272 H49 Q36 272 35 259 L31 207 Q30 194 42 194 Z" fill="url(#bs)"/>
        <rect x="46" y="198" width="108" height="1.6" rx=".8" fill="rgba(255,255,255,.16)"/>
        <circle cx="100" cy="232" r="25" fill="url(#dg)" stroke="#020617" stroke-width="2"/>
        <circle cx="100" cy="232" r="22" fill="none" stroke="#1e293b" stroke-width="3"/>
        <circle class="ring" cx="100" cy="232" r="22" fill="none" stroke-width="3" stroke-linecap="round"/>
        <g class="knob"><circle cx="100" cy="215" r="1.8" fill="#e2e8f0"/></g>
        <g class="pwr" stroke="#cbd5e1" stroke-width="2" fill="none" stroke-linecap="round"><path d="M100 224v8"/><path d="M94.4 227.5a8 8 0 1 0 11.2 0"/></g>
        <path class="ok" d="M92.5 232.5l5 5 10-11" stroke="#4ade80" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
        <rect class="gbar" x="72" y="263" width="56" height="3" rx="1.5"/></svg>
      <div class="jarfx"><div class="vortex"></div><div class="powder"></div><div class="shine"></div></div>
      <svg viewBox="0 0 200 280"><path d="M64 80 L68 166" stroke="rgba(255,255,255,.5)" stroke-width="4" stroke-linecap="round"/>
        <path d="M72 80 L74 120" stroke="rgba(255,255,255,.25)" stroke-width="2" stroke-linecap="round"/>
        <g class="lid"><rect x="52" y="59" width="96" height="14" rx="7" fill="#0f172a"/><rect class="lidline" x="58" y="70" width="84" height="2" rx="1"/>
          <rect x="86" y="49" width="28" height="12" rx="6" fill="#1e293b"/><rect x="90" y="51" width="20" height="2" rx="1" fill="rgba(255,255,255,.25)"/></g></svg>
    </div></div>
    <div class="toast"></div>
  </div>`;
  host.setAttribute('data-snapline', '');
  document.querySelectorAll('[data-snapline]').forEach((n) => { if (n !== host) n.remove(); }); // old copy's rope
  document.documentElement.appendChild(host);

  function retire() {
    if (dead) return; dead = true;
    ac.abort(); clearInterval(remountTimer); observers.forEach((o) => o.disconnect());
    host.remove(); window.__ropeclip = false;
  }

  // Single-page apps (ChatGPT, etc.) can wipe unknown nodes during re-render: put the rope back.
  const remount = () => { if (dead) return; if (!alive()) return retire(); if (!host.isConnected) document.documentElement.appendChild(host); };
  const mo1 = new MutationObserver(remount); mo1.observe(document.documentElement, { childList: true }); observers.push(mo1);
  if (document.body) { const mo2 = new MutationObserver(remount); mo2.observe(document.body, { childList: true }); observers.push(mo2); }
  remountTimer = setInterval(remount, 2000); // safety net, and notices when the extension was reloaded

  const $ = (s) => root.querySelector(s);
  const app = $('#app'), tray = $('.tray'), badge = $('.badge'), toast = $('.toast');

  function say(msg) {
    toast.textContent = msg; toast.classList.add('on');
    clearTimeout(say.t); say.t = setTimeout(() => toast.classList.remove('on'), 1400);
  }
  const send = (m) => {
    if (!alive()) { retire(); return Promise.resolve(); }
    try { return Promise.resolve(chrome.runtime.sendMessage(m)).catch(() => undefined); } catch (e) { return Promise.resolve(); }
  };
  const setItems = (list) => { if (!alive()) { retire(); return Promise.resolve(); } return chrome.storage.local.set({ items: list }).catch(() => {}); };
  const setOpen = (v) => { if (v) refresh(); open = v; app.classList.toggle('open', v); requestAnimationFrame(() => requestAnimationFrame(() => updateNav())); if (v) { for (const k in state) if (state[k] === 'failed') delete state[k]; preload(); } };

  // ---------- helpers ----------
  function dataUrlToFile(dataUrl, name, mime) {
    const [, b64] = dataUrl.split(',');
    const bin = atob(b64), bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new File([bytes], name, { type: mime });
  }
  async function copyItem(it) {
    try {
      if (it.type === 'text') { await navigator.clipboard.writeText(it.text); say('Text copied'); }
      else if (it.dataUrl && it.mime === 'image/png') {
        const blob = await (await fetch(it.dataUrl)).blob();
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]); say('Image copied');
      } else say('Drag this one into an upload box');
    } catch (e) { say('Clipboard blocked here, try dragging'); }
  }

  // ---------- load file bytes from disk so dragstart can stay synchronous ----------
  let preloading = false;
  async function preload() {
    if (preloading) return; preloading = true;
    try {
      for (const it of items) {
        if (it.type !== 'file' || it.dataUrl || cache[it.id] || state[it.id]) continue;
        state[it.id] = 'loading';
        const r = await send({ type: 'loadFile', downloadId: it.downloadId });
        const el = root.querySelector('.card[data-id="' + it.id + '"]');
        if (r && r.dataUrl) { cache[it.id] = r.dataUrl; delete state[it.id]; if (el) el.classList.remove('loading', 'failed'); }
        else {
          state[it.id] = 'failed'; if (r && r.fileAccess === false) noAccess = true;
          if (el) { el.classList.remove('loading'); el.classList.add('failed'); }
        }
        app.classList.toggle('noacc', noAccess);
      }
    } finally { preloading = false; }
  }
  $('#fixacc').onclick = () => send({ type: 'openSettings' });

  // ---------- deliver dropped files the way sites really accept them ----------
  // A drag that starts inside the page is not treated as an "external file drag" by many sites (Gmail shows no
  // attach zone, text fields just insert the file name). So on drop we hand the file to the page's own upload field.
  const isEditable = (t) => { const el = t && t.nodeType === 1 ? t : t && t.parentElement; return !!el && !!el.closest('input,textarea,[contenteditable=""],[contenteditable="true"],[contenteditable="plaintext-only"]'); };
  function accepts(inp, f) {
    const a = (inp.getAttribute('accept') || '').trim(); if (!a) return true;
    return a.split(',').map((s) => s.trim().toLowerCase()).some((tok) =>
      tok.startsWith('.') ? f.name.toLowerCase().endsWith(tok) : tok.endsWith('/*') ? f.type.startsWith(tok.slice(0, -1)) : tok === f.type.toLowerCase());
  }
  function findInput(t, f) {
    for (let el = t && t.nodeType === 1 ? t : t && t.parentElement, i = 0; el && i < 14; el = el.parentElement, i++) {
      for (const inp of el.querySelectorAll('input[type="file"]')) if (!inp.disabled && accepts(inp, f)) return inp;
    }
    return null;
  }
  const oneFile = (f) => { const dt = new DataTransfer(); dt.items.add(f); return dt; };
  addEventListener('dragover', (e) => { if (dragging) dragging.accepted = e.defaultPrevented; }, { signal: sig });
  document.addEventListener('drop', (e) => {
    if (!dragging || !e.isTrusted) return;
    const f = dragging.file, t = e.target, editable = isEditable(t);
    if (dragging.accepted && !editable) return;               // the site has its own drop zone: let it work natively
    let how = null;
    const inp = findInput(t, f);
    if (inp) {
      inp.files = oneFile(f).files;
      inp.dispatchEvent(new Event('input', { bubbles: true })); inp.dispatchEvent(new Event('change', { bubbles: true }));
      how = 'upload field';
    } else {
      const mk = (type) => new DragEvent(type, { bubbles: true, cancelable: true, dataTransfer: oneFile(f), clientX: e.clientX, clientY: e.clientY });
      t.dispatchEvent(mk('dragenter')); t.dispatchEvent(mk('dragover'));
      if (!t.dispatchEvent(mk('drop'))) how = 'drop';
      else if (!t.dispatchEvent(new ClipboardEvent('paste', { bubbles: true, cancelable: true, clipboardData: oneFile(f) }))) how = 'paste';
    }
    if (how || editable) {
      e.preventDefault(); e.stopImmediatePropagation();       // never let the browser insert the file name as text
      say(how ? 'Sent ' + f.name + ' to the page' : 'This field cannot take files. Drop on the attach / upload area');
    }
  }, { capture: true, signal: sig });

  // ---------- shelf: 6 cards visible, swipe sideways for the rest ----------
  const dotsEl = $('.dots'); let swiped = false, sw = null;
  const pageW = () => tray.clientWidth + 50;
  function updateNav() {
    const max = tray.scrollWidth - tray.clientWidth;
    tray.classList.toggle('more-l', tray.scrollLeft > 4);
    tray.classList.toggle('more-r', tray.scrollLeft < max - 4);
    const pages = Math.max(1, Math.ceil((items.length - 0.01) / 6));
    if (dotsEl.children.length !== (pages > 1 ? pages : 0)) {
      dotsEl.textContent = '';
      if (pages > 1) for (let i = 0; i < pages; i++) {
        const d = document.createElement('i'); d.onclick = () => tray.scrollTo({ left: i * pageW(), behavior: 'smooth' }); dotsEl.appendChild(d);
      }
    }
    const cur = Math.min(pages - 1, Math.round(tray.scrollLeft / pageW()));
    [...dotsEl.children].forEach((d, i) => d.classList.toggle('on', i === cur));
  }
  tray.addEventListener('scroll', updateNav); addEventListener('resize', updateNav, { signal: sig });
  // touchpad / wheel swipe: scroll freely, then let the shelf settle on the nearest card
  let wheelT = null;
  function onWheel(e) {
    if (!open || tray.scrollWidth <= tray.clientWidth) return;
    const r = tray.getBoundingClientRect(), horiz = Math.abs(e.deltaX) > Math.abs(e.deltaY);
    const inBand = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom - 30;
    const overCard = e.composedPath().some((n) => n.classList && n.classList.contains('card'));
    if (!(inBand && (horiz || overCard))) return;            // sideways swipes anywhere on the strip; vertical wheel only over a card
    e.preventDefault();
    tray.style.scrollSnapType = 'none';
    tray.scrollLeft += horiz ? e.deltaX : e.deltaY;
    clearTimeout(wheelT); wheelT = setTimeout(() => { tray.style.scrollSnapType = ''; }, 140);
  }
  addEventListener('wheel', onWheel, { passive: false, capture: true, signal: sig });
  // mouse swipe: a mostly-sideways drag on a card scrolls the shelf, a downward drag still carries the file out
  function startSwipe(x0, left0) {
    swiped = true; tray.style.scrollSnapType = 'none';
    const mv = (ev) => { tray.scrollLeft = left0 - (ev.clientX - x0); };
    const up = () => { removeEventListener('mousemove', mv, true); removeEventListener('mouseup', up, true); tray.style.scrollSnapType = ''; setTimeout(() => { swiped = false; }, 60); };
    addEventListener('mousemove', mv, true); addEventListener('mouseup', up, true);
  }

  // ---------- delete = throw it into the mixer grinder ----------
  const mixer = $('#mixer'), jarfx = $('.jarfx'), powder = $('.powder');
  const ACC = { image: '#60a5fa', text: '#f3b95f', file: '#34d399' };
  const PAL = { image: ['#3b82f6', '#a78bfa', '#f59e0b'], text: ['#e8eefc', '#94a3c0', '#f3b95f'], file: ['#7dd3a8', '#2a3b5c', '#e8eefc'] };
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const rnd = (a, b) => a + Math.random() * (b - a);
  let mixUp = false, flying = 0, grindTimer = null;

  function spawn(pal, n) {
    for (let i = 0; i < n; i++) {
      const p = document.createElement('i'); p.className = 'pc';
      p.style.width = rnd(4, 10) + 'px'; p.style.height = rnd(6, 14) + 'px'; p.style.background = pal[i % pal.length];
      jarfx.appendChild(p);
      const pos = () => 'translate(' + rnd(4, 72) + 'px,' + rnd(22, 98) + 'px) rotate(' + rnd(0, 360) + 'deg)';
      p._a = p.animate([{ transform: pos() }, { transform: pos() }, { transform: pos() }, { transform: pos() }],
        { duration: rnd(260, 520), iterations: Infinity, direction: 'alternate', easing: 'ease-in-out', delay: -rnd(0, 300) });
    }
  }
  function bubbles(n) {
    for (let i = 0; i < n; i++) {
      const b = document.createElement('i'); b.className = 'bub';
      const sz = rnd(3, 7); b.style.width = b.style.height = sz + 'px'; b.style.left = rnd(10, 72) + 'px';
      jarfx.appendChild(b);
      b.animate([{ transform: 'translateY(0)', opacity: 0 }, { opacity: .9, offset: .2 }, { transform: 'translate(' + rnd(-8, 8) + 'px,-' + rnd(70, 105) + 'px)', opacity: 0 }],
        { duration: rnd(600, 1100), delay: rnd(0, 1200), easing: 'ease-out', fill: 'both' }).finished.then(() => b.remove()).catch(() => b.remove());
    }
  }
  function splash(pal) {                                    // a burst of bits when the item lands in the jar
    for (let i = 0; i < 14; i++) {
      const d = document.createElement('i'); d.className = 'spl'; d.style.background = pal[i % pal.length];
      mixer.appendChild(d);
      const a = rnd(-Math.PI * .92, -Math.PI * .08), v = rnd(28, 62);
      const x = Math.cos(a) * v, y = Math.sin(a) * v;
      d.animate([{ transform: 'translate(0,0) scale(1)', opacity: 1 }, { transform: 'translate(' + x + 'px,' + y + 'px) scale(.8)', opacity: 1, offset: .5 },
        { transform: 'translate(' + x * 1.3 + 'px,' + (y + 40) + 'px) scale(.3)', opacity: 0 }], { duration: rnd(500, 750), easing: 'cubic-bezier(.2,.7,.4,1)' })
        .finished.then(() => d.remove()).catch(() => d.remove());
    }
    $('.mx').animate([{ transform: 'none' }, { transform: 'translateY(4px) scaleY(.985)' }, { transform: 'none' }], { duration: 260, easing: 'ease-out' });
  }
  function startGrind(pal) {
    mixer.classList.remove('done');
    if (!mixer.classList.contains('grind')) { mixer.classList.add('grind'); }
    bubbles(10);
    powder.style.background = 'linear-gradient(' + pal[0] + ',' + pal[2] + ')';
    powder.style.opacity = 1; powder.style.height = Math.min(30, (parseFloat(powder.style.height) || 0) + 12) + 'px';
    spawn(pal, 34);
  }
  function stopGrind() {
    mixer.classList.remove('grind'); mixer.classList.add('done');
    jarfx.querySelectorAll('.pc').forEach((p) => {
      if (p._a) p._a.cancel();
      const x = rnd(5, 75);
      p.animate([{ opacity: 1, transform: 'translate(' + x + 'px,' + rnd(30, 95) + 'px)' }, { opacity: 0, transform: 'translate(' + x + 'px,108px) scale(.3)' }],
        { duration: rnd(300, 600), fill: 'forwards' });
      setTimeout(() => p.remove(), 700);
    });
    setTimeout(() => { powder.style.opacity = 0; }, 500);
    setTimeout(() => {
      if (flying === 0 && !mixer.classList.contains('grind')) { mixer.classList.remove('up', 'done'); mixUp = false; powder.style.height = '0px'; }
    }, 1000);
    say('Ground to pieces');
  }

  async function throwAway(cardEl, it) {
    const rm = () => setItems(items.filter((i) => i.id !== it.id));
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return rm();
    const r = cardEl.getBoundingClientRect();
    const pinEl = cardEl.querySelector('.pin'), pr = pinEl ? pinEl.getBoundingClientRect() : null;
    const clone = cardEl.cloneNode(true); clone.classList.add('fly'); clone.classList.remove('loading', 'failed');
    ['.acts', '.pin'].forEach((q) => { const n = clone.querySelector(q); if (n) n.remove(); });
    clone.style.cssText = 'left:' + r.left + 'px;top:' + r.top + 'px;width:' + r.width + 'px;height:' + r.height + 'px;transform-origin:50% 0';
    root.appendChild(clone);
    let clip = null;                                          // the clothespin stays on the rope, separate from the card
    if (pr) {
      clip = document.createElement('div'); clip.className = 'pin';
      clip.style.cssText = 'position:fixed;margin:0;z-index:10;pointer-events:none;left:' + pr.left + 'px;top:' + pr.top + 'px;width:' + pr.width + 'px;height:' + pr.height + 'px;transform-origin:50% 0';
      root.appendChild(clip);
    }
    cardEl.style.visibility = 'hidden';
    flying++; clearTimeout(grindTimer);
    if (!mixer.classList.contains('grind')) mixer.style.setProperty('--acc', ACC[it.type] || ACC.file);
    const wig = clone.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(-3deg)' }, { transform: 'rotate(3deg)' }, { transform: 'rotate(0)' }], { duration: 280, iterations: Infinity });
    const cw = clip && clip.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(-6deg)' }, { transform: 'rotate(6deg)' }, { transform: 'rotate(0)' }], { duration: 280, iterations: Infinity });
    if (!mixUp) { mixUp = true; mixer.classList.remove('done'); mixer.classList.add('up'); await sleep(560); }
    mixer.classList.add('open'); await sleep(240);            // blender is ready: lid flips open

    wig.cancel(); if (cw) cw.cancel();
    clone.style.transformOrigin = '50% 50%';
    if (clip) {                                               // the clip squeezes open and lets go
      clip.animate([{ transform: 'rotate(0) scaleY(1)' }, { transform: 'translateY(-5px) rotate(-24deg) scaleY(1.12)', offset: .35 }, { transform: 'rotate(8deg)', offset: .7 }, { transform: 'rotate(0)' }], { duration: 420, fill: 'forwards' });
      setTimeout(() => { clip.animate([{ transform: 'rotate(0)', opacity: 1 }, { transform: 'translateY(46px) rotate(110deg)', opacity: 0 }], { duration: 520, easing: 'ease-in', fill: 'forwards' }).finished.then(() => clip.remove()).catch(() => clip.remove()); }, 420);
    }
    rm();                                                     // gap on the rope closes as the card drops
    const tx = innerWidth / 2, ty = innerHeight - 280 + 62;   // jar mouth
    const dx = tx - (r.left + r.width / 2), dy = ty - (r.top + r.height / 2), side = dx >= 0 ? 1 : -1;
    const T = (x, y, rot, sc) => 'translate(' + x + 'px,' + y + 'px) rotate(' + rot + 'deg) scale(' + sc + ')';
    const fall = clone.animate([
      { transform: T(0, 0, 0, 1), offset: 0, easing: 'ease-out' },
      { transform: T(0, 9, -5 * side, 1), offset: .16, easing: 'ease-in-out' },                      // sags as the clip opens
      { transform: T(side * 4, 16, 6 * side, 1), offset: .26, easing: 'cubic-bezier(.5,0,.9,.55)' },  // let go: gravity takes over
      { transform: T(dx * .5, dy * .72, side * 210, .72), offset: .78, easing: 'cubic-bezier(.3,0,.8,1)' },
      { transform: T(dx, dy - 14, side * 330, .34), opacity: 1, offset: .93 },
      { transform: T(dx, dy + 64, side * 390, .08), opacity: 0, offset: 1 }
    ], { duration: 1250, fill: 'forwards' });
    setTimeout(() => splash(PAL[it.type] || PAL.file), 1150);
    await fall.finished.catch(() => {}); clone.remove();
    flying--;
    if (flying === 0) { mixer.classList.remove('open'); await sleep(300); }
    startGrind(PAL[it.type] || PAL.file);
    clearTimeout(grindTimer); grindTimer = setTimeout(stopGrind, 1900);
  }

  // ---------- render ----------
  function render() {
    tray.textContent = '';
    requestAnimationFrame(updateNav);
    badge.textContent = `🧷 ${items.length}`;
    if (!items.length) {
      const e = document.createElement('div'); e.className = 'empty';
      e.textContent = 'Nothing hanging yet. Copy text, snip (Alt+Shift+S) or download a file.';
      tray.appendChild(e); return;
    }
    items.forEach((it) => tray.appendChild(makeCard(it)));
  }

  const seen = new Set();
  function makeCard(it) {
    const c = document.createElement('div'); c.className = 'card'; c.draggable = true;
    const pin = document.createElement('div'); pin.className = 'pin';
    const prev = document.createElement('div'); prev.className = 'prev';
    const lbl = document.createElement('div'); lbl.className = 'lbl';

    if (it.type === 'text') {
      prev.classList.add('text'); prev.textContent = it.text.slice(0, 220); lbl.textContent = it.text.slice(0, 24);
    } else if (it.dataUrl && it.mime.startsWith('image/')) {
      const img = document.createElement('img'); img.src = it.dataUrl; prev.appendChild(img); lbl.textContent = it.name;
    } else {
      const ext = document.createElement('div'); ext.className = 'ext';
      ext.textContent = (it.name.split('.').pop() || 'file').slice(0, 5).toUpperCase(); prev.appendChild(ext); lbl.textContent = it.name;
    }

    const acts = document.createElement('div'); acts.className = 'acts';
    if (it.type === 'file') {
      const rv = document.createElement('button'); rv.className = 'rv'; rv.textContent = '↗'; rv.title = 'Show in folder';
      rv.onclick = (e) => { e.stopPropagation(); send({ type: 'reveal', downloadId: it.downloadId }); };
      acts.appendChild(rv);
    }
    const x = document.createElement('button'); x.title = 'Delete';
    x.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M6 6l1 14h10l1-14"/><path d="M10 11v6M14 11v6"/></svg>';
    x.onclick = (e) => { e.stopPropagation(); throwAway(c, it); };
    acts.appendChild(x);

    if (it.type === 'file' && !it.dataUrl && !cache[it.id]) c.classList.add(state[it.id] === 'failed' ? 'failed' : 'loading');
    c.dataset.id = it.id;
    if (seen.has(it.id)) c.style.animation = 'none';
    seen.add(it.id);
    c.append(pin, prev, lbl, acts);
    c.addEventListener('pointerdown', (e) => { sw = { x: e.clientX, y: e.clientY, left: tray.scrollLeft }; });
    c.addEventListener('click', () => { if (swiped) return; copyItem(it); });
    c.addEventListener('mouseenter', preload);
    c.addEventListener('dragend', () => { dragging = null; });
    c.addEventListener('dragstart', (e) => {
      if (sw && Math.abs(e.clientX - sw.x) > Math.abs(e.clientY - sw.y) * 1.2) { e.preventDefault(); startSwipe(sw.x, sw.left); return; }
      const dt = e.dataTransfer; dt.effectAllowed = 'copy';
      if (it.type === 'text') dt.setData('text/plain', it.text);
      else if (it.dataUrl || cache[it.id]) { const f = dataUrlToFile(it.dataUrl || cache[it.id], it.name, it.mime); dt.items.add(f); dragging = { file: f, accepted: false }; }
      else {
        e.preventDefault();
        say(state[it.id] === 'failed' ? (noAccess ? 'Turn on "Allow access to file URLs" for SnapLine' : 'File not found or too large (25 MB max)') : 'Still loading this file, try again in a second');
        preload();
      }
    });
    return c;
  }

  // ---------- storage sync across every tab ----------
  // Re-read the rope whenever this tab comes back into view or the rope is opened, so a tab can never show a stale
  // list (for example if the browser froze it in the background and it missed the live update).
  const sameList = (a, b) => a.length === b.length && a.every((x, i) => x.id === b[i].id);
  function refresh() {
    if (dead) return; if (!alive()) return retire();
    chrome.storage.local.get('items').then((r) => { const next = r.items || []; if (!sameList(items, next) || !tray.childElementCount) { items = next; render(); } }).catch(() => {});
  }
  refresh();
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') refresh(); }, { signal: sig });
  addEventListener('focus', refresh, { signal: sig });
  addEventListener('pageshow', refresh, { signal: sig });
  chrome.storage.onChanged.addListener((ch) => {
    if (dead) return;
    if (ch.items) { items = ch.items.newValue || []; render(); }
  });
  $('.hit').onclick = $('.badge').onclick = () => setOpen(!open);
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && open) setOpen(false); }, { capture: true, signal: sig });

  // ---------- copy / cut -> rope ----------
  function onCopy() {
    let t = String(getSelection() || '');
    const el = document.activeElement;
    if (!t && el && typeof el.selectionStart === 'number' && el.selectionEnd > el.selectionStart) {
      t = el.value.slice(el.selectionStart, el.selectionEnd);
    }
    t = t.trim();
    if (t) { send({ type: 'add', item: { type: 'text', text: t.slice(0, 20000) } }); }
  }
  document.addEventListener('copy', onCopy, { capture: true, signal: sig });
  document.addEventListener('cut', onCopy, { capture: true, signal: sig });

  // ---------- snip tool ----------
  function startSnip() {
    setOpen(false);
    const ov = document.createElement('div'); ov.className = 'snip';
    const sel = document.createElement('div'); sel.className = 'sel';
    root.append(ov, sel);
    let sx, sy, rect = null;
    const cancel = () => { ov.remove(); sel.remove(); removeEventListener('keydown', esc, true); };
    const esc = (e) => { if (e.key === 'Escape') cancel(); };
    addEventListener('keydown', esc, true);
    ov.onmousedown = (e) => { sx = e.clientX; sy = e.clientY; sel.style.display = 'block'; };
    ov.onmousemove = (e) => {
      if (sx == null) return;
      rect = { x: Math.min(sx, e.clientX), y: Math.min(sy, e.clientY), w: Math.abs(e.clientX - sx), h: Math.abs(e.clientY - sy) };
      Object.assign(sel.style, { left: rect.x + 'px', top: rect.y + 'px', width: rect.w + 'px', height: rect.h + 'px' });
    };
    ov.onmouseup = async () => {
      const r = rect; cancel();
      if (!r || r.w < 6 || r.h < 6) return;
      host.style.visibility = 'hidden';                     // keep the rope out of the shot
      await new Promise((res) => setTimeout(res, 120));
      const resp = await send({ type: 'capture' });
      host.style.visibility = 'visible';
      if (!resp || !resp.dataUrl) return say('Could not capture this page');
      const img = new Image(); img.src = resp.dataUrl; await img.decode();
      const k = img.naturalWidth / innerWidth;
      const cv = document.createElement('canvas'); cv.width = Math.round(r.w * k); cv.height = Math.round(r.h * k);
      cv.getContext('2d').drawImage(img, r.x * k, r.y * k, r.w * k, r.h * k, 0, 0, cv.width, cv.height);
      const d = new Date();
      await send({ type: 'add', item: { type: 'image', mime: 'image/png', dataUrl: cv.toDataURL('image/png'),
        name: `snip-${String(d.getHours()).padStart(2, '0')}${String(d.getMinutes()).padStart(2, '0')}${String(d.getSeconds()).padStart(2, '0')}.png` } });
      setOpen(true); say('Snip hung on the rope');
    };
  }

  chrome.runtime.onMessage.addListener((m) => {
    if (dead) return;
    if (m.type === 'startSnip') startSnip();
    if (m.type === 'toggle') setOpen(!open);
  });
})();
