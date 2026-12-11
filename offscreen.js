// Polls the clipboard and reports image data only (text is never read or stored from here).
const box = document.getElementById('box');

document.addEventListener('paste', async (e) => {
  const items = e.clipboardData ? [...e.clipboardData.items] : [];
  const img = items.find((i) => i.kind === 'file' && i.type.startsWith('image/'));
  e.preventDefault();
  if (!img) return;
  const file = img.getAsFile();
  if (!file || file.size > 15 * 1024 * 1024) return;
  const buf = await file.arrayBuffer();
  const hashBuf = await crypto.subtle.digest('SHA-1', buf);
  const hash = [...new Uint8Array(hashBuf)].map((b) => b.toString(16).padStart(2, '0')).join('');
  const dataUrl = await new Promise((res) => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(file); });
  chrome.runtime.sendMessage({ type: 'clipImage', hash, dataUrl, mime: file.type });
});

setInterval(() => {
  box.focus();
  document.execCommand('paste');
  box.textContent = '';
}, 1200);
