// RopeClip service worker: owns the storage queue, downloads, and screen capture.
const MAX_ITEMS = 30;
const MAX_FILE_BYTES = 8 * 1024 * 1024;   // stored with the card
const MAX_LAZY_BYTES = 25 * 1024 * 1024;  // loaded on hover, not stored // files bigger than this hang as "reveal only"

let queue = Promise.resolve();
function addItem(item) {
  queue = queue.then(async () => {
    const { items = [] } = await chrome.storage.local.get('items');
    const top = items[0];
    if (item.type === 'text' && top && top.type === 'text' && top.text === item.text) return;
    items.unshift({ id: crypto.randomUUID(), createdAt: Date.now(), ...item });
    await chrome.storage.local.set({ items: items.slice(0, MAX_ITEMS) });
  }).catch(console.error);
  return queue;
}

function bufferToDataUrl(buf, mime) {
  const bytes = new Uint8Array(buf);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  }
  return `data:${mime};base64,${btoa(bin)}`;
}

// ---- Downloads -> rope ----
// Read the finished file from disk (needs "Allow access to file URLs"), else try the original URL.
async function readDownload(d, maxBytes) {
  const urls = [];
  let fileOk = false;
  try { fileOk = await chrome.extension.isAllowedFileSchemeAccess(); } catch (e) {}
  if (d.filename && fileOk) {
    urls.push('file:///' + encodeURI(d.filename.replace(/\\/g, '/')).replace(/#/g, '%23').replace(/\?/g, '%3F'));
  }
  const web = d.finalUrl || d.url;
  if (/^https?:/.test(web)) urls.push(web);
  for (const u of urls) {
    try {
      const res = await fetch(u, { credentials: 'include' });
      if (!res.ok) continue;
      const buf = await res.arrayBuffer();
      if (buf.byteLength > 0 && buf.byteLength <= maxBytes) return bufferToDataUrl(buf, d.mime || 'application/octet-stream');
    } catch (e) { /* try next source */ }
  }
  return null;
}

chrome.downloads.onChanged.addListener(async (delta) => {
  if (delta.state?.current !== 'complete') return;
  const [d] = await chrome.downloads.search({ id: delta.id });
  if (!d) return;
  const name = d.filename.split(/[\\/]/).pop();
  const item = { type: 'file', name, mime: d.mime || 'application/octet-stream', size: d.fileSize, downloadId: d.id, dataUrl: null };
  item.dataUrl = await readDownload(d, MAX_FILE_BYTES);
  addItem(item);
});

// ---- Messages from content script ----
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.type === 'add') {
    addItem(msg.item).then(() => sendResponse({ ok: true }));
    return true;
  }
  if (msg.type === 'capture') {
    chrome.tabs.captureVisibleTab(sender.tab.windowId, { format: 'png' })
      .then((dataUrl) => sendResponse({ dataUrl }))
      .catch((e) => sendResponse({ error: String(e) }));
    return true;
  }
  if (msg.type === 'loadFile') {
    chrome.downloads.search({ id: msg.downloadId }).then(async ([d]) => {
      let fileAccess = false;
      try { fileAccess = await chrome.extension.isAllowedFileSchemeAccess(); } catch (e) {}
      sendResponse({ dataUrl: d ? await readDownload(d, MAX_LAZY_BYTES) : null, fileAccess });
    });
    return true;
  }
  if (msg.type === 'openSettings') chrome.tabs.create({ url: 'chrome://extensions/?id=' + chrome.runtime.id });
  if (msg.type === 'reveal') chrome.downloads.show(msg.downloadId);
  if (msg.type === 'clipImage') handleClipImage(msg);
});

// ---- OS screenshots (Win+Shift+S, PrintScreen) arrive on the clipboard ----
async function handleClipImage({ hash, dataUrl, mime }) {
  const { lastClipHash } = await chrome.storage.session.get('lastClipHash');
  await chrome.storage.session.set({ lastClipHash: hash });
  if (!lastClipHash || lastClipHash === hash) return; // first read = baseline, same image = ignore
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  addItem({ type: 'image', mime, dataUrl, name: `screenshot-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}.png` });
}

let offscreenPending = null;
function ensureOffscreen() {
  if (!offscreenPending) {
    offscreenPending = (async () => {
      try {
        const ctx = await chrome.runtime.getContexts({ contextTypes: ['OFFSCREEN_DOCUMENT'] });
        if (ctx.length) return;
        await chrome.offscreen.createDocument({
          url: 'offscreen.html',
          reasons: ['CLIPBOARD'],
          justification: 'Watch the clipboard for new screenshots so they can hang on the rope'
        });
      } catch (err) {
        if (!/single offscreen/i.test(String(err))) console.error('offscreen', err);
      }
    })().finally(() => { offscreenPending = null; });
  }
  return offscreenPending;
}
ensureOffscreen();
chrome.runtime.onInstalled.addListener(() => { ensureOffscreen(); injectIntoOpenTabs(); });

// After install, update or reload, tabs that were already open still run the old script (or none at all).
// Put the fresh content script into them so the rope works without refreshing every tab.
async function injectIntoOpenTabs() {
  const tabs = await chrome.tabs.query({ url: ['http://*/*', 'https://*/*'] });
  for (const t of tabs) {
    if (t.discarded || !t.id) continue;
    chrome.scripting.executeScript({ target: { tabId: t.id }, files: ['content.js'] }).catch(() => {}); // Web Store etc. refuse
  }
}
chrome.runtime.onStartup.addListener(ensureOffscreen);

// ---- Shortcut + toolbar button ----
async function sendToActiveTab(message) {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tab?.id) chrome.tabs.sendMessage(tab.id, message).catch(() => {}); // chrome:// pages have no content script
}
chrome.commands.onCommand.addListener((cmd) => { if (cmd === 'snip') sendToActiveTab({ type: 'startSnip' }); });
chrome.action.onClicked.addListener(() => sendToActiveTab({ type: 'toggle' }));
