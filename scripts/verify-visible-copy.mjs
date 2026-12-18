import fs from 'node:fs';
import path from 'node:path';

// Guard against AI-attribution copy reappearing in user-visible text.
// Collection data (data/, public/data/) is intentionally not scanned:
// item titles/descriptions are the owner's records, not site copy.
const banned = /AI\s*生成|由\s*AI|AI\s*助手製作|人工智慧/;

const roots = ['index.html', 'src', 'worker/src'];
const publicHtml = fs
  .readdirSync('public', { withFileTypes: true })
  .filter((entry) => entry.isFile() && entry.name.endsWith('.html'))
  .map((entry) => path.join('public', entry.name));

function collect(target) {
  if (!fs.statSync(target).isDirectory()) return [target];
  return fs
    .readdirSync(target, { withFileTypes: true })
    .flatMap((entry) => collect(path.join(target, entry.name)))
    .filter((file) => /\.(?:html|ts|css)$/.test(file));
}

const files = [...roots.flatMap(collect), ...publicHtml];
const hits = [];
for (const file of files) {
  fs.readFileSync(file, 'utf8')
    .split('\n')
    .forEach((line, index) => {
      if (banned.test(line)) hits.push(`${file}:${index + 1}: ${line.trim()}`);
    });
}

if (hits.length) {
  throw new Error(`Banned AI-attribution copy in visible text:\n${hits.join('\n')}`);
}

console.log(`Visible copy OK: no AI-attribution phrases in ${files.length} files.`);
