# maximtop.dev

The source of [maximtop.dev](https://maximtop.dev), the personal site of Maxim
Topciu: pages about browser extensions, Mac apps and conference talks. It is a
static [Astro](https://astro.build) site, served by a Cloudflare Worker that
adds the current store versions to the extension pages.

## Get started

You need Node.js 22.12 or later.

```sh
npm install
npm run dev
```

The site opens at `http://localhost:4321`.

| Command           | Action                                                     |
| :---------------- | :--------------------------------------------------------- |
| `npm run dev`     | Starts the local dev server                                |
| `npm run lint`    | Runs ESLint                                                |
| `npm test`        | Runs the unit tests                                        |
| `npm run build`   | Lints, tests, builds `./dist/` and checks the built HTML   |
| `npm run preview` | Serves the built site locally                              |

## Project structure

```text
├── public/          files served as they are: icons, sharing pictures, videos
├── scripts/         generators of the sharing pictures and the Extradar types
├── src/
│   ├── assets/      pictures that Astro resizes
│   ├── components/  shared parts of pages
│   ├── data/        texts and links of the site, the products and the talks, store listings
│   ├── layouts/     the HTML document around every page
│   ├── lib/         code shared by the Worker and the pages
│   ├── pages/       one file per page, the path is the address
│   ├── styles/      colour tokens and layout utilities
│   └── worker.mjs   the Cloudflare Worker
└── tests/           unit tests and checks of the built HTML
```

## Extension store versions

The Worker fetches current versions from Extradar once per extension overview
request, in parallel with the static HTML. Only the store links in
`src/data/store-links.mjs` are eligible for public badges, even when the
corresponding product is unpublished in Extradar. The Worker skips stale and
unknown versions. A missing key, a failed lookup or a 1.5 second timeout leaves
the original links and labels in place. The Worker never retries anonymously.

Use `npm test` for offline checks with fake credentials and `npm run build` to
check the generated HTML. Astro alone serves the static pages without badges.

### Switch to authenticated lookups

1. Confirm that Extradar migration `0007_owner_api_keys.sql` and the API with
   owner authentication are live. Keep anonymous access enabled and allow five
   minutes for old cached responses to expire.
2. With approval, issue the owner's key and set `EXTRADAR_API_KEY` as a runtime
   secret on the `maximtop-dev` Worker before merging. Keep the value out of
   source files, build variables, command arguments and logs.
3. From a trusted server, check `GET https://extradar.maximtop.dev/api/v1/versions`
   with the key in the Bearer authorization header. Use one request per catalog
   page with all its store IDs together. Require HTTP 200, JSON,
   `X-Extradar-Auth: owner` and `Cache-Control: private, no-store` for all seven
   pages. A single missing owner binding causes a 403 for the entire page.
4. Merging into `master` deploys the site automatically. Check
   `Workers Builds: maximtop-dev`, then request each overview without a cached
   page. In the site Worker logs, confirm `status` is `200` and `auth` is
   `owner` for each catalog key. Compare the badges and accessible labels with
   the fresh versions across the 19 links. Pages with badges must return
   `Cache-Control: private, no-store`.
5. If verification fails, keep anonymous access enabled and roll back to the
   previous site Worker with approval. Removing the secret alone hides badges.
   Retire anonymous access in a separate approved Extradar release only after
   both authorization and rendering checks pass. Recheck the pages afterward.

## Documentation

- [DESIGN.md](DESIGN.md): the palette, type sizes, page width and shared
  components. Read it before you change a page.
- [AGENTS.md](AGENTS.md): the rules for development and deployment.
