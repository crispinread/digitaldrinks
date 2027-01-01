/**
 * Settings for the central site. Anything marked TODO is waiting on a decision
 * or a link from the core team. Empty strings are handled: the page shows a
 * sensible fallback rather than a broken link.
 */
export const site = {
  name: 'Digital Drinks',
  domain: 'digitaldrinks.org',
  url: 'https://digitaldrinks.org',
  description:
    'Digital Drinks is a free, volunteer-run, friendly meetup for tech, startup and creative people. It started in Leeds in 2016. Start one in your town.',

  // TODO: central contact address for chapter enquiries, e.g. hello@digitaldrinks.org.
  // Until then, enquiries go to the Leeds organisers, who approve new chapters.
  contactEmail: 'hello@leedsdigitaldrinks.com',

  // TODO: Tally form URL for "start a chapter" enquiries (the share link, e.g. https://tally.so/r/abc123).
  // While empty, the playbook shows an email link instead.
  enquiryFormUrl: '',

  // TODO: public GitHub repository URL once the repo is published.
  repoUrl: '',

  // TODO: the shared photo folder (Google Drive recommended).
  sharedPhotosUrl: '',

  // The muted loop on the landing page. This is the full Leeds video on R2:
  // 28.5 MB and HEVC, which some browsers (Firefox on many systems) can't play.
  // TODO: swap for a short H.264 cut of about 3 MB, hosted on R2. Pages won't
  // serve any file over 25 MiB, so don't put the full video in public/.
  loopVideoUrl: 'https://pub-aa112dbee3b64138b0e280b0f915b527.r2.dev/Leeds%20Digital%20Drinks.mp4',

  // TODO: Canva "Use as template" links, once Ash has set them up.
  canva: {
    slideDeck: '',
    flyer: '',
    socialPosts: '',
  },
} as const;

/** Slugs that can never be a chapter, because they clash with other subdomains. */
export const reservedSlugs = ['www', 'api', 'mail', 'admin', 'app', 'dev', 'staging', 'chapters', 'shared'];

/**
 * Links to the central site. Chapter pages are served from <slug>.digitaldrinks.org,
 * so a relative link like /open-source would resolve on the subdomain and 404.
 * In `npm run dev` we keep links relative so you can click around locally.
 */
export function centralUrl(path = '/'): string {
  return import.meta.env.DEV ? path : new URL(path, site.url).href;
}

/** The public address of a chapter site. */
export function chapterUrl(slug: string): string {
  return import.meta.env.DEV ? `/chapters/${slug}/` : `https://${slug}.${site.domain}/`;
}

/** Absolute URL of a chapter, always the subdomain. Used for canonical and Open Graph tags. */
export function chapterCanonical(slug: string): string {
  return `https://${slug}.${site.domain}/`;
}
