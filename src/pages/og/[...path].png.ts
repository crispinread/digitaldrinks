import type { APIRoute, GetStaticPaths } from 'astro';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';
import { getOgCards, renderOgCard, type OgCard } from '../../lib/og';
import { chapterImage } from '../../lib/chapters';

export const getStaticPaths = (async () => {
  const cards = await getOgCards();
  return cards.map((card) => ({ params: { path: card.path }, props: { card } }));
}) satisfies GetStaticPaths;

export const GET: APIRoute = async ({ props }) => {
  const { card } = props as { card: OgCard };
  let png: Buffer;
  if (card.chapterImage) {
    // A ready-made image from the chapter's folder, fitted to 1200 x 630.
    const { slug, file } = card.chapterImage;
    chapterImage(slug, file); // fails the build with a clear message if the file is missing
    const source = await readFile(join(process.cwd(), 'src/assets/chapters', slug, file));
    png = await sharp(source).resize(1200, 630, { fit: 'cover' }).png().toBuffer();
  } else {
    png = await renderOgCard(card);
  }
  return new Response(new Uint8Array(png), { headers: { 'Content-Type': 'image/png' } });
};
