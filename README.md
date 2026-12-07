# Digital Drinks

This repo builds every Digital Drinks website:

- **[digitaldrinks.org](https://digitaldrinks.org)**, the home of the movement, with the playbook for starting a chapter
- **digitaldrinks.org/style**, the live style guide
- **digitaldrinks.org/press**, the press pack
- **digitaldrinks.org/open-source**, how it's licensed and how to help
- **_city_.digitaldrinks.org**, one site per approved chapter. Leeds is the first.

Digital Drinks is a free, friendly, volunteer-run meetup for tech, startup and creative people. It started in Leeds in 2016.

Chapter organisers never need this repo. Everything they need is in the playbook on the site. This repo is for the core team and anyone who'd like to improve the code or the writing.

## Run it on your computer

You need [Node.js](https://nodejs.org) 22.23 or later. Check with `node -v`.

1. Install the dependencies:

   ```sh
   npm install
   ```

2. Start the development server:

   ```sh
   npm run dev
   ```

3. Open [localhost:4321](http://localhost:4321). The Leeds site is at [localhost:4321/chapters/leeds/](http://localhost:4321/chapters/leeds/).

The page reloads as you save changes.

### Build it as it'll go live

```sh
npm run build
npm run preview
```

`npm run build` makes the finished site in `dist/`, then runs `scripts/check-build.mjs`. The build fails if:

- a chapter file doesn't match the schema, its slug doesn't match its file name, or a photo it lists is missing
- a pending or paused chapter has published a page, a preview image or a link
- any page is missing a title, description or Open Graph image, or its footer doesn't link to `/open-source`

In the built site, links between a chapter and the main site point at the live domains, because chapters are served from their own subdomains. To click between them locally, use `npm run dev`.

## Add a chapter

Chapters go live after the Leeds organisers have talked to the organiser and approved them. See the [playbook](https://digitaldrinks.org/playbook/get-approved/).

1. Copy `src/content/chapters/leeds.yml` to `src/content/chapters/<slug>.yml`, where the slug is the town in lowercase with hyphens, for example `milton-keynes`. The slug becomes the web address: `milton-keynes.digitaldrinks.org`.
2. Fill it in. Only `slug`, `name`, `status`, `contact_email` and `luma.calendar_url` are required. Delete anything you don't have yet. The schema in `src/content.config.ts` explains every field.
3. Set `status: pending` until the chapter's ready to launch. A pending chapter publishes nothing.
4. Put photos, organiser photos and sponsor logos in `src/assets/chapters/<slug>/`, and list them in the YAML by file name. Give every photo an `alt` line describing who's in it and what's happening.
5. Run `npm run build` to check it.
6. When the chapter's ready, change `status` to `approved`, then commit and merge to `main`.

The next build publishes the site. There's no DNS change to make, because one wildcard record covers every city. See [worker/README.md](worker/README.md).

### Photos

The page has eight photo slots in fixed shapes. Photos fill them in the order they're listed, and any slot without a photo shows a labelled placeholder. Photos beyond eight carry on down the page in pairs. Send the largest version you have, and the build resizes them.

### Live events from the Luma API

By default, each chapter page embeds its Luma calendar, which works on Luma's free plan. If a chapter has Luma Plus, set `LUMA_API_KEY_<SLUG>` as an environment variable in the Cloudflare Pages build settings, for example `LUMA_API_KEY_LEEDS` or `LUMA_API_KEY_MILTON_KEYNES`. Events then render as part of the page, and the next one shows in the hero.

Never put API keys in the repo.

## Where things live

```
src/
  content/
    chapters/        one YAML file per city
    playbook/        the playbook, one Markdown file per section
    press/           the press pack copy
  pages/             one file per page; chapters/[slug]/ is the chapter template
  components/        shared pieces, chapter page parts in chapter/
  lib/               chapter, Luma, Open Graph and token helpers
  styles/tokens.css  brand colours and type, the single source for both
  assets/            photos, resized at build time
  site.config.ts     contact address, form and repo links for the central site
public/              files served as they are: favicon and brand downloads
worker/              the Cloudflare Worker for subdomains
scripts/             the post-build check
```

## Writing for the site

UK English. Friendly, plain and peer to peer. No em dashes, no rhetorical questions as headings, and none of the usual corporate filler. The full rules are in [AGENTS.md](AGENTS.md), which also guides AI coding assistants working in this repo.

## Licence

- **Code** is under the MIT licence. See [LICENSE](LICENSE).
- **Written content** (the playbook, code of conduct, prompts and site copy) is under CC BY-SA 4.0. See [LICENSE-CONTENT](LICENSE-CONTENT).
- **The Digital Drinks name, logos and chapter subdomains are not covered by either licence.** They're only for approved chapters. You're welcome to use the code and playbook for your own meetup under a different name.
- **Photos are not openly licensed**, because they show real people. Approved chapters can use the shared photos to promote Digital Drinks only.
- **Fonts**: New Amsterdam (the logo), Bakbak One and Montserrat are all under the SIL Open Font License.

## Suggest a change

Open an issue, or email [hello@leedsdigitaldrinks.com](mailto:hello@leedsdigitaldrinks.com).
