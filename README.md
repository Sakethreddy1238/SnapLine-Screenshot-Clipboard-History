# SnapLine website

Fast, SEO-ready static website for the SnapLine Chrome extension.

```
build.py                    builds every page into dist/ (no dependencies, plain Python 3)
static/                     css, fonts, images (copied into dist/)
.github/workflows/deploy.yml   builds and publishes to GitHub Pages on every push
```

Pages: home `/`, three keyword guides (`/clipboard-history-chrome/`, `/screenshot-part-of-webpage-chrome/`, `/drag-files-into-gmail-chatgpt/`), `/privacy/`, `/support/`, `404.html`, plus `sitemap.xml` and `robots.txt`.

## Publish on GitHub Pages (about 5 minutes)

1. On GitHub, create a new **public** repository, for example `snapline`.
   - Name it `YOURUSERNAME.github.io` instead if you want the site at the root address `https://YOURUSERNAME.github.io/`.
2. Upload everything in this folder (including the hidden `.github` folder) to the repository's `main` branch.
   - Easiest: on the repo page click **Add file → Upload files** and drag the folder contents in. If the `.github` folder doesn't upload, create the file `.github/workflows/deploy.yml` with **Add file → Create new file** and paste its contents.
3. Go to **Settings → Pages**, and under **Build and deployment → Source** choose **GitHub Actions**.
4. Open the **Actions** tab and wait for "Deploy SnapLine website" to finish (about 1 minute). Your site is live at the address shown there.

The workflow passes your real site address to `build.py`, so canonical links, the sitemap and social previews are always correct, including if you later add a custom domain.

## Connect it to the Chrome Web Store listing

In the developer dashboard, **Store listing → Additional fields**:
- **Homepage URL:** your site address, e.g. `https://YOURUSERNAME.github.io/snapline/`
- **Support URL:** `…/support/`

In **Privacy → Privacy policy URL:** `…/privacy/`

## Get it on Google

1. Go to [Google Search Console](https://search.google.com/search-console), add a **URL prefix** property with your site address.
2. Verify with the **HTML file** method: download Google's file, put it in `static/`, push, and click Verify.
3. **Sitemaps →** submit `sitemap.xml`.
4. **URL inspection →** paste the home page address and click **Request indexing**. Repeat for each guide.
5. Do the same in [Bing Webmaster Tools](https://www.bing.com/webmasters) (it can import from Search Console in one click). Bing also feeds DuckDuckGo and ChatGPT search.

## Edit content

Every page's text lives in `build.py` (one function per page). Change it, push, and the site rebuilds itself.
To preview locally: `python3 build.py --base http://localhost:8000 && python3 -m http.server -d dist 8000`.
