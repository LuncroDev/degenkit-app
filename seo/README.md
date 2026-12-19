# SEO notları (degenkit.app)
Yeni sayfa/başlık değiştirince:  `python3 seo/apply_seo.py && python3 blog-src/build.py`
Yeni blog yazısı ekleyince:      `python3 blog-src/build.py`   (sitemap, RSS, şema otomatik)
Deploy sonrası bir kez:          `python3 seo/indexnow.py`      (Bing, Yandex, Naver, Seznam'a anında bildirim)

## Elle yapılacaklar (bende hesap yok, sende yapılır, ~10 dk)
1. Google Search Console → "URL prefix" ile https://degenkit.app/ ekle (DNS TXT ya da HTML meta ile doğrula) → Sitemaps: `sitemap.xml`
2. Bing Webmaster Tools → "Import from Google Search Console" ile tek tıkla içe aktar
3. Yandex Webmaster ve (isteğe bağlı) Naver Search Advisor / Baidu: sitemap.xml ekle
4. Netlify: Domain settings'te www → apex (degenkit.app) yönlendirmesi ve HTTPS açık olsun

## Sıra
`python3 seo/apply_seo.py && python3 seo/add_guides.py && python3 blog-src/build.py && python3 docs-src/build.py && python3 tools-src/build.py` (add_guides, apply_seo'dan SONRA çalışmalı; FAQ schema'sını apply_seo siler).

## Build chain (December 2026)

Run in this order from the repo root:

```
python3 seo/apply_seo.py && python3 seo/add_guides.py && python3 blog-src/build.py && python3 docs-src/build.py && python3 tools-src/build.py && python3 club-src/build.py && node seo/minify.mjs
```

`seo/minify.mjs` needs `esbuild` (`npm i esbuild`, or point `NODE_PATH` at a folder that has it). It is the last step and writes the minified files the site serves:

| Edit this (readable source) | Served file (generated, do not edit) |
|---|---|
| `assets-src/*.css`, `assets-src/*.js` | `assets/` |
| `tools-src/*.css`, `tools-src/*.js` | `tools/` |
| `club-src/club.css`, `club-src/club.js` | `club/` |
| `launch-src/<chain>/app.css`, `app.js`, `app.module.js` | `launch/<chain>/` |

The launch pages no longer carry inline CSS or app scripts: `launch/<chain>/index.html` links to the three `app.*` files in the same folder. Only whitespace and syntax are minified; identifiers are never renamed.

Blog front matter accepts `h1:` (on-page heading when it should differ from `title`) and `updated:`. Docs pages accept `updated:` and turn `### Question?` blocks into FAQ structured data.
