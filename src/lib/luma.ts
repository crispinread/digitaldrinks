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

export async function getLumaEvents(slug: string): Promise<LumaEvent[] | null> {
  const key = process.env[lumaKeyName(slug)];
  if (!key) return null;

  try {
    const url = new URL('https://public-api.luma.com/v1/calendars/events/list');
    url.searchParams.set('after', new Date().toISOString());
    url.searchParams.set('sort_column', 'start_at');
    url.searchParams.set('sort_direction', 'asc');
    url.searchParams.set('pagination_limit', '12');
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
  } catch (error) {
    console.warn(`[luma] ${slug}: couldn't fetch events (${(error as Error).message}). Using the embed instead.`);
    return null;
  }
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
