/**
 * Open Graph images, drawn at build time. LinkedIn is where most of our
 * traffic comes from, so every page gets its own 1200 x 630 preview card.
 * Satori turns a layout into SVG, then resvg turns the SVG into a PNG.
 */
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import satori from 'satori';
import { Resvg } from '@resvg/resvg-js';
import { getCollection } from 'astro:content';
import { getLiveChapters } from './chapters';

export interface OgCard {
  /** Output path under /og/, without .png, e.g. "press" or "chapters/leeds". */
  path: string;
  title: string;
  kicker: string;
  /** Draw the wordmark in place of the title, for the home card. */
  logoTitle?: boolean;
  /** A chapter's ready-made image, used as-is instead of drawing a card. */
  chapterImage?: { slug: string; file: string };
}

/** Every page's card. Add a line here when you add a page. */
export async function getOgCards(): Promise<OgCard[]> {
  const cards: OgCard[] = [
    { path: 'home', title: 'Digital Drinks', logoTitle: true, kicker: 'Free, friendly meetups for tech, startup and creative people' },
    { path: 'playbook', title: 'Start a chapter', kicker: 'The Digital Drinks playbook' },
    { path: 'style', title: 'Style guide', kicker: 'Digital Drinks brand, colours and type' },
    { path: 'press', title: 'Press', kicker: 'Digital Drinks press pack' },
    { path: 'open-source', title: 'Open source', kicker: 'How Digital Drinks is licensed and how to help' },
    { path: '404', title: 'Not found', kicker: 'Digital Drinks' },
  ];
  for (const section of await getCollection('playbook')) {
    cards.push({ path: `playbook/${section.id}`, title: section.data.title, kicker: 'The Digital Drinks playbook' });
  }
  for (const chapter of await getLiveChapters()) {
    const c = chapter.data;
    cards.push({
      path: `chapters/${c.slug}`,
      title: c.name,
      kicker: `${c.name} Digital Drinks: ${c.tagline}`,
      chapterImage: c.og_image ? { slug: c.slug, file: c.og_image } : undefined,
    });
  }
  return cards;
}

const root = process.cwd();
const fontFile = (pkg: string, file: string) => readFile(join(root, 'node_modules/@fontsource', pkg, 'files', file));

let fonts: Awaited<ReturnType<typeof loadFonts>> | undefined;
async function loadFonts() {
  const [display, body, bodyBold] = await Promise.all([
    fontFile('bakbak-one', 'bakbak-one-latin-400-normal.woff'),
    fontFile('montserrat', 'montserrat-latin-600-normal.woff'),
    fontFile('montserrat', 'montserrat-latin-800-normal.woff'),
  ]);
  return [
    { name: 'Bakbak One', data: display, weight: 400 as const, style: 'normal' as const },
    { name: 'Montserrat', data: body, weight: 600 as const, style: 'normal' as const },
    { name: 'Montserrat', data: bodyBold, weight: 800 as const, style: 'normal' as const },
  ];
}

// Satori can't draw the wordmark SVG's masks itself, so it gets a PNG of it.
let wordmark: string | undefined;
const WORDMARK_RATIO = 1180 / 1426;

// Satori takes plain objects shaped like JSX elements.
type Node = { type: string; props: Record<string, unknown> & { children?: unknown } };
const el = (type: string, style: Record<string, unknown>, children?: unknown, extra: Record<string, unknown> = {}): Node => ({
  type,
  props: { style, children, ...extra },
});

export async function renderOgCard(card: OgCard): Promise<Buffer> {
  fonts ??= await loadFonts();
  if (!wordmark) {
    const svg = await readFile(join(root, 'public/shared/brand/digital-drinks-wordmark.svg'), 'utf8');
    const png = new Resvg(svg, { fitTo: { mode: 'width', value: 800 } }).render().asPng();
    wordmark = `data:image/png;base64,${png.toString('base64')}`;
  }
  const logo = (width: number) => {
    const height = Math.round(width * WORDMARK_RATIO);
    return el('img', { width, height }, undefined, { src: wordmark, width, height });
  };

  const titleSize = card.title.length > 22 ? 84 : card.title.length > 14 ? 110 : 150;

  const tree = el(
    'div',
    {
      // Satori sizes boxes without box-sizing: border-box, so the margin is
      // set with fixed dimensions here rather than padding on a 100% box.
      width: 1056,
      height: 518,
      margin: '56px 72px',
      display: 'flex',
      flexDirection: 'column',
      background: '#363ede',
      fontFamily: 'Montserrat',
      color: '#ffffff',
    },
    [
      el(
        'div',
        { display: 'flex', flexGrow: 1, alignItems: 'center', paddingBottom: 16 },
        card.logoTitle ? logo(400) : el(
          'div',
          {
            display: 'flex',
            fontFamily: 'Bakbak One',
            fontSize: titleSize,
            lineHeight: 1.05,
            textTransform: 'uppercase',
            color: '#fec107',
            WebkitTextStroke: `${Math.round(titleSize / 14)}px #ffffff`,
            textShadow: `${Math.round(titleSize / 14)}px ${Math.round(titleSize / 14)}px 0 #111111`,
            maxWidth: 1050,
          },
          card.title,
        ),
      ),
      el('div', { display: 'flex', flexShrink: 0, alignItems: 'center', justifyContent: 'space-between', gap: 40 }, [
        el('div', { display: 'flex', fontSize: 34, fontWeight: 600, lineHeight: 1.3, maxWidth: 860 }, card.kicker),
        card.logoTitle ? null : logo(150),
      ]),
    ],
  );

  const page = el('div', { width: 1200, height: 630, display: 'flex', background: '#363ede' }, tree);
  const svg = await satori(page as any, { width: 1200, height: 630, fonts });
  return new Resvg(svg, { fitTo: { mode: 'width', value: 1200 } }).render().asPng();
}
