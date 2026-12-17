import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { extensionStoreCatalog } from '../src/data/store-links.mjs';

const DIST_DIR = new URL('../dist/', import.meta.url);

async function readDistHtml(pagePath) {
  const relative = pagePath === '/' ? 'index.html' : `${pagePath.slice(1)}index.html`;
  return readFile(new URL(relative, DIST_DIR), 'utf8');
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
        new RegExp(`href="${escapeRegExp(link.url)}"[^>]*data-extradar-store="${store}"`),
        `${key} is missing data-extradar-store="${store}" for ${link.url}`,
      );
      assert.match(
        html,
        new RegExp(`data-extradar-store="${store}"[^>]*data-extradar-label="[^"]+"`),
        `${key} is missing data-extradar-label on ${store}`,
      );
      assert.match(
        html,
        new RegExp(`<span[^>]*data-extradar-badge="${store}"[^>]*hidden[^>]*></span>`),
        `${key} is missing hidden data-extradar-badge="${store}"`,
      );
    }

    for (const store of ['chrome', 'edge', 'firefox']) {
      if (!Object.hasOwn(entry.stores, store)) {
        assert.equal(
          html.includes(`data-extradar-store="${store}"`),
          false,
          `${key} unexpectedly includes ${store} button hook`,
        );
      }
    }
  }
});

test('no-more-ago overview page includes live Edge listing and omits review placeholder', async () => {
  const html = await readDistHtml('/extensions/no-more-ago/');
  assert.ok(
    html.includes(extensionStoreCatalog.noMoreAgo.stores.edge.url),
    'no-more-ago overview should link to the Microsoft Edge listing',
  );
  assert.equal(
    html.includes('Edge listing in review'),
    false,
    'no-more-ago overview should no longer say Edge listing in review',
  );
  assert.equal(
    html.includes('Microsoft Edge listing is still in review'),
    false,
    'no-more-ago bottom CTA should no longer say Edge listing is in review',
  );
});

test('homepage and extension subpages do not include extradar button hooks', async () => {
  for (const pagePath of ['/', '/extensions/hide-upgrade-button/privacy/']) {
    const html = await readDistHtml(pagePath);
    assert.equal(
      html.includes('data-extradar-store'),
      false,
      `${pagePath} should not contain data-extradar-store`,
    );
    assert.equal(
      html.includes('data-extradar-badge'),
      false,
      `${pagePath} should not contain data-extradar-badge`,
    );
  }
});
