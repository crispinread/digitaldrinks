import type { ImageMetadata } from 'astro';
import { getCollection, type CollectionEntry } from 'astro:content';

export type ChapterEntry = CollectionEntry<'chapters'>;

/**
 * Every chapter that should have a public site: status approved, nothing else.
 * Also checks each file's slug matches its file name, so leeds.yml can't
 * accidentally publish as hull.digitaldrinks.org.
 */
export async function getLiveChapters(): Promise<ChapterEntry[]> {
  const all = await getCollection('chapters');
  for (const entry of all) {
    // Astro uses the slug field as the entry ID, so compare against the file path itself.
    const fileName = entry.filePath?.split('/').pop()?.replace(/\.ya?ml$/, '');
    if (fileName !== entry.data.slug) {
      throw new Error(`${entry.filePath} has slug "${entry.data.slug}". The slug must match the file name.`);
    }
  }
  return all
    .filter((entry) => entry.data.status === 'approved')
    .sort((a, b) => (a.data.founded ?? 9999) - (b.data.founded ?? 9999) || a.data.name.localeCompare(b.data.name));
}

const images = import.meta.glob<{ default: ImageMetadata }>('/src/assets/chapters/*/*.{jpg,jpeg,png,webp,avif,svg,JPG,JPEG,PNG}', {
  eager: true,
});

/** Looks up a file listed in a chapter's YAML. Fails the build with a clear message if it's missing. */
export function chapterImage(slug: string, file: string): ImageMetadata {
  const match = images[`/src/assets/chapters/${slug}/${file}`];
  if (!match) {
    throw new Error(`${slug}.yml lists "${file}", but there's no src/assets/chapters/${slug}/${file}. Check the spelling and the folder.`);
  }
  return match.default;
}
