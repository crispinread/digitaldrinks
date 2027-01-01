# Digital Drinks

Instructions for any AI coding assistant working in this repo (Claude Code, Codex, Cursor and others). `CLAUDE.md` imports this file, so keep everything here.

This repo builds every Digital Drinks website from one codebase:

- `digitaldrinks.org` is the home of the movement, with the playbook for starting a chapter in your town or city
- `digitaldrinks.org/style` is the live style guide
- `digitaldrinks.org/press` is the press pack
- `digitaldrinks.org/open-source` explains the licence and how to contribute
- `<city>.digitaldrinks.org` is a chapter site, one per approved city, generated from a config file. Leeds is the first and the reference example.

Digital Drinks is a free, volunteer-run, friendly meetup for tech, startup and creative people. It started in Leeds in 2016. This is an open source project.

## Who uses this repo

The core team maintains it. Chapter organisers never touch it. They're community people who use Luma and Canva, not GitHub. Everything an organiser needs must be reachable from the playbook pages without a GitHub account, a terminal or a paid AI subscription.

A new chapter goes live like this:

1. An organiser gets in touch through the form on the playbook.
2. The Leeds organisers talk to them and approve the chapter.
3. Someone on the core team adds `src/content/chapters/<slug>.yml` with `status: approved` and merges it.
4. The next build publishes `<slug>.digitaldrinks.org`. No DNS change is needed per city.

Pending or paused chapters must not render a public site.

## Stack

- **Astro**, static output. Every page is plain HTML with its own Open Graph tags, because most traffic comes from LinkedIn shares and the previews must work.
- **Cloudflare Pages** for hosting, built from `main`.
- **A Cloudflare Worker** on the wildcard route `*.digitaldrinks.org` rewrites `hull.digitaldrinks.org/...` to `/chapters/hull/...` in the same build. The DNS has one proxied wildcard record, so new cities need no DNS work. Keep the Worker under 50 lines and in `worker/`.
- No client-side framework unless a component needs interactivity. Prefer zero JavaScript.
- No CMS. Content is Markdown and YAML in the repo.

## Repo structure

```
src/
  content/
    chapters/        one YAML file per city (leeds.yml is the reference)
    playbook/        Markdown, one file per playbook section
    press/           press pack copy
  pages/
    index.astro      digitaldrinks.org landing page
    playbook/        playbook pages
    style.astro      live style guide
    press.astro
    open-source.astro
    chapters/[slug]/ chapter site templates
  components/
  styles/
    tokens.css       brand tokens, the single source for colour and type
  assets/
    chapters/<slug>/ photos, organiser photos and sponsor logos per chapter
    shared/          central photos
public/
  shared/brand/      logo files offered as downloads
worker/              subdomain routing Worker
LICENSE              MIT, for code
LICENSE-CONTENT      CC BY-SA 4.0, for written content
```

## Chapter config

Each chapter is one YAML file. Validate it with an Astro content collection schema (Zod) so a bad file fails the build rather than publishing a broken site.

The schema lives in `src/content.config.ts` and `src/content/chapters/leeds.yml` is the full worked example. In short:

```yaml
slug: leeds                 # must match the file name; lowercase, numbers, hyphens
name: Leeds
status: approved            # approved | pending | paused
tagline: Your friendly meetup for the tech, startup and creative folks in Leeds.
founded: 2016
schedule: Last Thursday of every month, 7pm to 9pm   # optional, shown in the hero
announcement: { text: "", url: "" }                  # optional banner, e.g. an award
contact_email: hello@leedsdigitaldrinks.com
luma:
  calendar_url: https://lu.ma/CALENDAR_ID
  calendar_id: cal-XXXX     # optional, from Luma's embed code; without it the page links to Luma
socials:
  linkedin: https://www.linkedin.com/company/leedsdigitaldrinks
  instagram: https://www.instagram.com/leedsdigitaldrinks
  x: https://x.com/leedsdigidrinks
newsletter_embed: ""        # optional, e.g. Beehiiv embed URL
loop_video:                 # optional silent loop across the page
  src: ""
  poster: ""
past_events: []             # optional; name, date, venue, url. Used without a Luma API key
video:
  provider: youtube         # youtube | vimeo | file
  id: ""                    # YouTube or Vimeo ID
  src: ""                   # for provider: file, the MP4 URL
  title: Christmas social 2026
  poster: ""                # optional thumbnail file
get_involved:               # optional; buttons fall back to emailing contact_email
  volunteer_url: ""
  speaker_url: ""           # only for chapters with talks; without it there's no Speak card
  sponsor_url: ""
organisers:
  - name: Ash Wesley        # also role, bio, photo, linkedin, all optional
sponsors: []                # name, url, logo file
photos: []                  # file names in src/assets/chapters/<slug>/, with alt text
og_image: ""                # optional 1200 x 630 file; otherwise one is generated
```

Files named in `photos`, `poster`, `photo`, `logo` and `og_image` live in `src/assets/chapters/<slug>/`. A missing file fails the build.

Only `slug`, `name`, `status`, `contact_email` and `luma.calendar_url` are required. Everything else falls back to sensible defaults or is hidden.

## Chapter site

A chapter site is one long, photo-led page. Sections, in order:

1. Hero with the chapter name, tagline and next event.
2. Events from Luma, in Upcoming and Past tabs.
3. A silent looping video band, if `loop_video` is set, then a big video embed, if `video` is set.
4. Photos, lots of them, laid out as part of the page rather than in a gallery or lightbox.
5. Who runs it.
6. Sponsors, if any.
7. Get involved: volunteer, sponsor, newsletter, and speak only if the chapter has talks.
8. Footer: "Part of Digital Drinks", link to `digitaldrinks.org`, code of conduct, licence.

Until real photos arrive, render clearly marked placeholder slots at the right aspect ratios so photos can be dropped into `src/assets/chapters/<slug>/` and listed in the YAML with no layout changes. Use Astro's `<Image>` for resizing and lazy loading. Photos live under `src/` rather than `public/` because Astro only resizes images it can import.

Video uses a lite embed (thumbnail first, iframe on click) so the page stays fast.

### Luma events

Default to Luma's calendar embed, which works on the free plan. The Luma API needs Luma Plus and an API key, so treat it as an optional upgrade: if `LUMA_API_KEY_<SLUG>` is set at build time, fetch upcoming and past events and render them as native HTML; otherwise use the embed for upcoming events and `past_events` from the YAML for past ones. Luma's embed has no past view. Never put API keys in the repo.

## Central site

**Landing page.** What Digital Drinks is, the list of live chapters (generated from the approved YAML files), and a clear route to "start one in your town".

**Playbook.** Written for a community organiser, step by step, plain English. Sections:

- Is this for you, and what we ask of chapters
- Get in touch and get approved
- Set up your Luma calendar and invite your local people
- Set up LinkedIn, Instagram and X accounts, with naming conventions and bio copy
- Your Canva kit: template links for the slide deck, A4 portrait flyer and social posts (shared as "Use as template" links so the master stays untouched)
- Photos: the central shared folder, and how to swap in your own
- Finding a venue and sponsors
- Running the night
- Code of conduct
- Photography and consent
- Prompts to use with ChatGPT, Claude or any assistant for writing event copy, outreach messages and social posts. These must work on free plans and need no GitHub access.

**Style guide** (`/style`). Rendered live from `src/styles/tokens.css` so it can't drift from the real site. Show colours with copyable hex values, type specimens, logo usage and downloads, and example components.

**Press** (`/press`). Adapted from the Leeds press pack: what Digital Drinks is, the story since 2016, chapter list, people, brand kit downloads, contact.

**Open source** (`/open-source`). See the licensing section that follows.

Story Time is a separate brand. Never include it, link to it or reuse its assets anywhere in this repo.

## Brand tokens

- Primary blue: `#363EDE`
- Secondary yellow: `#FEC107`
- Display: heavy all-caps face with a thick white outline and hard black offset shadow. Use Bakbak One until Ash confirms the real face from the Canva source files.
- Body: Montserrat.

Self-host fonts. Don't load from Google Fonts at runtime.

Photography is real event photography, phone shots and candids. No stock photos and no AI-generated people.

## Licensing

This is an open source project and the site says so.

- **Code**: MIT, in `LICENSE`.
- **Written content** (playbook, code of conduct, prompts, style guide copy): CC BY-SA 4.0, in `LICENSE-CONTENT`. Anyone can reuse and adapt it with credit, and must share adaptations under the same terms.
- **Not covered by either licence**: the Digital Drinks name, logos and chapter subdomains. These are only for approved chapters. Say this plainly on `/open-source` and in the README.
- **Photos**: not openly licensed, because they show real people. Approved chapters can use the shared photos for Digital Drinks promotion only.

The `/open-source` page explains all of this in plain English, links to the repo and both licence files, and says how to suggest changes (open an issue or get in touch). Every page footer links to `/open-source`.

## Writing rules

All copy in this repo, including commit messages and code comments that end up public:

- UK English.
- Friendly, peer-to-peer, plain. Written by a person, for a person.
- No em dashes. Use a comma, a spaced hyphen or two sentences.
- No rhetorical questions as headings.
- Avoid: genuinely, delve, unlock, landscape, robust, seamless, leverage, transformative, best practices, "in order to", "at the end of the day".

## Things to check before merging

- `npm run build` passes, including schema validation for every chapter file.
- Each page has a title, description and Open Graph image.
- Lighthouse accessibility score of 95 or more on the landing page and the Leeds chapter page.
- A pending chapter file produces no public pages.

## Open questions

- What happens to `leedsdigitaldrinks.com`: redirect to `leeds.digitaldrinks.org`, or keep it as the Leeds front door?
- Central contact address for chapter enquiries, e.g. `hello@digitaldrinks.org`.
- Where the shared photo folder lives (Google Drive recommended over Google Photos).
- Canva template links, once Ash has set them up.
