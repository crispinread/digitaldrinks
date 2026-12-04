// Runs after `astro build` as part of `npm run build`.
// Fails the build if any page is missing the tags LinkedIn previews depend on.
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';

const dist = new URL('../dist/', import.meta.url).pathname;
const problems = [];

async function htmlFiles(dir) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await htmlFiles(path)));
    else if (entry.name.endsWith('.html')) out.push(path);
  }
  return out;
}

const pages = await htmlFiles(dist);
for (const file of pages) {
  const html = await readFile(file, 'utf8');
  const page = file.replace(dist, '/');
  if (!/<title>[^<]+<\/title>/.test(html)) problems.push(`${page}: no <title>`);
  if (!/<meta name="description" content="[^"]+"/.test(html)) problems.push(`${page}: no meta description`);
  if (!/<meta property="og:image" content="https:\/\/[^"]+"/.test(html)) problems.push(`${page}: no og:image`);
}

if (problems.length) {
  console.error(`\nBuild check failed:\n  ${problems.join('\n  ')}\n`);
  process.exit(1);
}
console.log(`Build check passed: ${pages.length} pages have a title, description and Open Graph image.`);
