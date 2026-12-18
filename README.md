# Astro Starter Kit: Minimal

```sh
npm create astro@latest -- --template minimal
```

> 🧑‍🚀 **Seasoned astronaut?** Delete this file. Have fun!

## 🚀 Project Structure

Inside of your Astro project, you'll see the following folders and files:

```text
/
├── public/
├── src/
│   └── pages/
│       └── index.astro
└── package.json
```

Astro looks for `.astro` or `.md` files in the `src/pages/` directory. Each page is exposed as a route based on its file name.

There's nothing special about `src/components/`, but that's where we like to put any Astro/React/Vue/Svelte/Preact components.

Any static assets, like images, can be placed in the `public/` directory.

## 🧞 Commands

All commands are run from the root of the project, from a terminal:

| Command                   | Action                                           |
| :------------------------ | :----------------------------------------------- |
| `npm install`             | Installs dependencies                            |
| `npm run dev`             | Starts local dev server at `localhost:4321`      |
| `npm run build`           | Build your production site to `./dist/`          |
| `npm run preview`         | Preview your build locally, before deploying     |
| `npm run astro ...`       | Run CLI commands like `astro add`, `astro check` |
| `npm run astro -- --help` | Get help using the Astro CLI                     |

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

## 👀 Want to learn more?

Feel free to check [our documentation](https://docs.astro.build) or jump into our [Discord server](https://astro.build/chat).
