// Đóng gói trình xem thành 1 file HTML tự chứa.
// Cách chạy: NODE_PATH=<thư mục node_modules có three + esbuild> node build.mjs <file-html-đầu-ra>
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const out = process.argv[2] || join(here, '..', 'goc-lam-viec-3d.html');
const res = await build({
  entryPoints: [join(here, 'viewer.js')],
  bundle: true, minify: true, format: 'iife', write: false, legalComments: 'none',
  nodePaths: (process.env.NODE_PATH || '').split(':').filter(Boolean),
});
const js = res.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const html = readFileSync(join(here, 'viewer.html'), 'utf8').replace('/*BUNDLE*/', () => js);
writeFileSync(out, html);
console.log('wrote', out, (html.length / 1024).toFixed(0) + ' KB');
