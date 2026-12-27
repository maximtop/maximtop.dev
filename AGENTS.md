## Development

When starting the dev server, use background mode:

```
astro dev --background
```

Manage the background server with `astro dev stop`, `astro dev status`, and `astro dev logs`.

Run unit tests with `npm test`, and run `npm run build` to execute `prebuild` tests, `astro build`, and `postbuild` output checks. `astro dev` does not execute `src/worker.mjs`; to verify Worker-injected store version badges locally, run `npx wrangler dev` against `dist/`.

Before you change a page or a component, you MUST read [DESIGN.md](DESIGN.md): it describes the palette, the type sizes, `page-frame`, `split` and the shared components. When a change makes it wrong, you MUST update it in the same pull request.

## Deployment

Production is https://maximtop.dev: the Cloudflare Worker `maximtop-dev` serves `dist/` (see `wrangler.jsonc`). Cloudflare Workers Builds builds and deploys every commit on `master`. There is no GitHub Action and no manual deploy step.

- To publish a change, you MUST commit it on a branch, open a pull request, and merge it into `master`. A change that exists only in the working tree is not deployed, even when it looks right on the dev server.
- You MUST NOT run `wrangler deploy` from a local checkout: it publishes files that are not in git, and the next merge replaces them.
- After the merge, you MUST check that the `Workers Builds: maximtop-dev` check on the merge commit passed and that the changed pages return 200 on https://maximtop.dev. The deploy takes about a minute.
- Before you finish, you MUST run `git status` and tell the user about every change left uncommitted in the working tree.

## Documentation

Full documentation: https://docs.astro.build

Consult these guides before working on related tasks:

- [Adding pages, dynamic routes, or middleware](https://docs.astro.build/en/guides/routing/)
- [Working with Astro components](https://docs.astro.build/en/basics/astro-components/)
- [Using React, Vue, Svelte, or other framework components](https://docs.astro.build/en/guides/framework-components/)
- [Adding or managing content](https://docs.astro.build/en/guides/content-collections/)
- [Adding styles or using Tailwind](https://docs.astro.build/en/guides/styling/)
- [Supporting multiple languages](https://docs.astro.build/en/guides/internationalization/)
