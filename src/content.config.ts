import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { reservedSlugs } from './site.config';

/** A URL, or an empty string meaning "not set yet". Empty becomes undefined. */
const optionalUrl = z
  .union([z.url({ protocol: /^https$/ }), z.literal('')])
  .optional()
  .transform((value) => value || undefined);

/** A file name inside src/assets/chapters/<slug>/, e.g. summer-social.jpg */
const assetFile = z
  .string()
  .regex(/^[\w.-]+\.(jpe?g|png|webp|avif|svg)$/i, 'Use a file name like photo.jpg, with no folders. The file goes in src/assets/chapters/<slug>/.');

const photo = z.union([
  assetFile.transform((file) => ({ file, alt: undefined as string | undefined })),
  z.strictObject({ file: assetFile, alt: z.string().min(1).optional() }),
]);

const chapter = z
  .strictObject({
    slug: z
      .string()
      .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Use lowercase letters, numbers and single hyphens, e.g. milton-keynes.')
      .refine((slug) => !reservedSlugs.includes(slug), 'This slug is reserved for another subdomain.'),
    name: z.string().min(1),
    status: z.enum(['approved', 'pending', 'paused']),
    tagline: z.string().min(1).optional(),
    founded: z.number().int().min(2016).max(2100).optional(),
    /** When it happens, in plain words. Shown in the hero. */
    schedule: z.string().min(1).optional(),
    /** A one-line banner at the top of the page, e.g. an award. */
    announcement: z.strictObject({ text: z.string().min(1), url: optionalUrl }).optional(),
    contact_email: z.email(),
    luma: z.strictObject({
      calendar_url: z.url({ protocol: /^https$/ }),
      /** The calendar's API ID from Luma's embed code, starting cal-. Needed for the embed. */
      calendar_id: z
        .union([z.string().regex(/^cal-[A-Za-z0-9]+$/, 'The Luma calendar ID starts with cal-'), z.literal('')])
        .optional()
        .transform((value) => value || undefined),
    }),
    socials: z
      .strictObject({ linkedin: optionalUrl, instagram: optionalUrl, x: optionalUrl })
      .default({ linkedin: undefined, instagram: undefined, x: undefined }),
    newsletter_embed: optionalUrl,
    /** A short, silent MP4 that loops in a band across the page, like a moving photo. */
    loop_video: z
      .strictObject({
        src: z.url({ protocol: /^https$/ }),
        /** Shown until the video loads, and instead of it for people who prefer reduced motion. */
        poster: assetFile,
      })
      .optional(),
    /**
     * Past events for the Past tab, newest first. Used when there's no Luma API
     * key. With a key, past events come from Luma instead.
     */
    past_events: z
      .array(
        z.strictObject({
          name: z.string().min(1),
          date: z.coerce.date(),
          venue: z.string().optional(),
          url: optionalUrl,
        }),
      )
      .default([]),
    /** The feature video, played on click. */
    video: z
      .strictObject({
        provider: z.enum(['youtube', 'vimeo', 'file']),
        /** YouTube or Vimeo video ID. */
        id: z.string().optional(),
        /** For provider: file, the MP4's URL. */
        src: optionalUrl,
        title: z.string().min(1).default('Video'),
        /** Thumbnail shown before the video plays. */
        poster: assetFile.optional(),
      })
      .optional(),
    get_involved: z
      .strictObject({
        volunteer_url: optionalUrl,
        /** Only set this if the chapter has talks. Without it, there's no Speak card. */
        speaker_url: optionalUrl,
        sponsor_url: optionalUrl,
      })
      .default({ volunteer_url: undefined, speaker_url: undefined, sponsor_url: undefined }),
    organisers: z
      .array(
        z.strictObject({
          name: z.string().min(1),
          role: z.string().optional(),
          bio: z.string().optional(),
          photo: assetFile.optional(),
          linkedin: optionalUrl,
        }),
      )
      .default([]),
    sponsors: z
      .array(z.strictObject({ name: z.string().min(1), url: optionalUrl, logo: assetFile.optional() }))
      .default([]),
    photos: z.array(photo).default([]),
    /** A ready-made 1200 x 630 image for link previews. Without it, one is generated. */
    og_image: assetFile.optional(),
  })
  .transform((data) => ({
    ...data,
    tagline: data.tagline ?? `Your friendly meetup for the tech, startup and creative folks in ${data.name}.`,
    // Only show the video section when there's something to play.
    video:
      data.video && ((data.video.provider === 'file' && data.video.src) || (data.video.provider !== 'file' && data.video.id))
        ? data.video
        : undefined,
  }));

const playbook = z.strictObject({
  title: z.string().min(1),
  description: z.string().min(1),
  order: z.number().int(),
  /** Shows the "get in touch" form under this section. */
  form: z.boolean().default(false),
});

const press = z.strictObject({
  title: z.string().min(1),
  description: z.string().min(1),
});

export const collections = {
  chapters: defineCollection({
    loader: glob({ pattern: '*.{yml,yaml}', base: './src/content/chapters' }),
    schema: chapter,
  }),
  playbook: defineCollection({
    loader: glob({ pattern: '*.md', base: './src/content/playbook' }),
    schema: playbook,
  }),
  press: defineCollection({
    loader: glob({ pattern: '*.md', base: './src/content/press' }),
    schema: press,
  }),
};

export type Chapter = z.infer<typeof chapter>;
