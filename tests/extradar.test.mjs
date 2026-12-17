import assert from 'node:assert/strict';
import { test } from 'node:test';
import { extensionStoreCatalog, extensionStoreLinks } from '../src/data/store-links.mjs';
import {
  EXTRADAR_ORIGIN,
  buildVersionsUrl,
  extractStoreId,
  getExtensionForPath,
  resolveConfirmedVersions,
} from '../src/lib/extradar.mjs';

const CHROMIUM_ID_RE = /^[a-p]{32}$/;
const FIREFOX_SLUG_RE = /^[a-zA-Z0-9][a-zA-Z0-9._-]*$/;

test('extractStoreId parses all 19 store URLs across all 7 catalog products', () => {
  const catalogEntries = Object.entries(extensionStoreCatalog);
  assert.equal(catalogEntries.length, 7);

  let totalLinks = 0;
  for (const [key, entry] of catalogEntries) {
    assert.ok(entry.pagePath.startsWith('/extensions/') && entry.pagePath.endsWith('/'));
    assert.deepEqual(extensionStoreLinks[key], entry.stores);

    for (const [store, link] of Object.entries(entry.stores)) {
      totalLinks += 1;
      const id = extractStoreId(store, link.url);
      if (store === 'chrome' || store === 'edge') {
        assert.match(id, CHROMIUM_ID_RE, `${key}.${store} extracted unexpected ID: ${id}`);
      } else {
        assert.equal(store, 'firefox');
        assert.match(id, FIREFOX_SLUG_RE, `${key}.${store} extracted unexpected slug: ${id}`);
      }
    }
  }

  assert.equal(totalLinks, 19);
});

test('extractStoreId handles Chrome detail URLs with or without slug and rejects invalid inputs', () => {
  assert.equal(
    extractStoreId(
      'chrome',
      'https://chromewebstore.google.com/detail/no-more-ago/pcaimklimkjljhmbfkhidealekkiopbd',
    ),
    'pcaimklimkjljhmbfkhidealekkiopbd',
  );
  assert.equal(
    extractStoreId(
      'chrome',
      'https://chromewebstore.google.com/detail/cdgepknigaiclfdmjckaknepgcighbnh/',
    ),
    'cdgepknigaiclfdmjckaknepgcighbnh',
  );
  assert.equal(
    extractStoreId(
      'edge',
      'https://microsoftedge.microsoft.com/addons/detail/kode-injector/allgihdbdjaficgacdildgfdcnnkjmjp',
    ),
    'allgihdbdjaficgacdildgfdcnnkjmjp',
  );
  assert.equal(
    extractStoreId('firefox', 'https://addons.mozilla.org/en-US/firefox/addon/no-more-ago/'),
    'no-more-ago',
  );

  assert.throws(() => extractStoreId('chrome', 'not-a-url'));
  assert.throws(() =>
    extractStoreId('chrome', 'https://chromewebstore.google.com/detail/bad-id-12345'),
  );
  assert.throws(() =>
    extractStoreId('edge', 'https://microsoftedge.microsoft.com/addons/detail/zzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzz'),
  );
  assert.throws(() =>
    extractStoreId('firefox', 'https://addons.mozilla.org/en-US/firefox/extensions/'),
  );
  assert.throws(() => extractStoreId('safari', 'https://example.com/addon/test/'));
});

test('getExtensionForPath matches only the 7 trailing-slash overview paths', () => {
  const expectedPaths = [
    '/extensions/no-more-ago/',
    '/extensions/split-for-hacker-news/',
    '/extensions/hide-upgrade-button/',
    '/extensions/update-tracker/',
    '/extensions/ai-adblocker/',
    '/extensions/kode-injector/',
    '/extensions/website-blocker/',
  ];

  for (const pagePath of expectedPaths) {
    const match = getExtensionForPath(pagePath);
    assert.ok(match, `expected match for ${pagePath}`);
    assert.equal(match.pagePath, pagePath);
    assert.ok(match.stores.chrome);
  }

  assert.equal(getExtensionForPath('/'), null);
  assert.equal(getExtensionForPath('/talks/'), null);
  assert.equal(getExtensionForPath('/apps/minisnap/'), null);
  assert.equal(getExtensionForPath('/extensions/no-more-ago'), null);
  assert.equal(getExtensionForPath('/extensions/hide-upgrade-button/privacy/'), null);
  assert.equal(getExtensionForPath('/extensions/hide-upgrade-button/support/'), null);
  assert.equal(getExtensionForPath('/extensions/unknown/'), null);
});

test('buildVersionsUrl builds expected query strings for multi-store and Chrome-only extensions', () => {
  const noMoreAgo = getExtensionForPath('/extensions/no-more-ago/');
  assert.equal(
    buildVersionsUrl(noMoreAgo),
    `${EXTRADAR_ORIGIN}/api/v1/versions?chrome=pcaimklimkjljhmbfkhidealekkiopbd&edge=mpgekpchclaplfofhpbnpmbcnafkkjne&firefox=no-more-ago`,
  );

  const aiAdBlocker = getExtensionForPath('/extensions/ai-adblocker/');
  assert.equal(
    buildVersionsUrl(aiAdBlocker),
    `${EXTRADAR_ORIGIN}/api/v1/versions?chrome=icmfnmnifkggchbpaikgbpoenjgkkofb`,
  );

  assert.equal(
    buildVersionsUrl(aiAdBlocker, 'http://127.0.0.1:8787'),
    'http://127.0.0.1:8787/api/v1/versions?chrome=icmfnmnifkggchbpaikgbpoenjgkkofb',
  );
});

test('resolveConfirmedVersions handles distinct versions, trailing zeros, stale/null, empty, malformed, and unsafe strings', () => {
  const hideUpgrade = getExtensionForPath('/extensions/hide-upgrade-button/');

  assert.deepEqual(
    resolveConfirmedVersions(hideUpgrade, {
      chrome: {
        flakajdfnklpgiefoffmecgbfbckmpcb: {
          version: '1.4.0',
          checkedAt: '2026-12-17T08:57:47.254Z',
          stale: false,
        },
      },
      edge: {
        oifpjlhikjiifjlcihandpghdiechhik: {
          version: '0.1.1.0',
          checkedAt: '2026-12-17T08:57:47.450Z',
          stale: false,
        },
      },
      firefox: {
        'hide-upgrade-gmail-drive-docs': {
          version: '1.3.9',
          checkedAt: '2026-12-17T08:57:46.548Z',
          stale: false,
        },
      },
    }),
    {
      chrome: '1.4.0',
      edge: '0.1.1.0',
      firefox: '1.3.9',
    },
  );

  assert.deepEqual(
    resolveConfirmedVersions(hideUpgrade, {
      chrome: {
        flakajdfnklpgiefoffmecgbfbckmpcb: {
          version: '1.4.0',
          checkedAt: '2026-12-17T08:57:47.254Z',
          stale: false,
        },
      },
      edge: {
        oifpjlhikjiifjlcihandpghdiechhik: {
          version: '1.3.2.0',
          checkedAt: '2026-12-17T07:00:00.000Z',
          stale: true,
        },
      },
      firefox: {
        'hide-upgrade-gmail-drive-docs': {
          version: null,
          checkedAt: null,
          stale: true,
        },
      },
    }),
    { chrome: '1.4.0' },
  );

  assert.deepEqual(resolveConfirmedVersions(hideUpgrade, {}), {});
  assert.deepEqual(resolveConfirmedVersions(hideUpgrade, null), {});
  assert.deepEqual(resolveConfirmedVersions(hideUpgrade, []), {});
  assert.deepEqual(resolveConfirmedVersions(hideUpgrade, 'invalid'), {});

  assert.deepEqual(
    resolveConfirmedVersions(hideUpgrade, {
      chrome: {
        flakajdfnklpgiefoffmecgbfbckmpcb: { version: '   ', stale: false },
      },
      edge: {
        oifpjlhikjiifjlcihandpghdiechhik: { version: '1.'.repeat(17), stale: false },
      },
      firefox: {
        'hide-upgrade-gmail-drive-docs': { version: '1.0<script>', stale: false },
      },
    }),
    {},
  );

  assert.deepEqual(
    resolveConfirmedVersions(hideUpgrade, {
      chrome: {
        flakajdfnklpgiefoffmecgbfbckmpcb: { version: '1.0.0\n', stale: false },
      },
      edge: {
        oifpjlhikjiifjlcihandpghdiechhik: { version: 123, stale: false },
      },
    }),
    {},
  );
});
