import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { test } from 'node:test';
import sharp from 'sharp';
import { extensionStoreCatalog } from '../src/data/store-links.mjs';
import {
  EXTRADAR_BADGE_ATTR,
  EXTRADAR_LABEL_ATTR,
  EXTRADAR_STORE_ATTR,
} from '../src/lib/extradar.mjs';

const DIST_DIR = new URL('../dist/', import.meta.url);

const MISN_DESCRIPTION =
  'Select text in any Mac app, press a shortcut, and a more natural version replaces it. Switch styles in place. Free, open source, uses your AI API key.';
const MISN_GITHUB_URL = 'https://github.com/make-it-sound-natural/misn-desktop';

const HTML_ENTITIES = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&#39;': "'", '&quot;': '"' };

async function readDistHtml(pagePath) {
  const relative = pagePath === '/' ? 'index.html' : `${pagePath.slice(1)}index.html`;
  return readFile(new URL(relative, DIST_DIR), 'utf8');
}

async function readAllDistHtml() {
  const files = (await readdir(DIST_DIR, { recursive: true })).filter((file) => file.endsWith('.html'));
  return Promise.all(
    files.map(async (file) => ({ file, html: await readFile(new URL(file, DIST_DIR), 'utf8') })),
  );
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** A tag becomes a space, because Astro prints neighboring elements without one between them. */
function pageText(html) {
  return html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&(?:amp|lt|gt|#39|quot);/g, (entity) => HTML_ENTITIES[entity])
    .replace(/\s+/g, ' ')
    .trim();
}

function pageLinks(html) {
  return [...html.matchAll(/<a\s[^>]*href="([^"]*)"[^>]*>.*?<\/a>/gs)].map(([link, href]) => ({
    link,
    href,
    text: pageText(link),
  }));
}

test('all 7 overview pages render store button and hidden badge hooks matching catalog stores', async () => {
  for (const [key, entry] of Object.entries(extensionStoreCatalog)) {
    const html = await readDistHtml(entry.pagePath);
    const expectedStores = Object.entries(entry.stores);

    for (const [store, link] of expectedStores) {
      assert.match(
        html,
        new RegExp(`href="${escapeRegExp(link.url)}"[^>]*${EXTRADAR_STORE_ATTR}="${store}"`),
        `${key} is missing ${EXTRADAR_STORE_ATTR}="${store}" for ${link.url}`,
      );
      assert.match(
        html,
        new RegExp(`${EXTRADAR_STORE_ATTR}="${store}"[^>]*${EXTRADAR_LABEL_ATTR}="[^"]+"`),
        `${key} is missing ${EXTRADAR_LABEL_ATTR} on ${store}`,
      );
      assert.match(
        html,
        new RegExp(`<span[^>]*${EXTRADAR_BADGE_ATTR}="${store}"[^>]*hidden[^>]*></span>`),
        `${key} is missing hidden ${EXTRADAR_BADGE_ATTR}="${store}"`,
      );
    }

    for (const store of ['chrome', 'edge', 'firefox']) {
      if (!Object.hasOwn(entry.stores, store)) {
        assert.equal(
          html.includes(`${EXTRADAR_STORE_ATTR}="${store}"`),
          false,
          `${key} unexpectedly includes ${store} button hook`,
        );
      }
    }
  }
});

test('no-more-ago overview and support pages include live Edge listing and omit review placeholder', async () => {
  const edgeUrl = extensionStoreCatalog.noMoreAgo.stores.edge.url;
  const overviewHtml = await readDistHtml('/extensions/no-more-ago/');
  assert.ok(
    overviewHtml.includes(edgeUrl),
    'no-more-ago overview should link to the Microsoft Edge listing',
  );
  assert.equal(
    overviewHtml.includes('Edge listing in review'),
    false,
    'no-more-ago overview should no longer say Edge listing in review',
  );
  assert.equal(
    overviewHtml.includes('Microsoft Edge listing is still in review'),
    false,
    'no-more-ago bottom CTA should no longer say Edge listing in review',
  );

  const supportHtml = await readDistHtml('/extensions/no-more-ago/support/');
  assert.ok(
    supportHtml.includes(edgeUrl),
    'no-more-ago support page should link to the Microsoft Edge listing',
  );
});

test('homepage and extension subpages do not include extradar button hooks', async () => {
  for (const pagePath of ['/', '/extensions/hide-upgrade-button/privacy/']) {
    const html = await readDistHtml(pagePath);
    assert.equal(
      html.includes(EXTRADAR_STORE_ATTR),
      false,
      `${pagePath} should not contain ${EXTRADAR_STORE_ATTR}`,
    );
    assert.equal(
      html.includes(EXTRADAR_BADGE_ATTR),
      false,
      `${pagePath} should not contain ${EXTRADAR_BADGE_ATTR}`,
    );
  }
});

test('links to homepage sections lead to ids that exist there', async () => {
  const homeHtml = await readDistHtml('/');
  for (const pagePath of ['/', '/talks/', '/apps/make-it-sound-natural/', '/apps/minisnap/']) {
    const html = await readDistHtml(pagePath);
    const ids = [...html.matchAll(/href="\/#([^"]+)"/g)].map(([, id]) => id);
    assert.ok(ids.length > 0, `${pagePath} should link to homepage sections`);
    for (const id of ids) {
      assert.ok(homeHtml.includes(`id="${id}"`), `${pagePath} links to /#${id}, which the homepage lacks`);
    }
  }
});

test('every page starts with a skip link that leads to its main content', async () => {
  for (const { file, html } of await readAllDistHtml()) {
    const id = html.match(/<body[^>]*>\s*<a href="#([^"]+)"/)?.[1];
    assert.ok(id, `${file} should start with a skip link`);
    assert.match(html, new RegExp(`<main[^>]* id="${id}"`), `${file} has no <main id="${id}">`);
  }
});

test('blocks that scroll sideways take the keyboard focus and have a name', async () => {
  for (const { file, html } of await readAllDistHtml()) {
    for (const [tag] of html.matchAll(/<[^>]*\boverflow-x-auto\b[^>]*>/g)) {
      assert.match(tag, / tabindex="0"/, `${file}: ${tag} cannot take the focus`);
      // On an element without such a role the name does not count.
      assert.match(tag, / role="(group|region)"/, `${file}: ${tag} has no role`);
      const labelId = tag.match(/aria-labelledby="([^"]+)"/)?.[1];
      assert.ok(
        labelId ? html.includes(`id="${labelId}"`) : /aria-label="[^"]+"/.test(tag),
        `${file}: ${tag} has no name`,
      );
    }
  }
});

test('make-it-sound-natural page has its own title, description, canonical, robots and sharing tags', async () => {
  const html = await readDistHtml('/apps/make-it-sound-natural/');
  const title = 'Make It Sound Natural — Rewrite Text in Any Mac App';
  const pageUrl = 'https://maximtop.dev/apps/make-it-sound-natural/';
  const imageUrl = 'https://maximtop.dev/apps/make-it-sound-natural/og.png';
  const imageAlt =
    'Make It Sound Natural for Mac: the app window with one message rewritten in four styles';

  for (const tag of [
    `<title>${title}</title>`,
    `<meta name="description" content="${MISN_DESCRIPTION}">`,
    `<meta name="robots" content="index, follow, max-image-preview:large">`,
    `<link rel="canonical" href="${pageUrl}">`,
    `<meta property="og:type" content="website">`,
    `<meta property="og:url" content="${pageUrl}">`,
    `<meta property="og:title" content="${title}">`,
    `<meta property="og:description" content="${MISN_DESCRIPTION}">`,
    `<meta property="og:image" content="${imageUrl}">`,
    `<meta property="og:image:width" content="1200">`,
    `<meta property="og:image:height" content="630">`,
    `<meta property="og:image:alt" content="${imageAlt}">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    `<meta name="twitter:title" content="${title}">`,
    `<meta name="twitter:description" content="${MISN_DESCRIPTION}">`,
    `<meta name="twitter:image" content="${imageUrl}">`,
    `<meta name="twitter:image:alt" content="${imageAlt}">`,
  ]) {
    assert.ok(html.includes(tag), `make-it-sound-natural page is missing ${tag}`);
  }
});

test('make-it-sound-natural page has one H1 and keeps its section order', async () => {
  const html = await readDistHtml('/apps/make-it-sound-natural/');
  const headings = [...html.matchAll(/<(h[1-6])[\s>].*?<\/\1>/gs)].map(
    ([heading, tag]) => `${tag} ${pageText(heading)}`,
  );

  assert.deepEqual(headings, [
    'h1 Rewrite text in any Mac app, then change its style in place',
    'h2 Why I built it',
    'h2 How it works',
    'h2 Four styles',
    'h2 See what changed',
    'h2 Context, so a reply fits the conversation',
    'h2 Languages and your own rules',
    'h2 Use your own API key',
    'h2 What leaves your Mac',
    'h2 Install and first run',
    'h3 Does it fail in an app you use?',
    'h2 Frequently asked questions',
  ]);
});

test('make-it-sound-natural structured data describes a free Mac app and its breadcrumbs', async () => {
  const html = await readDistHtml('/apps/make-it-sound-natural/');
  const structuredData = [
    ...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs),
  ].flatMap(([, json]) => JSON.parse(json));

  // An exact match, so a rating, a review, a version number or FAQ markup also fails here.
  assert.deepEqual(structuredData, [
    {
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      name: 'Make It Sound Natural',
      description: MISN_DESCRIPTION,
      url: 'https://maximtop.dev/apps/make-it-sound-natural/',
      applicationCategory: 'UtilitiesApplication',
      operatingSystem: 'macOS 12 or later',
      processorRequirements: 'Apple silicon',
      offers: { '@type': 'Offer', price: 0, priceCurrency: 'USD' },
      license: `${MISN_GITHUB_URL}/blob/master/LICENSE`,
      sameAs: MISN_GITHUB_URL,
      downloadUrl: `${MISN_GITHUB_URL}/releases`,
      author: { '@type': 'Person', name: 'Maxim Topciu', url: 'https://maximtop.dev/' },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://maximtop.dev/' },
        { '@type': 'ListItem', position: 2, name: 'Apps', item: 'https://maximtop.dev/#apps' },
        {
          '@type': 'ListItem',
          position: 3,
          name: 'Make It Sound Natural',
          item: 'https://maximtop.dev/apps/make-it-sound-natural/',
        },
      ],
    },
  ]);
});

test('make-it-sound-natural page opens external links in a new tab with noopener', async () => {
  const html = await readDistHtml('/apps/make-it-sound-natural/');
  const externalLinks = pageLinks(html).filter(({ href }) => href.startsWith('http'));

  assert.deepEqual(
    externalLinks.map(({ text, href }) => [text, href]),
    [
      ['GitHub', 'https://github.com/maximtop'],
      ['MIT License', `${MISN_GITHUB_URL}/blob/master/LICENSE`],
      ['Download nightly build ↗', `${MISN_GITHUB_URL}/releases`],
      ['View on GitHub ↗', MISN_GITHUB_URL],
      ['Read the full privacy policy ↗', `${MISN_GITHUB_URL}/blob/master/PRIVACY_POLICY.md`],
      ['GitHub Releases', `${MISN_GITHUB_URL}/releases`],
      ['Open a GitHub issue ↗', `${MISN_GITHUB_URL}/issues/new`],
      ['GitHub', MISN_GITHUB_URL],
      ['Releases', `${MISN_GITHUB_URL}/releases`],
      ['Issues', `${MISN_GITHUB_URL}/issues/new`],
    ],
  );
  for (const { link, href } of externalLinks) {
    assert.match(link, /^<a\s[^>]*target="_blank"/, `${href} should open in a new tab`);
    assert.match(link, /^<a\s[^>]*rel="noopener"/, `${href} should have rel="noopener"`);
  }

  assert.doesNotMatch(html, /<form[\s>]/, 'make-it-sound-natural page should have no forms');
  assert.doesNotMatch(
    html,
    /<script[^>]*\ssrc="(?:https?:)?\/\//,
    'make-it-sound-natural page should not load scripts from other sites',
  );
});

test('make-it-sound-natural page ships the original text and all four rewrites in its HTML', async () => {
  const html = await readDistHtml('/apps/make-it-sound-natural/');
  const liveExample = pageText(
    html.slice(html.indexOf('View on GitHub'), html.indexOf('Why I built it')),
  );

  // One string, because the order decides which style name each rewrite gets.
  const expected = [
    'You wrote',
    'Hi, I look at the bug and it seems it was introduced in last release, I will try to fix it until tomorrow.',
    'Team chat',
    "Hi, I looked into the bug, and it looks like it was introduced in the last release. I'll try to fix it by tomorrow.",
    "Hi, I took a look at the bug, and it looks like it was introduced in the last release. I'll try to get it fixed by tomorrow.",
    'Hi, I investigated the bug, and it appears to have been introduced in the last release. I will try to resolve it by tomorrow.',
    "Hi, I looked at the bug, and it seems it was introduced in the last release. I'll try to fix it by tomorrow.",
    'Style Balanced Casual Formal Concise',
  ].join(' ');
  assert.ok(liveExample.includes(expected), `the live example has other texts: ${liveExample}`);
});

test('make-it-sound-natural page shows the app window', async () => {
  const html = await readDistHtml('/apps/make-it-sound-natural/');
  const section = html.slice(
    html.indexOf('See what changed</h2>'),
    html.indexOf('Context, so a reply fits the conversation</h2>'),
  );
  const images = section.match(/<img\s[^>]*>/g) ?? [];

  assert.equal(images.length, 1, 'the app window should stand below "See what changed"');
  assert.ok(
    images[0].includes(
      'alt="The Make It Sound Natural window with the original text and its rewrites in the Balanced, Casual, Formal, and Concise styles"',
    ),
    `the app window has another alt text: ${images[0]}`,
  );
  assert.equal(
    pageText(section.match(/<figcaption.*?<\/figcaption>/s)[0]),
    'One text in all four styles. Click the number of edits to see them marked.',
  );

  const [, src] = images[0].match(/\ssrc="([^"]*)"/);
  const [, srcset] = images[0].match(/\ssrcset="([^"]*)"/);
  for (const url of [src, ...srcset.split(', ').map((candidate) => candidate.split(' ')[0])]) {
    const { format } = await sharp(await readFile(new URL(`.${url}`, DIST_DIR))).metadata();
    assert.equal(format, 'webp', `${url} should be a webp picture`);
  }
});

test('make-it-sound-natural sharing picture is 1200 by 630', async () => {
  const file = await readFile(new URL('apps/make-it-sound-natural/og.png', DIST_DIR));
  const { format, width, height } = await sharp(file).metadata();

  assert.deepEqual({ format, width, height }, { format: 'png', width: 1200, height: 630 });
});

test('sitemap lists the make-it-sound-natural page', async () => {
  const sitemap = await readFile(new URL('sitemap-0.xml', DIST_DIR), 'utf8');
  assert.ok(
    sitemap.includes('<loc>https://maximtop.dev/apps/make-it-sound-natural/</loc>'),
    'sitemap should list the make-it-sound-natural page',
  );
});

test('homepage lists make-it-sound-natural first with the New badge and minisnap second', async () => {
  const html = await readDistHtml('/');
  const apps = html.match(/<section id="apps".*?<\/section>/s)[0];

  assert.equal(
    pageText(apps),
    [
      'Apps',
      'Make It Sound Natural New',
      'Rewrites selected text in any Mac app and lets you change its style in place.',
      'GitHub Releases Issues macOS · Flutter · MIT',
      'Minisnap',
      'Lightweight macOS menu bar app in Rust for screenshots, annotations, silent screen recordings, and SFTP upload.',
      'GitHub Releases Issues macOS · Rust · MIT',
    ].join(' '),
  );
  assert.deepEqual(
    pageLinks(apps).map(({ text, href }) => [text, href]),
    [
      ['Make It Sound Natural', '/apps/make-it-sound-natural/'],
      ['GitHub', MISN_GITHUB_URL],
      ['Releases', `${MISN_GITHUB_URL}/releases`],
      ['Issues', `${MISN_GITHUB_URL}/issues/new`],
      ['Minisnap', '/apps/minisnap/'],
      ['GitHub', 'https://github.com/maximtop/minisnap'],
      ['Releases', 'https://github.com/maximtop/minisnap/releases'],
      ['Issues', 'https://github.com/maximtop/minisnap/issues/new'],
    ],
  );
});

test('homepage app cards show their pictures and icons', async () => {
  const html = await readDistHtml('/');
  const apps = html.match(/<section id="apps".*?<\/section>/s)[0];
  const pictures = [...apps.matchAll(/<img\b[^>]*\ssrc="([^"]*)"/g)].map(([, src]) => src);

  assert.equal(pictures.length, 4, 'each app card should have a picture and an icon');
  for (const src of pictures) {
    await assert.doesNotReject(
      readFile(new URL(`.${src}`, DIST_DIR)),
      `homepage shows ${src}, which is not in dist`,
    );
  }
});

test('app page footers link to existing pages', async () => {
  for (const [pagePath, otherAppPath] of [
    ['/apps/make-it-sound-natural/', '/apps/minisnap/'],
    ['/apps/minisnap/', '/apps/make-it-sound-natural/'],
  ]) {
    const html = await readDistHtml(pagePath);
    const footer = html.match(/<footer.*?<\/footer>/s)[0];
    const internalPaths = pageLinks(footer)
      .map(({ href }) => href)
      .filter((href) => href.startsWith('/'));

    assert.ok(
      internalPaths.includes(otherAppPath),
      `${pagePath} footer should link to ${otherAppPath}`,
    );
    for (const internalPath of internalPaths) {
      await assert.doesNotReject(
        readDistHtml(internalPath),
        `${pagePath} footer links to ${internalPath}, which is not in dist`,
      );
    }
  }
});

test('built pages have no sample marks', async () => {
  const pages = await readAllDistHtml();

  assert.deepEqual(
    pages.filter(({ html }) => html.includes('[sample]')).map(({ file }) => file),
    [],
  );
});
