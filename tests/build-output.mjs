import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { extensionStoreCatalog } from '../src/data/store-links.mjs';
import {
  EXTRADAR_BADGE_ATTR,
  EXTRADAR_LABEL_ATTR,
  EXTRADAR_STORE_ATTR,
} from '../src/lib/extradar.mjs';

const DIST_DIR = new URL('../dist/', import.meta.url);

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
  for (const pagePath of ['/', '/talks/', '/apps/minisnap/']) {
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
