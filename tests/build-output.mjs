import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { parse } from 'parse5';
import sharp from 'sharp';
import { extensionStoreCatalog } from '../src/data/store-links.mjs';
import {
  EXTRADAR_BADGE_ATTR,
  EXTRADAR_LABEL_ATTR,
  EXTRADAR_STORE_ATTR,
} from '../src/lib/extradar.mjs';

const DIST_DIR = new URL('../dist/', import.meta.url);

const MISN_GITHUB_URL = 'https://github.com/make-it-sound-natural/misn-desktop';

// Astro keeps the name of the source file at the start of a built picture's name.
const MISN_WINDOW_SRC = /^\/_astro\/window\./;
const MINISNAP_EDITOR_SRC = /^\/_astro\/editor-preview\./;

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

function decodeEntities(value) {
  return value.replace(/&(?:amp|lt|gt|#39|quot);/g, (entity) => HTML_ENTITIES[entity]);
}

// A tag becomes a space, because Astro prints neighboring elements without one between them.
function pageText(html) {
  return decodeEntities(html.replace(/<[^>]+>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim();
}

function attribute(tag, name) {
  const value = tag.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1];
  return value === undefined ? undefined : decodeEntities(value);
}

function metaContent(html, key) {
  const tag = html.match(new RegExp(`<meta (?:name|property)="${escapeRegExp(key)}"[^>]*>`))?.[0];
  assert.ok(tag, `the page has no ${key} tag`);
  return attribute(tag, 'content');
}

function pageLinks(html) {
  return [...html.matchAll(/<a\b[^>]*\shref="([^"]*)"[^>]*>.*?<\/a>/gs)].map(([link, href]) => ({
    link,
    href,
  }));
}

// All elements of a parsed page, in document order. Commented-out ones are not elements.
function elementsOf(node) {
  return (node.childNodes ?? [])
    .filter((child) => child.tagName)
    .flatMap((element) => [element, ...elementsOf(element)]);
}

function attributeOf(element, name) {
  return element.attrs.find((attr) => attr.name === name)?.value;
}

function textOf(node) {
  const text = node.nodeName === '#text' ? node.value : (node.childNodes ?? []).map(textOf).join(' ');
  return text.replace(/\s+/g, ' ').trim();
}

function structuredDataOf(html) {
  return [
    ...html.matchAll(/<script\b[^>]*\stype="application\/ld\+json"[^>]*>(.*?)<\/script>/gs),
  ].flatMap(([, json]) => JSON.parse(json));
}

function homepageAppCards(html) {
  return html.match(/<section id="apps".*?<\/section>/s)[0].match(/<article\b.*?<\/article>/gs);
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
  const homeIds = elementsOf(parse(await readDistHtml('/'))).map((element) => attributeOf(element, 'id'));
  const sectionLinks = (html) =>
    pageLinks(html)
      .filter(({ href }) => href.startsWith('/#'))
      .map(({ href }) => href.slice(2));

  for (const { file, html } of await readAllDistHtml()) {
    for (const id of sectionLinks(html)) {
      assert.ok(homeIds.includes(id), `${file} links to /#${id}, which the homepage lacks`);
    }
  }
  for (const pagePath of [
    '/',
    '/talks/',
    '/apps/make-it-sound-natural/',
    '/apps/minisnap/',
    '/extensions/no-more-ago/',
  ]) {
    assert.ok(
      sectionLinks(await readDistHtml(pagePath)).length > 0,
      `${pagePath} should link to homepage sections`,
    );
  }
});

test('every page starts with a skip link that leads to its main content', async () => {
  for (const { file, html } of await readAllDistHtml()) {
    const elements = elementsOf(parse(html));
    const link = elements[elements.findIndex(({ tagName }) => tagName === 'body') + 1];
    const id = link?.tagName === 'a' && attributeOf(link, 'href')?.match(/^#(.+)$/)?.[1];
    assert.ok(id, `${file} should start with a skip link`);
    assert.ok(textOf(link), `${file}: the skip link has no text`);
    const targets = elements.filter((element) => attributeOf(element, 'id') === id);
    // The browser goes to the first element with the id, whatever it is.
    assert.equal(targets.length, 1, `${file} should have the id "${id}" once`);
    assert.equal(targets[0].tagName, 'main', `${file} has no <main id="${id}">`);
  }
});

test('every id in aria-labelledby leads to an element with text', async () => {
  for (const { file, html } of await readAllDistHtml()) {
    const elements = elementsOf(parse(html));
    for (const element of elements) {
      const ids = attributeOf(element, 'aria-labelledby')?.split(/\s+/) ?? [];
      for (const id of ids) {
        const label = elements.find((candidate) => attributeOf(candidate, 'id') === id);
        assert.ok(label && textOf(label), `${file}: <${element.tagName}> takes its name from "${id}", which has no text`);
      }
    }
  }
});

test('blocks that scroll sideways take the keyboard focus and have a name', async () => {
  let blockCount = 0;
  for (const { file, html } of await readAllDistHtml()) {
    const elements = elementsOf(parse(html));
    for (const element of elements) {
      const classes = attributeOf(element, 'class') ?? '';
      if (!/\boverflow-(x-)?(auto|scroll)\b/.test(classes)) {
        continue;
      }
      blockCount += 1;
      const block = `${file}: <${element.tagName} class="${classes}">`;
      assert.equal(attributeOf(element, 'tabindex'), '0', `${block} cannot take the focus`);
      // On an element without such a role the name does not count.
      assert.match(attributeOf(element, 'role') ?? '', /^(group|region)$/, `${block} has no role`);
      // The test above checks where aria-labelledby leads.
      const name = attributeOf(element, 'aria-labelledby') || attributeOf(element, 'aria-label')?.trim();
      assert.ok(name, `${block} has no name`);
    }
  }
  assert.ok(blockCount > 0, 'no blocks that scroll sideways were found');
});

test('how it works, privacy and support pages of the extensions describe themselves as a web page', async () => {
  const pages = (await readAllDistHtml()).filter(({ file }) =>
    /^extensions\/[^/]+\/(how-it-works|privacy|support)\/index\.html$/.test(file),
  );
  assert.ok(pages.length > 0, 'no how it works, privacy or support pages were built');

  for (const { file, html } of pages) {
    const pageUrl = html.match(/<link rel="canonical" href="([^"]+)">/)?.[1];
    assert.ok(pageUrl, `${file} has no canonical link`);
    const structuredData = structuredDataOf(html);
    const webPage = structuredData.find((item) => item['@type'] === 'WebPage');
    assert.equal(webPage?.url, pageUrl, `${file} has no WebPage with its own address`);
    const breadcrumbs = structuredData.find((item) => item['@type'] === 'BreadcrumbList');
    assert.equal(
      breadcrumbs?.itemListElement.at(-1).item,
      pageUrl,
      `${file} has no breadcrumbs that end on the page itself`,
    );
  }
});

test('talk cards name the language of the talk', async () => {
  for (const pagePath of ['/', '/talks/']) {
    const cards = (await readDistHtml(pagePath)).match(/<article\b.*?<\/article>/gs) ?? [];
    const talkCards = cards.filter((card) => card.includes('href="/talks/'));
    assert.ok(talkCards.length > 0, `${pagePath} has no talk cards`);
    for (const card of talkCards) {
      assert.match(pageText(card), / · English\b/, `a talk card on ${pagePath} does not name the language`);
    }
  }
});

test('the site menu marks the talks page as the current one there', async () => {
  const menu = (await readDistHtml('/talks/')).match(/<nav aria-label="Sections".*?<\/nav>/s)?.[0];
  assert.ok(menu, '/talks/ has no site menu');
  const current = pageLinks(menu).filter(({ link }) => /\saria-current="page"/.test(link));
  assert.deepEqual(
    current.map(({ href }) => href),
    ['/talks/'],
  );
});

test('make-it-sound-natural page has its own title, description, canonical, robots and sharing tags', async () => {
  const html = await readDistHtml('/apps/make-it-sound-natural/');
  const homeHtml = await readDistHtml('/');
  const pageUrl = 'https://maximtop.dev/apps/make-it-sound-natural/';
  const imageUrl = 'https://maximtop.dev/apps/make-it-sound-natural/og.png';

  const title = pageText(html.match(/<title>.*?<\/title>/s)[0]);
  assert.match(title, /Make It Sound Natural/);
  assert.equal(metaContent(html, 'og:title'), title);
  assert.equal(metaContent(html, 'twitter:title'), title);

  const description = metaContent(html, 'description');
  assert.ok(description, 'the description is empty');
  assert.notEqual(description, metaContent(homeHtml, 'description'));
  assert.equal(metaContent(html, 'og:description'), description);
  assert.equal(metaContent(html, 'twitter:description'), description);

  const imageAlt = metaContent(html, 'og:image:alt');
  assert.ok(imageAlt, 'the sharing picture has no description');
  assert.notEqual(imageAlt, metaContent(homeHtml, 'og:image:alt'));
  assert.equal(metaContent(html, 'twitter:image:alt'), imageAlt);

  for (const tag of [
    `<meta name="robots" content="index, follow, max-image-preview:large">`,
    `<link rel="canonical" href="${pageUrl}">`,
    `<meta property="og:type" content="website">`,
    `<meta property="og:url" content="${pageUrl}">`,
    `<meta property="og:image" content="${imageUrl}">`,
    `<meta property="og:image:width" content="1200">`,
    `<meta property="og:image:height" content="630">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    `<meta name="twitter:image" content="${imageUrl}">`,
  ]) {
    assert.ok(html.includes(tag), `make-it-sound-natural page is missing ${tag}`);
  }
});

test('make-it-sound-natural page has one H1 and skips no heading level', async () => {
  const html = await readDistHtml('/apps/make-it-sound-natural/');
  const levels = [...html.matchAll(/<h([1-6])[\s>]/g)].map(([, level]) => Number(level));

  assert.equal(levels[0], 1, 'the first heading should be the H1');
  assert.equal(levels.filter((level) => level === 1).length, 1, 'the page should have one H1');
  levels.slice(1).forEach((level, index) => {
    assert.ok(level <= levels[index] + 1, `an h${level} follows an h${levels[index]}`);
  });
});

test('make-it-sound-natural structured data describes a free Mac app and its breadcrumbs', async () => {
  const html = await readDistHtml('/apps/make-it-sound-natural/');
  const structuredData = structuredDataOf(html);

  // An exact match, so a rating, a review, a version number or FAQ markup also fails here.
  assert.deepEqual(structuredData, [
    {
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      name: 'Make It Sound Natural',
      description: metaContent(html, 'description'),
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

test('make-it-sound-natural page has all its external links, which open in a new tab with noopener', async () => {
  const html = await readDistHtml('/apps/make-it-sound-natural/');
  const externalLinks = pageLinks(html).filter(({ href }) => href.startsWith('http'));

  // Several links lead to the same address, so only the whole list notices a missing one.
  assert.deepEqual(
    externalLinks.map(({ href }) => href),
    [
      'https://github.com/maximtop',
      `${MISN_GITHUB_URL}/blob/master/LICENSE`,
      `${MISN_GITHUB_URL}/releases`,
      MISN_GITHUB_URL,
      `${MISN_GITHUB_URL}/blob/master/PRIVACY_POLICY.md`,
      `${MISN_GITHUB_URL}/releases`,
      `${MISN_GITHUB_URL}/issues/new`,
      MISN_GITHUB_URL,
      `${MISN_GITHUB_URL}/releases`,
      `${MISN_GITHUB_URL}/issues/new`,
    ],
  );
  for (const { link, href } of externalLinks) {
    assert.match(link, /^<a\b[^>]*\starget="_blank"/, `${href} should open in a new tab`);
    assert.match(link, /^<a\b[^>]*\srel="noopener"/, `${href} should have rel="noopener"`);
  }

  assert.doesNotMatch(html, /<form[\s>]/, 'make-it-sound-natural page should have no forms');
  assert.doesNotMatch(
    html,
    /<script[^>]*\ssrc="(?:https?:)?\/\//,
    'make-it-sound-natural page should not load scripts from other sites',
  );
});

test('make-it-sound-natural page has a radio button and a rewrite for each of the four styles', async () => {
  const html = await readDistHtml('/apps/make-it-sound-natural/');

  const radios = (html.match(/<input\b[^>]*>/g) ?? []).filter(
    (tag) => attribute(tag, 'type') === 'radio',
  );
  assert.equal(radios.length, 4, 'the example should have a radio button for each style');
  const [group, ...otherGroups] = new Set(radios.map((tag) => attribute(tag, 'name')));
  assert.ok(group && otherGroups.length === 0, 'the radio buttons should share one group');
  assert.deepEqual(
    radios.map((tag) => /\schecked[\s=>]/.test(tag)),
    [true, false, false, false],
    'only the first style should be checked',
  );

  // The styles show a rewrite by the id of its radio button.
  assert.deepEqual(
    radios.map((tag) => attribute(tag, 'id')),
    ['style-1', 'style-2', 'style-3', 'style-4'],
  );

  const [, ...styleRows] = html.match(/<table\b.*?<\/table>/s)[0].match(/<tr\b.*?<\/tr>/gs);
  const styleNames = styleRows.map((row) => pageText(row.match(/<td\b.*?<\/td>/gs)[1]));
  // The digit is what the button shows, so its name has to contain it.
  assert.deepEqual(
    radios.map((tag) => attribute(tag, 'aria-label')),
    styleNames.map((name, index) => `${index + 1} ${name}`),
  );

  const liveRegion = html.match(/<div\b[^>]*\saria-live="polite"[^>]*>(.*?)<\/div>/s)?.[1];
  assert.ok(liveRegion, 'the rewrites should stand in a live region');
  const rewrites = (liveRegion.match(/<p\b.*?<\/p>/gs) ?? []).map(pageText);
  assert.equal(rewrites.filter(Boolean).length, 4, 'every style should have a rewrite');
  assert.equal(new Set(rewrites).size, 4, 'every style should have a rewrite of its own');
});

test('make-it-sound-natural page shows the app window', async () => {
  const html = await readDistHtml('/apps/make-it-sound-natural/');
  const figures = (html.match(/<figure\b.*?<\/figure>/gs) ?? []).filter((figure) =>
    figure.includes('<img'),
  );
  assert.equal(figures.length, 1, 'the page should have one screenshot');

  const [figure] = figures;
  const images = figure.match(/<img\s[^>]*>/g);
  assert.equal(images.length, 1, 'the screenshot should be one picture');
  const src = attribute(images[0], 'src');
  assert.match(src, MISN_WINDOW_SRC);
  assert.ok(attribute(images[0], 'alt'), 'the app window has no alt text');
  assert.ok(pageText(figure.match(/<figcaption.*?<\/figcaption>/s)[0]), 'the caption is empty');

  const srcset = attribute(images[0], 'srcset');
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
  const cards = homepageAppCards(await readDistHtml('/'));

  assert.deepEqual(
    cards.map((card) => pageText(card.match(/<h3\b.*?<\/h3>/s)[0])),
    ['Make It Sound Natural New', 'Minisnap'],
  );
  assert.deepEqual(
    cards.map((card) => pageLinks(card).map(({ href }) => href)),
    [
      [
        '/apps/make-it-sound-natural/',
        MISN_GITHUB_URL,
        `${MISN_GITHUB_URL}/releases`,
        `${MISN_GITHUB_URL}/issues/new`,
      ],
      [
        '/apps/minisnap/',
        'https://github.com/maximtop/minisnap',
        'https://github.com/maximtop/minisnap/releases',
        'https://github.com/maximtop/minisnap/issues/new',
      ],
    ],
  );
});

test('homepage app cards show their own pictures and icons', async () => {
  const cards = homepageAppCards(await readDistHtml('/'));
  const expected = [
    { picture: MISN_WINDOW_SRC, icon: '/apps/make-it-sound-natural/icon.svg' },
    { picture: MINISNAP_EDITOR_SRC, icon: '/apps/minisnap/icon.svg' },
  ];

  assert.equal(cards.length, expected.length);
  for (const [index, { picture, icon }] of expected.entries()) {
    const sources = cards[index].match(/<img\b[^>]*>/g).map((tag) => attribute(tag, 'src'));
    assert.equal(sources.length, 2, 'an app card should have a picture and an icon');
    assert.match(sources[0], picture);
    assert.equal(sources[1], icon);
    for (const src of sources) {
      await assert.doesNotReject(
        readFile(new URL(`.${src}`, DIST_DIR)),
        `homepage shows ${src}, which is not in dist`,
      );
    }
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
