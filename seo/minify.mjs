#!/usr/bin/env node
// Minifies readable sources into the files the site serves. Run last in the build chain:
//   NODE_PATH=<dir with esbuild>/node_modules node seo/minify.mjs
// Sources stay readable in assets-src/, tools-src/, club-src/ and launch-src/<chain>/.
// Only whitespace and syntax are minified; identifiers are never renamed, so globals used by inline handlers keep their names.
import { createRequire } from 'node:module';
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const esbuild = createRequire(import.meta.url)('esbuild');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const jobs = [];
const add = (srcDir, outDir, names) => { for (const n of names) if (fs.existsSync(path.join(ROOT, srcDir, n))) jobs.push([path.join(srcDir, n), path.join(outDir, n)]); };
add('assets-src', 'assets', fs.readdirSync(path.join(ROOT, 'assets-src')).filter(f => /\.(js|css)$/.test(f)));
add('tools-src', 'tools', ['tools.css', 'rh-rpc.js', 'approvals.js', 'calc.js']);
add('club-src', 'club', ['club.css', 'club.js']);
for (const c of fs.readdirSync(path.join(ROOT, 'launch-src'))) add(path.join('launch-src', c), path.join('launch', c), ['app.css', 'app.js', 'app.module.js']);
let before = 0, after = 0;
for (const [src, out] of jobs) {
  const code = fs.readFileSync(path.join(ROOT, src), 'utf8');
  const r = await esbuild.transform(code, { loader: src.endsWith('.css') ? 'css' : 'js', minifyWhitespace: true, minifySyntax: true, minifyIdentifiers: false, legalComments: 'none', charset: 'utf8', target: 'es2020' });
  fs.mkdirSync(path.dirname(path.join(ROOT, out)), { recursive: true });
  fs.writeFileSync(path.join(ROOT, out), r.code);
  before += code.length; after += r.code.length;
}
console.log(`minified ${jobs.length} files: ${before} -> ${after} bytes`);
