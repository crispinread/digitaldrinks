// Runs after `astro build` as part of `npm run build`.
// Fails the build if any page is missing the tags LinkedIn previews depend on,
// or if a chapter that isn't approved has published anything.
import { existsSync } from 'node:fs';
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { parse } from 'yaml';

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
  if (!/<footer[\s\S]*href="[^"]*\/open-source\/"[\s\S]*<\/footer>/.test(html)) problems.push(`${page}: footer doesn't link to /open-source/`);
  // Astro drops the space at a line break before an inline element, so "email\n<a>" renders as "email<a>".
  // Add {' '} at the end of the line before it.
  const body = html.slice(html.indexOf('<body'));
  for (const [glued] of body.matchAll(/\w[\w,.:]{0,12}<(?:a|code)[ >]/g)) {
    problems.push(`${page}: missing space before a link or code in "${glued}". Add {' '} at the end of the previous line.`);
  }
}

// Every approved chapter has a page. Pending and paused chapters have nothing at all.
const chaptersDir = new URL('../src/content/chapters/', import.meta.url).pathname;
const chapterFiles = (await readdir(chaptersDir)).filter((f) => /\.ya?ml$/.test(f));
for (const file of chapterFiles) {
  const { slug, status } = parse(await readFile(join(chaptersDir, file), 'utf8'));
  const published = [`chapters/${slug}`, `og/chapters/${slug}.png`].filter((p) => existsSync(join(dist, p)));
  if (status === 'approved' && !existsSync(join(dist, `chapters/${slug}/index.html`))) {
    problems.push(`${file}: approved, but no page was built`);
  }
  if (status !== 'approved' && published.length) {
    problems.push(`${file}: status is ${status}, but the build published ${published.join(' and ')}`);
  }
  if (status !== 'approved') {
    for (const page of pages) {
      if ((await readFile(page, 'utf8')).includes(`${slug}.digitaldrinks.org`)) {
        problems.push(`${file}: status is ${status}, but ${page.replace(dist, '/')} links to it`);
      }
    }
  }
}

if (problems.length) {
  console.error(`\nBuild check failed:\n  ${problems.join('\n  ')}\n`);
  process.exit(1);
}
console.log(
  `Build check passed: ${pages.length} pages have a title, description and Open Graph image, ` +
    `and only approved chapters were published (${chapterFiles.length} chapter files checked).`,
);
