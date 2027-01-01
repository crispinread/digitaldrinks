# Subdomain routing Worker

This Worker serves every chapter site from the one Pages build. A request for `hull.digitaldrinks.org/` is answered with the page at `digitaldrinks.org/chapters/hull/`, while the address bar still says `hull.digitaldrinks.org`.

With one wildcard DNS record and this Worker in place, a new chapter only needs its YAML file merged. There's no DNS change and no Worker change per city.

## What it does

- `<slug>.digitaldrinks.org/anything` is served from `/chapters/<slug>/anything` in the Pages build.
- Shared files (`/_astro/`, `/og/`, `/shared/` and `/favicon.svg`) are served as they are, because every page uses the same copies.
- If there's no page, the visitor is redirected to `digitaldrinks.org`. This covers pending and paused chapters, which have no pages, and mistyped city names.
- `www.digitaldrinks.org` redirects to `digitaldrinks.org`.

The apex, `digitaldrinks.org`, doesn't go through the Worker. Cloudflare Pages serves it directly.

## Before you start

You need:

- The `digitaldrinks.org` zone on Cloudflare.
- The site deployed to a Cloudflare Pages project, built from `main` with `npm run build` and output folder `dist`.
- `digitaldrinks.org` added as a custom domain on that Pages project.
- Node.js 22 or later on your computer.

## 1. Check the settings

In `worker/wrangler.toml`, check `ORIGIN` is your Pages project's `pages.dev` address. The Worker fetches pages from there. You can find it on the Pages project's overview in the Cloudflare dashboard.

## 2. Add the wildcard DNS record

In the Cloudflare dashboard, go to **digitaldrinks.org > DNS > Records** and add:

| Type | Name | Content | Proxy status |
| --- | --- | --- | --- |
| AAAA | `*` | `100::` | Proxied |

`100::` is a placeholder address that goes nowhere. It works because the record is proxied, so Cloudflare answers every request with the Worker before it would ever reach that address. You only add this record once, and it covers every city.

A specific record, like one for `mail`, always wins over the wildcard, so existing subdomains keep working.

## 3. Deploy the Worker

From the `worker` folder, sign in to Cloudflare and deploy:

```sh
cd worker
npx wrangler login
npx wrangler deploy
```

`wrangler login` opens a browser window to sign in. `wrangler deploy` uploads the Worker and creates the `*.digitaldrinks.org/*` route from `wrangler.toml`.

## 4. Check it works

1. Open `https://leeds.digitaldrinks.org`. You should see the Leeds page, with photos and styles loading.
2. Open `https://test-pending.digitaldrinks.org`. You should land on `digitaldrinks.org`, because that chapter is pending.
3. Open `https://www.digitaldrinks.org`. You should land on `digitaldrinks.org`.

## Changing it

Keep the Worker under 50 lines. If you add a new shared folder to `public/`, add it to `SHARED` at the top of `src/index.js`, or chapter pages won't be able to load it.
