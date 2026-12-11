#!/usr/bin/env python3
"""Builds the SnapLine website into ./dist.

    python3 build.py --base https://yourname.github.io/snapline

The GitHub Actions workflow passes the real GitHub Pages address automatically,
so canonical links, the sitemap and share previews always point at the live site.
"""
import argparse, json, shutil, html
from pathlib import Path
from datetime import date

ap = argparse.ArgumentParser()
ap.add_argument('--base', default='https://example.github.io/snapline')
ap.add_argument('--out', default='dist')
BASE = ap.parse_args().base.rstrip('/')
OUT = Path(ap.parse_args().out)

STORE = 'https://chromewebstore.google.com/detail/eeggfhbefgkifcdnddjcinimneeikcph'
YT_ID = 'j4ZuyDXq0gU'
EMAIL = 'akulasakethreddy@gmail.com'
UPDATED = date.today().isoformat()
PUBLISHED = '2026-12-11'

ICON = {
 'tabs': '<rect x="3" y="5" width="18" height="15" rx="2"/><path d="M3 9h18M8 5v4"/>',
 'file': '<path d="M14 3H6v18h12V7z"/><path d="M14 3v4h4"/><path d="M9 14l3 3 3-3M12 10v7"/>',
 'cam': '<rect x="3" y="6" width="18" height="14" rx="3"/><circle cx="12" cy="13" r="4"/><path d="M8 6l2-3h4l2 3"/>',
 'lock': '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
 'bolt': '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
 'key': '<rect x="2" y="6" width="20" height="13" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 15h10"/>',
 'copy': '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>',
 'check': '<path d="M5 12l5 5 9-11"/>',
 'chrome': '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3.5"/><path d="M12 8.5h8.3M9 13.8L4.9 6.6M15 13.8l-4.2 7.2"/>',
}
def svg(name, color='currentColor', w=2):
    return f'<svg viewBox="0 0 24 24" fill="none" stroke="{color}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{ICON[name]}</svg>'

def btn_store(label='Add to Chrome, it\'s free', cls='btn'):
    return f'<a class="{cls}" href="{STORE}" rel="noopener" data-cta="store">{svg("chrome", "#1b1305", 2.2) if cls == "btn" else ""}{label}</a>'

def page(path, title, desc, body, schema=None, ogtype='website', root=''):
    url = f'{BASE}/{path}'
    schemas = ''.join(f'<script type="application/ld+json">{json.dumps(s, ensure_ascii=False)}</script>' for s in (schema or []))
    return f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{html.escape(title)}</title>
<meta name="description" content="{html.escape(desc)}">
<link rel="canonical" href="{url}">
<meta name="robots" content="index,follow,max-image-preview:large">
<meta name="theme-color" content="#070b16">
<meta property="og:type" content="{ogtype}">
<meta property="og:site_name" content="SnapLine">
<meta property="og:title" content="{html.escape(title)}">
<meta property="og:description" content="{html.escape(desc)}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{BASE}/img/og-image.jpg">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{html.escape(title)}">
<meta name="twitter:description" content="{html.escape(desc)}">
<meta name="twitter:image" content="{BASE}/img/og-image.jpg">
<link rel="icon" href="{root}img/icon-32.png" sizes="32x32" type="image/png">
<link rel="apple-touch-icon" href="{root}img/apple-touch-icon.png">
<link rel="preload" href="{root}fonts/poppins-latin-800-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="{root}css/site.css">
{schemas}
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="top"><div class="wrap">
<a class="brand" href="{root or './'}" aria-label="SnapLine home"><img src="{root}img/icon-128.png" alt="" width="34" height="34"><span>Snap<b>Line</b></span></a>
<nav class="nav" aria-label="Main">
<a href="{root}#features">Features</a><a href="{root}#how-it-works">How it works</a><a href="{root}clipboard-history-chrome/">Guides</a><a href="{root}#faq">FAQ</a></nav>
{btn_store("Add to Chrome", "btn sm")}
</div></header>
<main id="main">
{body}
</main>
<footer><div class="wrap"><div class="cols">
<div><a class="brand" href="{root or './'}"><img src="{root}img/icon-128.png" alt="" width="34" height="34" loading="lazy"><span>Snap<b>Line</b></span></a>
<p style="margin-top:12px;max-width:420px">SnapLine is a free Chrome and Edge extension that keeps your screenshots, copied text and downloads on a rope at the top of every tab. Snap it. Hang it. Drop it.</p></div>
<div><h4>Guides</h4><ul>
<li><a href="{root}clipboard-history-chrome/">Clipboard history in Chrome</a></li>
<li><a href="{root}screenshot-part-of-webpage-chrome/">Screenshot part of a page</a></li>
<li><a href="{root}drag-files-into-gmail-chatgpt/">Drag files into Gmail &amp; ChatGPT</a></li></ul></div>
<div><h4>SnapLine</h4><ul>
<li><a href="{STORE}" rel="noopener">Chrome Web Store</a></li>
<li><a href="https://www.youtube.com/watch?v={YT_ID}" rel="noopener">Watch the video</a></li>
<li><a href="{root}support/">Support</a></li>
<li><a href="{root}privacy/">Privacy policy</a></li></ul></div>
</div>
<p class="legal">© 2026 SnapLine. Chrome is a trademark of Google LLC. SnapLine is not affiliated with or endorsed by Google, Microsoft or OpenAI.</p>
</div></footer>
<script>
document.querySelectorAll('.video[data-yt]').forEach(function(v){{v.addEventListener('click',function(){{
var f=document.createElement('iframe');f.src='https://www.youtube-nocookie.com/embed/'+v.dataset.yt+'?autoplay=1&rel=0';f.title='SnapLine explainer video';
f.allow='accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen';f.allowFullscreen=true;v.innerHTML='';v.appendChild(f);}},{{once:true}});}});
</script>
</body></html>'''

def faq_html(items):
    return '<div class="faq">' + ''.join(f'<details><summary>{q}</summary><p>{a}</p></details>' for q, a in items) + '</div>'
def faq_schema(items):
    import re
    strip = lambda s: re.sub('<[^>]+>', '', s)
    return {'@context': 'https://schema.org', '@type': 'FAQPage', 'mainEntity': [
        {'@type': 'Question', 'name': strip(q), 'acceptedAnswer': {'@type': 'Answer', 'text': strip(a)}} for q, a in items]}
def crumbs_schema(name, path):
    return {'@context': 'https://schema.org', '@type': 'BreadcrumbList', 'itemListElement': [
        {'@type': 'ListItem', 'position': 1, 'name': 'SnapLine', 'item': BASE + '/'},
        {'@type': 'ListItem', 'position': 2, 'name': name, 'item': f'{BASE}/{path}'}]}
def article_schema(title, desc, path):
    return {'@context': 'https://schema.org', '@type': 'Article', 'headline': title, 'description': desc,
            'image': BASE + '/img/og-image.jpg', 'datePublished': PUBLISHED, 'dateModified': UPDATED,
            'author': {'@type': 'Organization', 'name': 'SnapLine', 'url': BASE + '/'},
            'publisher': {'@type': 'Organization', 'name': 'SnapLine', 'logo': {'@type': 'ImageObject', 'url': BASE + '/img/icon-128.png'}},
            'mainEntityOfPage': f'{BASE}/{path}'}

APP = {'@context': 'https://schema.org', '@type': 'SoftwareApplication', 'name': 'SnapLine: Screenshot & Clipboard History',
       'applicationCategory': 'BrowserApplication', 'operatingSystem': 'Google Chrome, Microsoft Edge',
       'description': 'A free Chrome extension that saves your screenshots, copied text and downloads on a rope at the top of every tab, so you can click to copy or drag the real file into Gmail, ChatGPT and any upload box.',
       'url': BASE + '/', 'downloadUrl': STORE, 'image': BASE + '/img/og-image.jpg',
       'screenshot': [f'{BASE}/img/screenshot-{i}.webp' for i in range(1, 6)],
       'offers': {'@type': 'Offer', 'price': '0', 'priceCurrency': 'USD'}}
VIDEO = {'@context': 'https://schema.org', '@type': 'VideoObject', 'name': 'SnapLine: Screenshot & Clipboard History for Chrome',
         'description': 'See how SnapLine keeps every screenshot, copied text and download on a rope across your Chrome tabs.',
         'thumbnailUrl': [BASE + '/img/video-poster.webp'], 'uploadDate': '2026-12-10', 'duration': 'PT1M38S',
         'embedUrl': f'https://www.youtube.com/embed/{YT_ID}', 'contentUrl': f'https://www.youtube.com/watch?v={YT_ID}'}
SITE = {'@context': 'https://schema.org', '@type': 'WebSite', 'name': 'SnapLine', 'url': BASE + '/'}

def related(root, skip):
    links = [('clipboard-history-chrome/', 'How to see clipboard history in Chrome', 'Windows, Mac, ChromeOS and a better way.'),
             ('screenshot-part-of-webpage-chrome/', 'How to screenshot part of a webpage', 'Four ways, from shortcuts to SnapLine.'),
             ('drag-files-into-gmail-chatgpt/', 'Drag files into Gmail & ChatGPT', 'Skip the Downloads folder entirely.')]
    return '<h2>Related guides</h2><div class="related">' + ''.join(
        f'<a href="{root}{p}">{t}<span>{s}</span></a>' for p, t, s in links if p != skip) + '</div>'
def cta_box():
    return f'<div class="cta-box"><div><h3>Try SnapLine free</h3><p>Screenshots, copied text and downloads on one rope. No account needed.</p></div>{btn_store()}</div>'

# ======================================================================= HOME
HOME_FAQ = [
 ('Is SnapLine free?', 'Yes. SnapLine is free to install and use, with no account and no sign-in.'),
 ('Does Chrome have a clipboard history?', 'No. Chrome only keeps the last thing you copied; each new copy replaces it. SnapLine adds a clipboard history to Chrome that also saves your screenshots and downloads.'),
 ('How do I take a screenshot with SnapLine?', 'Press <kbd>Alt</kbd> + <kbd>Shift</kbd> + <kbd>S</kbd> on any web page and drag a box over the area you want. The snip hangs on the rope straight away. On Windows, screenshots you take with <kbd>Win</kbd> + <kbd>Shift</kbd> + <kbd>S</kbd> are saved to the rope too.'),
 ('Can I drag files from SnapLine into Gmail or ChatGPT?', 'Yes. Drag any card from the rope into an email, a chat or an upload box and it arrives as a real file, not just its file name. To drag downloaded files, turn on "Allow access to file URLs" for SnapLine in chrome://extensions.'),
 ('Is my data private?', 'Yes. Everything SnapLine saves stays in your browser\'s local storage on your own device. SnapLine has no servers, no analytics and no ads, and never uploads, sells or shares your items.'),
 ('How many items does SnapLine keep?', 'Your 30 most recent items. You see six at a glance and swipe sideways for the rest. Delete anything with the trash icon.'),
 ('Does SnapLine work in Microsoft Edge?', 'Yes. SnapLine works in Google Chrome and Microsoft Edge.'),
 ('Why don\'t I see the rope on some pages?', 'Chrome doesn\'t let extensions run on chrome:// pages, the New Tab page or the Chrome Web Store. Tabs that were open before you installed SnapLine may also need one refresh.'),
]
def home():
    root = ''
    hangs = [('#7dd3a8', 'ZIP', 'photos.zip'), ('#f87171', 'PDF', 'invoice.pdf'), ('#f3b95f', 'Aa', 'Copied text'), ('#60a5fa', 'PNG', 'snip-1432.png'), ('#a78bfa', 'MP4', 'promo.mp4'), ('#7dd3a8', 'TXT', 'meeting link')]
    hang_html = ''.join(f'<div class="hang" style="left:{6 + i * 16}%;animation-delay:-{i * .7}s"><div class="p" style="color:{c}">{t}</div><small>{n}</small></div>' for i, (c, t, n) in enumerate(hangs))
    feats = [('cam', '#f3b95f', 'Snip any area', 'Press <kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>S</kbd>, drag a box, done. Windows <kbd>Win</kbd>+<kbd>Shift</kbd>+<kbd>S</kbd> screenshots are saved too.'),
             ('copy', '#60a5fa', 'Clipboard history', 'Every <kbd>Ctrl</kbd>+<kbd>C</kbd> is kept, so copying something new never wipes out what you copied before.'),
             ('file', '#34d399', 'Downloads hang too', 'PDFs, ZIPs, images and videos appear on the rope the moment they finish downloading.'),
             ('tabs', '#a78bfa', 'On every tab', 'Your rope follows you from tab to tab and updates live, so your items are always one click away.'),
             ('lock', '#f472b6', 'Private by design', 'Everything stays on your device. No account, no servers, no tracking, no ads.'),
             ('key', '#38bdf8', 'Real files, not filenames', 'Drag a card into Gmail, ChatGPT or any upload box and it arrives as an actual file.')]
    feat_html = ''.join(f'<div class="tile"><div class="ic" style="background:{c}1f;border:1px solid {c}55;color:{c}">{svg(i)}</div><h3>{t}</h3><p>{d}</p></div>' for i, c, t, d in feats)
    body = f'''
<section class="hero" aria-labelledby="h1">
<svg class="rope" viewBox="0 0 1440 120" preserveAspectRatio="none" aria-hidden="true"><path d="M-20,30 Q720,80 1460,30" fill="none" stroke="#c99a5b" stroke-width="3"/></svg>
{hang_html}
<div class="wrap grid" style="margin-top:70px">
<div>
<span class="eyebrow"><i></i>Free Chrome &amp; Edge extension</span>
<h1 id="h1">Screenshot &amp; <span class="hl">clipboard history</span> for Chrome</h1>
<p class="lead">SnapLine hangs every screenshot, copied text and download on a rope at the top of your browser. Click to copy it again, or drag the real file into Gmail, ChatGPT and any upload box.</p>
<div class="cta-row">{btn_store()}<a class="btn ghost" href="#video">Watch the 90-second demo</a></div>
<div class="trust"><span>{svg("check")}100% free</span><span>{svg("check")}No account</span><span>{svg("check")}Data stays on your device</span></div>
</div>
<div class="shot"><img src="img/screenshot-1.webp" width="1280" height="800" alt="SnapLine clipboard history rope at the top of a Chrome tab with a screenshot, copied text and a downloaded PDF hanging on it" fetchpriority="high"></div>
</div></section>

<section id="problem" class="alt"><div class="wrap">
<div class="sec-head"><span class="kicker">The problem</span><h2>Your clipboard forgets. Your Downloads folder hides.</h2>
<p>Chrome's clipboard only holds one thing: copy something new and the last item is gone for good. Screenshots land on your desktop, downloads pile up by the hundred, and every tab switch means hunting for something you had a minute ago.</p></div>
<div class="grid3">
<div class="tile"><h3>📋 One item at a time</h3><p>Copy a link, then an address, and the link is lost. Chrome has no built-in clipboard history.</p></div>
<div class="tile"><h3>📥 Buried downloads</h3><p>Attaching a file means digging through a folder of invoices, ZIPs and duplicates named "(3)".</p></div>
<div class="tile"><h3>🔁 Broken flow</h3><p>Copy here, search there, paste somewhere else. Every tab switch costs you focus.</p></div>
</div></div></section>

<section id="video"><div class="wrap narrow" style="max-width:960px">
<div class="sec-head"><span class="kicker">See it in action</span><h2>SnapLine in 90 seconds</h2></div>
<div class="video" data-yt="{YT_ID}" role="button" aria-label="Play the SnapLine explainer video"><img src="img/video-poster.webp" width="1280" height="720" alt="SnapLine explainer video: screenshot and clipboard history for Chrome" loading="lazy"><button aria-hidden="true" tabindex="-1"><svg viewBox="0 0 24 24" fill="#1b1305"><path d="M6 4l14 8-14 8z"/></svg></button></div>
</div></section>

<section id="features" class="alt"><div class="wrap">
<div class="sec-head"><span class="kicker">Features</span><h2>Everything you copy, snip and download, <span class="hl">in one place</span></h2>
<p>SnapLine works quietly in the background and keeps your 30 most recent items within reach.</p></div>
<div class="grid3">{feat_html}</div></div></section>

<section id="how-it-works"><div class="wrap">
<div class="sec-head"><span class="kicker">How it works</span><h2>Snap it. Hang it. Drop it.</h2></div>
<div class="feature"><div class="txt"><h3 style="font-size:1.7rem">Snip any part of a page</h3><p>Press <kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>S</kbd>, drag over what you need and the crop swings onto the rope as a PNG.</p>
<ul><li>Works on any normal website</li><li>Windows Snipping Tool screenshots are picked up automatically</li><li>Change the shortcut anytime at chrome://extensions/shortcuts</li></ul></div>
<img class="shot" src="img/screenshot-2.webp" width="1280" height="800" alt="Snipping an area of a web page with the Alt+Shift+S screenshot shortcut in SnapLine" loading="lazy"></div>
<div class="feature rev"><div class="txt"><h3 style="font-size:1.7rem">Drag the real file anywhere</h3><p>Drag a card from the rope into an email, a chat or a form. SnapLine hands over the actual file, so you never paste a bare file name again.</p>
<ul><li>Attach invoices to Gmail in one move</li><li>Give ChatGPT a screenshot or PDF without opening Downloads</li><li>Works with most upload boxes and drop zones</li></ul></div>
<img class="shot" src="img/screenshot-3.webp" width="1280" height="800" alt="Dragging a downloaded PDF from the SnapLine rope into a Gmail email as an attachment" loading="lazy"></div>
<div class="feature"><div class="txt"><h3 style="font-size:1.7rem">Click to copy, swipe to browse</h3><p>Click any card to put it back on your clipboard, then paste with <kbd>Ctrl</kbd>+<kbd>V</kbd>. Six items sit in view; swipe sideways for the rest.</p>
<ul><li>Text and images copy with one click</li><li>Your rope looks the same on every tab</li><li>Page dots show where you are</li></ul></div>
<img class="shot" src="img/screenshot-4.webp" width="1280" height="800" alt="Clicking a card on the SnapLine rope to copy an image and paste it into an email" loading="lazy"></div>
<div class="feature rev"><div class="txt"><h3 style="font-size:1.7rem">Toss what you don't need</h3><p>Hover a card and hit the trash icon. The clip lets go and the item drops into a blender that grinds it to pieces. Tidy, and oddly satisfying.</p>
<ul><li>Delete one item or many in a row</li><li>Respects your system's reduced-motion setting</li></ul></div>
<img class="shot" src="img/screenshot-5.webp" width="1280" height="800" alt="Deleting a clipboard item in SnapLine with the blender animation" loading="lazy"></div>
</div></section>

<section class="alt"><div class="wrap">
<div class="sec-head"><span class="kicker">Get started</span><h2>Up and running in under a minute</h2></div>
<ol class="steps">
<li><h3>Install</h3><p>Add SnapLine from the Chrome Web Store. Refresh tabs you already had open.</p></li>
<li><h3>Capture</h3><p>Copy text, snip with <kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>S</kbd>, or download a file.</p></li>
<li><h3>Open the rope</h3><p>Click the rope at the top of the page or the SnapLine toolbar icon.</p></li>
<li><h3>Reuse</h3><p>Click a card to copy it, or drag it into any upload box.</p></li>
</ol>
<p style="text-align:center;color:var(--muted);margin-top:24px;font-size:.95rem">Tip: to drag downloaded files, open <strong>chrome://extensions → SnapLine → Details</strong> and turn on <strong>Allow access to file URLs</strong>.</p>
</div></section>

<section><div class="wrap">
<div class="sec-head"><span class="kicker">Compare</span><h2>SnapLine vs. the built-in clipboard</h2></div>
<div class="tablewrap"><table>
<thead><tr><th scope="col">Feature</th><th scope="col">Chrome clipboard</th><th scope="col">Windows <kbd>Win</kbd>+<kbd>V</kbd></th><th scope="col">SnapLine</th></tr></thead>
<tbody>
<tr><td>Keeps more than one copied item</td><td class="no">No</td><td class="yes">Yes</td><td class="yes">Yes</td></tr>
<tr><td>Snip part of a web page</td><td class="no">No</td><td class="part">Separate tool</td><td class="yes">Yes</td></tr>
<tr><td>Saves downloaded files</td><td class="no">No</td><td class="no">No</td><td class="yes">Yes</td></tr>
<tr><td>Drag real files into upload boxes</td><td class="no">No</td><td class="no">No</td><td class="yes">Yes</td></tr>
<tr><td>Visible on every tab</td><td class="no">No</td><td class="no">No</td><td class="yes">Yes</td></tr>
<tr><td>Works on Mac and Chromebook</td><td>n/a</td><td class="no">Windows only</td><td class="yes">Yes</td></tr>
</tbody></table></div>
</div></section>

<section class="alt"><div class="wrap">
<div class="sec-head"><span class="kicker">Who it's for</span><h2>Built for people who live in their browser</h2></div>
<div class="grid2">
<div class="tile"><h3>🎓 Students</h3><p>Collect quotes, screenshots and PDFs from ten tabs, then drop them into your notes or assignment in one go.</p></div>
<div class="tile"><h3>💼 Freelancers</h3><p>Drag invoices and deliverables straight into client emails, without searching through Downloads.</p></div>
<div class="tile"><h3>💻 Developers</h3><p>Grab error messages, logs and config lines, and hand them to ChatGPT or your issue tracker when you need them.</p></div>
<div class="tile"><h3>🎨 Designers</h3><p>Snip references from anywhere on the web and keep your moodboard in view while you work.</p></div>
</div></div></section>

<section id="faq"><div class="wrap narrow">
<div class="sec-head"><span class="kicker">FAQ</span><h2>Frequently asked questions</h2></div>
{faq_html(HOME_FAQ)}
</div></section>

<section class="final"><div class="wrap">
<h2>Never lose what you copy again</h2>
<p>Join SnapLine and keep your screenshots, copied text and downloads one click away on every tab.</p>
{btn_store()}
</div></section>'''
    return page('', 'SnapLine: Free Screenshot & Clipboard History for Chrome',
                'Free Chrome extension that keeps your screenshots, copied text and downloads on every tab. Click to copy or drag real files into Gmail and ChatGPT.',
                body, [SITE, APP, VIDEO, faq_schema(HOME_FAQ)], root=root)

# ======================================================================= GUIDE 1
def guide_clipboard():
    root = '../'; path = 'clipboard-history-chrome/'
    title = 'How to See Clipboard History in Chrome (Windows, Mac, ChromeOS)'
    desc = 'Chrome has no built-in clipboard history. Here\'s how to view it on Windows, Mac and Chromebook, and how to keep copied text and screenshots in Chrome.'
    faq = [('Does Google Chrome have a clipboard history?', 'No. Chrome uses your computer\'s system clipboard, which only holds the most recent item. To keep a history inside Chrome you need an extension such as SnapLine.'),
           ('How do I open clipboard history on Windows?', 'Press <kbd>Win</kbd> + <kbd>V</kbd>. The first time, Windows asks you to turn clipboard history on.'),
           ('How do I see clipboard history on a Chromebook?', 'Press <kbd>Search</kbd> + <kbd>V</kbd> (or <kbd>Launcher</kbd> + <kbd>V</kbd>) to see your recent copied items.'),
           ('Where do copied items go?', 'Copied items go to your system clipboard in memory. Unless clipboard history is turned on or you use a clipboard manager, each new copy replaces the previous one.')]
    body = f'''<article class="article"><div class="wrap narrow">
<nav class="crumbs" aria-label="Breadcrumb"><a href="../">SnapLine</a> › Guides › Clipboard history in Chrome</nav>
<h1>How to see clipboard history in Chrome</h1>
<p class="meta">Updated {UPDATED} · 5 min read</p>
<div class="prose">
<p><strong>Short answer:</strong> Google Chrome does not have its own clipboard history. When you copy something, it goes to your computer's clipboard, which only remembers the <em>last</em> item. To see more than that you can use your operating system's clipboard history, or add a clipboard manager extension to Chrome.</p>
<nav class="toc" aria-label="Contents"><strong>In this guide</strong><ol>
<li><a href="#why">Why Chrome forgets what you copied</a></li><li><a href="#windows">Clipboard history on Windows</a></li><li><a href="#mac">Clipboard history on Mac</a></li>
<li><a href="#chromebook">Clipboard history on Chromebook</a></li><li><a href="#snapline">Keep clipboard history inside Chrome with SnapLine</a></li><li><a href="#faq">FAQ</a></li></ol></nav>

<h2 id="why">Why Chrome forgets what you copied</h2>
<p>Every browser shares one clipboard with the rest of your computer. Copy a link, then copy an address, and the link is overwritten. There is no menu in Chrome to bring it back, and it doesn't keep screenshots or downloaded files anywhere you can quickly reuse them.</p>

<h2 id="windows">How to view clipboard history on Windows 10 and 11</h2>
<ol><li>Press <kbd>Win</kbd> + <kbd>V</kbd>.</li><li>If it's your first time, click <strong>Turn on</strong>.</li><li>Copy a few things, then press <kbd>Win</kbd> + <kbd>V</kbd> again and click an item to paste it.</li></ol>
<p>Windows keeps a limited number of recent text and image items and clears unpinned ones when you restart. It doesn't save files you download, and it only works on Windows.</p>

<h2 id="mac">How to view clipboard on a Mac</h2>
<p>In Finder, choose <strong>Edit → Show Clipboard</strong> to see what's currently copied. Depending on your macOS version, there may be no built-in list of earlier items, which is why many Mac users add a clipboard manager.</p>

<h2 id="chromebook">How to see clipboard history on a Chromebook</h2>
<p>Press <kbd>Search</kbd> + <kbd>V</kbd> (or <kbd>Launcher</kbd> + <kbd>V</kbd>) to open a small menu of your most recent copied items, then pick one to paste.</p>

<h2 id="snapline">Keep a clipboard history inside Chrome with SnapLine</h2>
<p>System clipboard tools only cover text and images, and they look different on every computer. <a href="../">SnapLine</a> adds a clipboard history right inside Chrome and Edge that also holds your screenshots and downloads:</p>
<ul><li><strong>Every copy is kept.</strong> Each <kbd>Ctrl</kbd> + <kbd>C</kbd> in a web page hangs on a rope at the top of the tab.</li>
<li><strong>Screenshots too.</strong> Snip any area with <kbd>Alt</kbd> + <kbd>Shift</kbd> + <kbd>S</kbd>; Windows screenshots are picked up from the clipboard.</li>
<li><strong>Downloads too.</strong> Finished downloads hang automatically, ready to drag into Gmail or ChatGPT.</li>
<li><strong>Same on every tab and every OS.</strong> Works on Windows, Mac and Chromebook.</li>
<li><strong>Private.</strong> Everything stays in your browser's local storage on your device.</li></ul>
<figure><img class="shot" src="../img/screenshot-4.webp" width="1280" height="800" alt="SnapLine showing clipboard history cards at the top of a Chrome tab" loading="lazy"><figcaption>SnapLine keeps your last 30 items on a rope at the top of every tab.</figcaption></figure>
<h3>How to use it</h3>
<ol><li>Install SnapLine from the Chrome Web Store and refresh open tabs.</li><li>Copy text as usual.</li><li>Click the rope at the top of the page to open your clipboard history.</li><li>Click a card to copy it again, then paste with <kbd>Ctrl</kbd> + <kbd>V</kbd>.</li></ol>
{cta_box()}
<h2 id="faq">FAQ</h2>
{faq_html(faq)}
{related(root, path)}
</div></div></article>'''
    return page(path, title, desc, body, [article_schema(title, desc, path), crumbs_schema('Clipboard history in Chrome', path), faq_schema(faq)], 'article', root)

# ======================================================================= GUIDE 2
def guide_screenshot():
    root = '../'; path = 'screenshot-part-of-webpage-chrome/'
    title = 'How to Screenshot Part of a Webpage in Chrome (4 Easy Ways)'
    desc = 'Screenshot just part of a webpage in Chrome: shortcuts for Windows and Mac, Chrome DevTools, and a one-shortcut extension that keeps every snip.'
    faq = [('What is the shortcut to screenshot part of the screen?', 'On Windows press <kbd>Win</kbd> + <kbd>Shift</kbd> + <kbd>S</kbd>. On a Mac press <kbd>Cmd</kbd> + <kbd>Shift</kbd> + <kbd>4</kbd>. With SnapLine in Chrome, press <kbd>Alt</kbd> + <kbd>Shift</kbd> + <kbd>S</kbd>.'),
           ('Does Chrome have a built-in screenshot tool?', 'Chrome DevTools can capture an area or a full page: press F12, then <kbd>Ctrl</kbd> + <kbd>Shift</kbd> + <kbd>P</kbd> and type "screenshot".'),
           ('Can SnapLine capture a full scrolling page?', 'No. SnapLine snips the part of the page that is visible on screen. For a full-length page, use the DevTools "Capture full size screenshot" command.')]
    body = f'''<article class="article"><div class="wrap narrow">
<nav class="crumbs" aria-label="Breadcrumb"><a href="../">SnapLine</a> › Guides › Screenshot part of a webpage</nav>
<h1>How to screenshot part of a webpage in Chrome</h1>
<p class="meta">Updated {UPDATED} · 4 min read</p>
<div class="prose">
<p>Need just a chart, a price or an error message, not the whole screen? Here are four ways to capture part of a page in Chrome, from built-in shortcuts to an extension that keeps every snip ready to paste or drag.</p>
<nav class="toc" aria-label="Contents"><strong>In this guide</strong><ol>
<li><a href="#snapline">SnapLine: Alt + Shift + S</a></li><li><a href="#windows">Windows: Win + Shift + S</a></li><li><a href="#mac">Mac: Cmd + Shift + 4</a></li><li><a href="#devtools">Chrome DevTools</a></li><li><a href="#faq">FAQ</a></li></ol></nav>

<h2 id="snapline">1. SnapLine: press Alt + Shift + S</h2>
<p>With <a href="../">SnapLine</a> installed, press <kbd>Alt</kbd> + <kbd>Shift</kbd> + <kbd>S</kbd> on any web page, drag a box and let go. The crop is saved as a PNG and hangs on the rope at the top of every tab, so you can:</p>
<ul><li>click it to copy the image and paste it anywhere with <kbd>Ctrl</kbd> + <kbd>V</kbd>,</li><li>drag it into Gmail, ChatGPT, Slack or any upload box as a real file,</li><li>find it again later without searching your desktop.</li></ul>
<figure><img class="shot" src="../img/screenshot-2.webp" width="1280" height="800" alt="Selecting part of a webpage with SnapLine's Alt+Shift+S snip tool in Chrome" loading="lazy"><figcaption>Drag a box over the part you need; it lands on the rope instantly.</figcaption></figure>
<div class="callout">If <kbd>Alt</kbd> + <kbd>Shift</kbd> + <kbd>S</kbd> is already used by another app, change it at <strong>chrome://extensions/shortcuts</strong>.</div>

<h2 id="windows">2. Windows: Win + Shift + S</h2>
<ol><li>Press <kbd>Win</kbd> + <kbd>Shift</kbd> + <kbd>S</kbd>.</li><li>Choose <strong>Rectangle</strong> and drag over the area.</li><li>The screenshot is copied to your clipboard. Paste it with <kbd>Ctrl</kbd> + <kbd>V</kbd>.</li></ol>
<p>With SnapLine installed, these screenshots are also saved to your rope automatically, so they don't vanish the next time you copy something.</p>

<h2 id="mac">3. Mac: Cmd + Shift + 4</h2>
<p>Press <kbd>Cmd</kbd> + <kbd>Shift</kbd> + <kbd>4</kbd> and drag to save a screenshot file to your desktop. Add <kbd>Ctrl</kbd> (<kbd>Cmd</kbd> + <kbd>Ctrl</kbd> + <kbd>Shift</kbd> + <kbd>4</kbd>) to copy it to the clipboard instead.</p>

<h2 id="devtools">4. Chrome DevTools: capture an area or the full page</h2>
<ol><li>Press <kbd>F12</kbd> to open DevTools.</li><li>Press <kbd>Ctrl</kbd> + <kbd>Shift</kbd> + <kbd>P</kbd> (<kbd>Cmd</kbd> + <kbd>Shift</kbd> + <kbd>P</kbd> on Mac).</li><li>Type <strong>screenshot</strong> and choose <strong>Capture area screenshot</strong> or <strong>Capture full size screenshot</strong>.</li></ol>
<p>DevTools saves the image to your Downloads folder. It's powerful but slow for everyday use.</p>

<h2>Which method should you use?</h2>
<ul><li><strong>Quick snips you'll reuse in Chrome:</strong> SnapLine.</li><li><strong>Anything outside the browser:</strong> your operating system's shortcut.</li><li><strong>A full scrolling page:</strong> Chrome DevTools.</li></ul>
{cta_box()}
<h2 id="faq">FAQ</h2>
{faq_html(faq)}
{related(root, path)}
</div></div></article>'''
    return page(path, title, desc, body, [article_schema(title, desc, path), crumbs_schema('Screenshot part of a webpage', path), faq_schema(faq)], 'article', root)

# ======================================================================= GUIDE 3
def guide_drag():
    root = '../'; path = 'drag-files-into-gmail-chatgpt/'
    title = 'How to Drag and Drop Files into Gmail and ChatGPT Faster'
    desc = 'Stop digging through Downloads. Drag downloaded files, screenshots and PDFs straight into Gmail, ChatGPT and any upload box from Chrome.'
    faq = [('Why does dragging into Gmail paste the file name instead of attaching it?', 'When a drag starts inside the browser, some sites treat it as text. SnapLine hands the real file to the page\'s own upload field, so it attaches properly.'),
           ('How big can the files be?', 'SnapLine can drag files up to 25 MB. Larger files still hang on the rope and open with the "show in folder" button. Gmail itself limits attachments to 25 MB.'),
           ('Why can\'t I drag my downloaded files?', 'Chrome blocks extensions from reading downloaded files until you allow it. Open chrome://extensions → SnapLine → Details and turn on "Allow access to file URLs".')]
    body = f'''<article class="article"><div class="wrap narrow">
<nav class="crumbs" aria-label="Breadcrumb"><a href="../">SnapLine</a> › Guides › Drag files into Gmail &amp; ChatGPT</nav>
<h1>How to drag and drop files into Gmail and ChatGPT faster</h1>
<p class="meta">Updated {UPDATED} · 4 min read</p>
<div class="prose">
<p>The usual way to attach a file is slow: download it, open the attach dialog, find your Downloads folder, scroll past dozens of files with names like <em>invoice (3).pdf</em>, and pick the right one. Here's a faster way that skips the folder entirely.</p>

<h2>The quick way: drag from the SnapLine rope</h2>
<p><a href="../">SnapLine</a> hangs every finished download, screenshot and copied text on a rope at the top of your Chrome tabs. To attach something:</p>
<ol><li>Download the file as usual. It appears on the rope when it finishes.</li><li>Switch to Gmail, ChatGPT or any site with an upload box. Your rope comes along.</li><li>Click the rope to open it and drag the card into the email or chat.</li></ol>
<p>The file arrives as a real attachment, not as its file name in the text.</p>
<figure><img class="shot" src="../img/screenshot-3.webp" width="1280" height="800" alt="Dragging a PDF invoice from SnapLine into a Gmail email in Chrome" loading="lazy"><figcaption>Dragging an invoice from the rope straight into a Gmail email.</figcaption></figure>

<h2>One-time setup: allow access to file URLs</h2>
<p>Chrome protects your downloaded files, so SnapLine needs your permission to read them:</p>
<ol><li>Open <strong>chrome://extensions</strong>.</li><li>Find SnapLine and click <strong>Details</strong>.</li><li>Turn on <strong>Allow access to file URLs</strong>.</li></ol>
<div class="callout">Screenshots and copied text work without this setting. It's only needed for files you download.</div>

<h2>Works great with</h2>
<ul><li><strong>Gmail and Outlook:</strong> attach invoices, contracts and photos.</li><li><strong>ChatGPT and other AI chats:</strong> give it a screenshot, PDF or spreadsheet in one move.</li><li><strong>Google Drive, forms and job portals:</strong> drop files into upload fields.</li><li><strong>Slack, WhatsApp Web and Notion:</strong> share files without opening Finder or Explorer.</li></ul>
<p>Most sites accept the file directly. If a site has no upload box where you drop, SnapLine shows a short message instead of pasting text.</p>

<h2>Tips</h2>
<ul><li>Cards look dimmed for a moment while SnapLine loads a large file. Wait for it to brighten, then drag.</li><li>If you moved or deleted the original download, its card turns red because the file can't be found.</li><li>Click a screenshot card instead of dragging it to copy the image and paste it with <kbd>Ctrl</kbd> + <kbd>V</kbd>.</li></ul>
{cta_box()}
<h2 id="faq">FAQ</h2>
{faq_html(faq)}
{related(root, path)}
</div></div></article>'''
    return page(path, title, desc, body, [article_schema(title, desc, path), crumbs_schema('Drag files into Gmail & ChatGPT', path), faq_schema(faq)], 'article', root)

# ======================================================================= PRIVACY
def privacy():
    root = '../'; path = 'privacy/'
    body = f'''<article class="article"><div class="wrap narrow"><div class="prose">
<h1>Privacy policy</h1>
<p class="meta">Last updated {PUBLISHED}</p>
<p>SnapLine: Screenshot &amp; Clipboard History ("SnapLine") is a browser extension for Google Chrome and Microsoft Edge. This policy explains what SnapLine handles and how. <strong>In short: everything stays on your own device. SnapLine does not collect, transmit, sell or share your data.</strong></p>
<h2>What SnapLine stores</h2>
<p>To show your items on the rope, SnapLine saves the following in your browser's local extension storage (<code>chrome.storage.local</code>) on your computer:</p>
<ul><li><strong>Text you copy or cut</strong> on web pages (up to 20,000 characters per item).</li>
<li><strong>Images on your clipboard</strong>, such as screenshots taken with your operating system's tools or images copied from a web page. SnapLine checks the clipboard for new images only; it does not read clipboard text in the background.</li>
<li><strong>Snips you take</strong> with the SnapLine snip tool, which captures the visible part of the current tab only when you start a snip.</li>
<li><strong>Information about files you download</strong> (file name, type, size and download ID) and, for files up to 8 MB, a copy of the file's contents so you can drag it later.</li></ul>
<p>SnapLine keeps your 30 most recent items and removes older ones automatically.</p>
<h2>What SnapLine does not do</h2>
<ul><li>No accounts, sign-in, analytics, tracking, advertising or remote servers.</li><li>Your items are never uploaded, sold, shared or used for any purpose other than showing them to you.</li><li>SnapLine does not read your browsing history, passwords or form data.</li></ul>
<h2>Network requests</h2>
<p>SnapLine makes one kind of network request: if a downloaded file cannot be read from your disk, SnapLine may fetch it again from the same web address you downloaded it from, so the card can be dragged. This request goes only to that original website, never to SnapLine or any third party.</p>
<h2>Permissions and why they're needed</h2>
<ul><li><strong>storage, unlimitedStorage:</strong> to save your items locally.</li><li><strong>clipboardRead, offscreen:</strong> to notice new images on your clipboard, such as screenshots.</li><li><strong>downloads:</strong> to add finished downloads to the rope and show them in their folder.</li><li><strong>tabs, scripting and access to websites:</strong> to show the rope on your pages, detect copied text, take snips and add the rope to tabs that were already open.</li></ul>
<h2>Deleting your data</h2>
<p>Delete any item with the trash icon on its card. Uninstalling SnapLine removes everything it stored.</p>
<h2>Children</h2>
<p>SnapLine is not directed at children and does not knowingly collect information from anyone.</p>
<h2>Changes</h2>
<p>If this policy changes, the new version will be posted on this page with a new date.</p>
<h2>Contact</h2>
<p>Questions? Email <a href="mailto:{EMAIL}">{EMAIL}</a>.</p>
</div></div></article>'''
    return page(path, 'Privacy Policy | SnapLine', 'SnapLine keeps your screenshots, copied text and downloads on your own device. No accounts, no tracking, no servers. Read the full privacy policy.', body, [crumbs_schema('Privacy policy', path)], root=root)

# ======================================================================= SUPPORT
def support():
    root = '../'; path = 'support/'
    faq = [('The rope doesn\'t appear on a page.', 'Refresh the tab once. Chrome doesn\'t allow extensions on chrome:// pages, the New Tab page, the Chrome Web Store or PDF viewer tabs.'),
           ('Dragging a downloaded file doesn\'t work.', 'Open chrome://extensions → SnapLine → Details and turn on "Allow access to file URLs". Make sure the file is still in the folder it was downloaded to and is under 25 MB.'),
           ('Alt + Shift + S does nothing.', 'Another app may be using the shortcut. Set a new one at chrome://extensions/shortcuts.'),
           ('My Windows screenshot didn\'t appear.', 'The first image after installing is used as a starting point and isn\'t saved. Take a new screenshot and give it a second or two.'),
           ('How do I delete everything?', 'Delete items with the trash icon, or uninstall SnapLine to remove all of its data.')]
    body = f'''<article class="article"><div class="wrap narrow"><div class="prose">
<h1>SnapLine support</h1>
<p class="meta">Help, troubleshooting and contact</p>
<p>Most questions are answered below. Still stuck? Email <a href="mailto:{EMAIL}?subject=SnapLine%20support">{EMAIL}</a> with your browser (Chrome or Edge), your operating system and what you tried. A screenshot helps.</p>
<h2>Troubleshooting</h2>
{faq_html(faq)}
<h2>Feature requests</h2>
<p>Have an idea? Email it to <a href="mailto:{EMAIL}?subject=SnapLine%20idea">{EMAIL}</a>. Every suggestion is read.</p>
{related(root, '')}
</div></div></article>'''
    return page(path, 'Support & Help | SnapLine', 'Get help with SnapLine: fix the rope not showing, enable dragging downloaded files, change the snip shortcut, and contact support.', body, [crumbs_schema('Support', path), faq_schema(faq)], root=root)

def notfound():
    # 404 page: absolute links so it works at any depth
    body = f'''<section class="final" style="padding:140px 0"><div class="wrap"><h1>This page fell off the rope</h1><p>The page you're looking for doesn't exist.</p><a class="btn" href="{BASE}/">Back to SnapLine</a></div></section>'''
    return page('404.html', 'Page not found | SnapLine', 'This page could not be found.', body, root=BASE + '/').replace('<meta name="robots" content="index,follow,max-image-preview:large">', '<meta name="robots" content="noindex">')

# ======================================================================= write
if OUT.exists(): shutil.rmtree(OUT)
shutil.copytree('static', OUT)
pages = {'index.html': home(), 'clipboard-history-chrome/index.html': guide_clipboard(), 'screenshot-part-of-webpage-chrome/index.html': guide_screenshot(),
         'drag-files-into-gmail-chatgpt/index.html': guide_drag(), 'privacy/index.html': privacy(), 'support/index.html': support(), '404.html': notfound()}
for p, h in pages.items():
    f = OUT / p; f.parent.mkdir(parents=True, exist_ok=True); f.write_text(h, encoding='utf-8')
urls = [('', '1.0'), ('clipboard-history-chrome/', '0.8'), ('screenshot-part-of-webpage-chrome/', '0.8'), ('drag-files-into-gmail-chatgpt/', '0.8'), ('support/', '0.5'), ('privacy/', '0.3')]
(OUT / 'sitemap.xml').write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    ''.join(f'<url><loc>{BASE}/{u}</loc><lastmod>{UPDATED}</lastmod><priority>{pr}</priority></url>\n' for u, pr in urls) + '</urlset>\n')
(OUT / 'robots.txt').write_text(f'User-agent: *\nAllow: /\n\nSitemap: {BASE}/sitemap.xml\n')
(OUT / '.nojekyll').write_text('')
print('built', len(pages), 'pages for', BASE)
