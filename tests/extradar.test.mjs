import assert from 'node:assert/strict';
import { test } from 'node:test';
import { extensionStoreCatalog, extensionStoreLinks } from '../src/data/store-links.mjs';
import {
  EXTRADAR_ORIGIN,
  buildVersionsUrl,
  extractStoreId,
  getExtensionForPath,
  getStoreButtonUpdate,
  resolveConfirmedVersions,
} from '../src/lib/extradar.mjs';

test('extractStoreId validates every catalog store URL and matches extensionStoreLinks', () => {
  for (const [key, entry] of Object.entries(extensionStoreCatalog)) {
    assert.ok(entry.pagePath.startsWith('/extensions/') && entry.pagePath.endsWith('/'));
    assert.deepEqual(extensionStoreLinks[key], entry.stores);

    for (const [store, link] of Object.entries(entry.stores)) {
      const id = extractStoreId(store, link.url);
      assert.ok(id.length > 0, `${key}.${store} extracted empty ID`);
    }
  }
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
    extractStoreId(
      'edge',
      'https://microsoftedge.microsoft.com/addons/detail/zzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzz',
    ),
  );
  assert.throws(() =>
    extractStoreId('firefox', 'https://addons.mozilla.org/en-US/firefox/extensions/'),
  );
  assert.throws(() => extractStoreId('safari', 'https://example.com/addon/test/'));
});

test('getExtensionForPath matches every catalog overview path and rejects non-overview paths', () => {
  for (const entry of Object.values(extensionStoreCatalog)) {
    const match = getExtensionForPath(entry.pagePath);
    assert.ok(match, `expected match for ${entry.pagePath}`);
    assert.equal(match.pagePath, entry.pagePath);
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

test('getStoreButtonUpdate builds aria-label and badge text only for confirmed stores', () => {
  const versions = new Map([
    ['chrome', '1.4.0'],
    ['edge', '0.1.1.0'],
  ]);

  assert.deepEqual(getStoreButtonUpdate('chrome', 'Install from Chrome Web Store', versions), {
    ariaLabel: 'Install from Chrome Web Store, version 1.4.0',
    badgeText: 'v1.4.0',
  });
  assert.deepEqual(getStoreButtonUpdate('edge', null, versions), {
    ariaLabel: null,
    badgeText: 'v0.1.1.0',
  });
  assert.equal(getStoreButtonUpdate('firefox', 'Install from Firefox Add-ons', versions), null);
  assert.equal(getStoreButtonUpdate(null, 'Install from Chrome Web Store', versions), null);
});
