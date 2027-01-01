/**
 * Optional Luma API upgrade. The API needs Luma Plus and an API key, so it's off
 * unless LUMA_API_KEY_<SLUG> is set at build time (hyphens become underscores,
 * so milton-keynes reads LUMA_API_KEY_MILTON_KEYNES). Without it, or if the
 * request fails, the page falls back to Luma's free calendar embed.
 * Never put API keys in the repo. Set them in Cloudflare Pages build settings.
 */
export interface LumaEvent {
  name: string;
  start: Date;
  url: string;
  location?: string;
  timezone: string;
}

export function lumaKeyName(slug: string): string {
  return `LUMA_API_KEY_${slug.toUpperCase().replace(/-/g, '_')}`;
}

export interface LumaEventLists {
  upcoming: LumaEvent[];
  past: LumaEvent[];
}

/** Upcoming and past events from the Luma API, or null without a key or if Luma can't be reached. */
export async function getLumaEvents(slug: string): Promise<LumaEventLists | null> {
  const key = process.env[lumaKeyName(slug)];
  if (!key) return null;

  const now = new Date().toISOString();
  try {
    const [upcoming, past] = await Promise.all([
      listEvents(key, { after: now, sort_direction: 'asc' }),
      listEvents(key, { before: now, sort_direction: 'desc' }),
    ]);
    return { upcoming, past };
  } catch (error) {
    console.warn(`[luma] ${slug}: couldn't fetch events (${(error as Error).message}). Using the embed instead.`);
    return null;
  }
}

async function listEvents(key: string, params: Record<string, string>): Promise<LumaEvent[]> {
  const url = new URL('https://public-api.luma.com/v1/calendars/events/list');
  for (const [name, value] of Object.entries({ ...params, sort_column: 'start_at', pagination_limit: '12' })) {
    url.searchParams.set(name, value);
  }
  const res = await fetch(url, { headers: { 'x-luma-api-key': key, accept: 'application/json' } });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const body = (await res.json()) as { entries?: Array<Record<string, any>> };

  return (body.entries ?? [])
    .map((entry) => entry.event ?? entry)
    .filter((event) => event.visibility === undefined || event.visibility === 'public')
    .map((event) => ({
      name: String(event.name),
      start: new Date(event.start_at),
      url: String(event.url).startsWith('http') ? event.url : `https://luma.com/${event.url}`,
      location: event.geo_address_json?.address ?? event.geo_address_json?.full_address ?? event.geo_address_json?.city,
      timezone: event.timezone ?? 'Europe/London',
    }));
}

export function formatEventDate(event: LumaEvent): string {
  return new Intl.DateTimeFormat('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: event.timezone,
  }).format(event.start);
}

/** The date alone, with the year, for past events. */
export function formatEventDay(event: LumaEvent): string {
  return new Intl.DateTimeFormat('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: event.timezone,
  }).format(event.start);
}
