// Serves <slug>.digitaldrinks.org from /chapters/<slug>/ in the main Pages build,
// so a new chapter needs a YAML file and a build, and no DNS changes.

// Paths every page shares, served as they are rather than from the chapter folder.
const SHARED = ['/_astro/', '/og/', '/shared/', '/favicon.svg'];

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const home = `https://${env.APEX_DOMAIN}`;
    const slug = url.hostname.slice(0, -(env.APEX_DOMAIN.length + 1));

    // www, nested subdomains and anything that can't be a chapter go to the main site.
    if (slug === 'www' || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) {
      return Response.redirect(home + url.pathname + url.search, 301);
    }

    const shared = SHARED.some((prefix) => url.pathname.startsWith(prefix));
    const path = shared ? url.pathname : `/chapters/${slug}${url.pathname}`;
    const headers = new Headers(request.headers);
    headers.delete('host');
    const upstream = await fetch(new URL(path + url.search, env.ORIGIN), {
      method: request.method,
      headers,
      redirect: 'manual',
    });

    // No page means the chapter isn't live (or the path is wrong): send people home.
    if (upstream.status === 404 && !shared) return Response.redirect(`${home}/`, 302);

    // Pages redirects /chapters/leeds to /chapters/leeds/. Keep that on the subdomain.
    const location = upstream.headers.get('location');
    const prefix = `/chapters/${slug}`;
    if (location) {
      const target = new URL(location, env.ORIGIN);
      if (target.pathname.startsWith(`${prefix}/`)) {
        const response = new Response(upstream.body, upstream);
        response.headers.set('location', target.pathname.slice(prefix.length) + target.search);
        return response;
      }
    }
    return upstream;
  },
};
