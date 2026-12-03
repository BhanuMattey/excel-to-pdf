# ExcelFromPDF blog and Sanity

Project **Excelfrompdf**, ID **fieudhlv**, dataset **production**.

The existing React/Vite website stays at the repository root. The Sanity Studio
is a separate app in `studio/`, with its own dependencies and build. There is no
embedded Studio route and no Next.js app to maintain.

## Online access and Vercel environment

- Public blog: https://excelfrompdf.com/blog after the website deployment finishes.
- CMS: https://excelfrompdf.sanity.studio/ — sign in using your Sanity account.
- No new Vercel environment variables are required for this public dataset.
  Project ID, dataset and API version are configured in `src/sanity/config.ts`.
- Only if the dataset is later made private, add a Viewer token as the server-only
  `SANITY_READ_TOKEN` variable in Vercel and redeploy. Do not use a `VITE_` prefix.
- Publish articles in the hosted Studio; they appear on the blog after the delivery
  caches refresh, without another Git push or website deployment.

The `/api/blog` and `/api/contact` URLs share the `api/public.ts` function through
Vercel rewrites, keeping the site within the Hobby plan's 12-function limit for
this [runtime setup](https://vercel.com/docs/functions/runtimes).

## Run locally

Install website dependencies with `npm install`. In a terminal inside `studio/`,
run `npm install` for Studio dependencies. Use the project's Node 24 runtime.
In two terminals at the repository root:

```sh
npm run dev
```

```sh
npm run studio:dev
```

The website defaults to http://localhost:3000; Studio defaults to
http://localhost:3333. Sign in to the Studio with a Sanity account that can access
project `fieudhlv`.

The project's public dataset is configured in `src/sanity/config.ts`; reading
published content needs no token. If the dataset is later made private, put a
Viewer token in the server-only `SANITY_READ_TOKEN` environment variable locally
and in the hosting provider. Never prefix tokens with `VITE_`.

## Content schema

These models are defined in `studio/schemaTypes/` and registered in the Studio
config. Sanity creates `_id`, `_type`, `_createdAt` and `_updatedAt` automatically.
Use the Publish action for publication; there is no custom publish-status field.

### Post (`post`)

| Field | Sanity type | Required | Purpose |
| --- | --- | --- | --- |
| `title` | string | Yes | Article headline |
| `slug` | slug | Yes | Unique URL identifier, generated from title; lowercase letters, numbers and hyphens; maximum 160 characters |
| `excerpt` | text | Yes | Card summary and introduction; maximum 400 characters |
| `coverImage` | image with hotspot | No | Cover photo, with required `alt` text when supplied |
| `body` | blockContent array | Yes | Portable Text with headings, lists, quotes, links, images, code and tables |
| `author` | reference → author | No | Reusable author |
| `categories` | array of references → category | No | Topic filters; unique references, maximum 20 |
| `publishedAt` | datetime | Yes | Display date and sort order; initialized to current date |
| `readingTime` | number | No | Positive whole minutes; calculated on article pages if omitted |
| `seoTitle` | string | No | Optional browser/social title override |
| `seoDescription` | text | No | Optional metadata description override |

### Author (`author`)

| Field | Sanity type | Required | Purpose |
| --- | --- | --- | --- |
| `name` | string | Yes | Display name |
| `bio` | text | No | Author introduction below the article |
| `picture` | image with hotspot | No | Author portrait |

### Category (`category`)

| Field | Sanity type | Required | Purpose |
| --- | --- | --- | --- |
| `name` | string | Yes | Topic label |
| `slug` | slug | Yes | Unique topic URL identifier, generated from name |

Body content also registers reusable object types: `blockContent`, `codeBlock`,
`table`, and `tableRow`. Inline images support `alt`, `caption`, crop and hotspot.
Tables contain rows with text cells; enable `hasHeader` to use the first row as
column headings.

## Add the first article

1. Open the Studio, add an Author and Category, and publish them.
2. Create a Post, enter its title, generate the slug, add an excerpt and body.
3. Add a cover photo and alternative text if needed, then connect the author and
   categories. Keep published slugs stable to preserve links.
4. Click Publish. Open `/blog`, click the article, and check its direct URL.

The frontend only reads the **published** perspective. Drafts and content releases
stay out of the public blog. The website uses `/api/blog` on its own server, so
Sanity read tokens never reach visitors. Successful API responses have a 60-second
CDN cache; Sanity's delivery CDN may add a short refresh delay. Reload to fetch
changes. Publishing does not require a new website deployment or a webhook.

Search matches word prefixes in titles and excerpts. Each page contains nine posts;
pagination is capped at 100 pages to keep offset queries bounded. Category dropdowns
show up to 100 topics. Missing articles, empty results, upstream failures and retry
have dedicated states.

## Schema and query changes

After editing schemas or GROQ queries:

```sh
npm run studio:typegen
npm run typecheck
npm --prefix studio run typecheck
npm run test:blog
npm run build
npm run studio:build
```

TypeGen extracts the Studio schema and reads `src/sanity/queries.ts`, then writes
`src/sanity.types.ts`. Commit the generated types with code changes. After logging
in through `npx sanity@latest login`, deploy schema changes with:

```sh
npm run studio:schema:deploy
```

The local Studio schema files are the source of truth. Schema deployment lets
Sanity tools and integrations discover these content types; it does not create
or publish articles.

The Studio is hosted independently at https://excelfrompdf.sanity.studio/.
Its application ID is pinned in `studio/sanity.cli.ts`. Use `npm run studio:deploy`
after changing Studio code or schema. Publishing blog content needs no Studio
redeploy. The public website reads Sanity on its server, so it does not need browser
CORS origins or credentialed browser access to the Content Lake.

## SEO and runtime limits

Article pages set canonical URLs, Open Graph tags, and BlogPosting structured data.
The site remains a client-rendered Vite app: social crawlers that do not execute
JavaScript receive the homepage HTML fallback rather than article-specific previews.
Server rendering would be a separate enhancement. The static sitemap includes
`/blog`; it does not yet generate individual dynamic article URLs.

The earlier blanket HTTP `noindex` policy is retained for other routes. Blog
routes use their own robots metadata, with missing articles marked `noindex`.

Official references: [Sanity client](https://www.sanity.io/docs/apis-and-sdks/js-client-getting-started),
[perspectives](https://www.sanity.io/docs/content-lake/presenting-and-previewing-content),
and [TypeGen](https://www.sanity.io/docs/apis-and-sdks/sanity-typegen).
