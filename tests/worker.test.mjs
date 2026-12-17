import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  EXTRADAR_BADGE_ATTR,
  EXTRADAR_LABEL_ATTR,
  EXTRADAR_STORE_ATTR,
} from '../src/lib/extradar.mjs';
import worker, { createWorkerHandler } from '../src/worker.mjs';

function createEnv(onFetch) {
  return {
    ASSETS: {
      async fetch(request) {
        if (onFetch) {
          return onFetch(request);
        }
        return new Response('ok', { status: 200 });
      },
    },
  };
}

function createOverviewEnv(html = '<html><body>overview</body></html>') {
  return createEnv(
    () =>
      new Response(html, {
        status: 200,
        headers: {
          'content-type': 'text/html; charset=utf-8',
          etag: '"static-v1"',
        },
      }),
  );
}

function createElement(initialAttrs) {
  const attrs = new Map(Object.entries(initialAttrs));
  return {
    attrs,
    innerContent: null,
    innerOptions: null,
    getAttribute(name) {
      return attrs.get(name) ?? null;
    },
    setAttribute(name, value) {
      attrs.set(name, String(value));
    },
    removeAttribute(name) {
      attrs.delete(name);
    },
    setInnerContent(content, options) {
      this.innerContent = content;
      this.innerOptions = options;
    },
  };
}

function createRecordingRewriter(elements) {
  const handlers = new Map();
  return {
    on(selector, handler) {
      handlers.set(selector, handler);
      return this;
    },
    transform(response) {
      const anchorHandler = handlers.get(`a[${EXTRADAR_STORE_ATTR}]`);
      const badgeHandler = handlers.get(`[${EXTRADAR_BADGE_ATTR}]`);

      if (anchorHandler) {
        for (const anchor of elements.anchors) {
          anchorHandler.element(anchor);
        }
      }
      if (badgeHandler) {
        for (const badge of elements.badges) {
          badgeHandler.element(badge);
        }
      }

      return response;
    },
  };
}

function createOverviewElements() {
  return {
    anchors: [
      createElement({
        [EXTRADAR_STORE_ATTR]: 'chrome',
        [EXTRADAR_LABEL_ATTR]: 'Install from Chrome Web Store',
      }),
      createElement({
        [EXTRADAR_STORE_ATTR]: 'firefox',
        [EXTRADAR_LABEL_ATTR]: 'Install from Firefox Add-ons',
      }),
      createElement({
        [EXTRADAR_STORE_ATTR]: 'edge',
        [EXTRADAR_LABEL_ATTR]: 'Install from Microsoft Edge Add-ons',
      }),
      createElement({
        [EXTRADAR_STORE_ATTR]: 'chrome',
        [EXTRADAR_LABEL_ATTR]: 'Install from Chrome Web Store',
      }),
      createElement({
        [EXTRADAR_STORE_ATTR]: 'edge',
        [EXTRADAR_LABEL_ATTR]: 'Install from Microsoft Edge Add-ons',
      }),
    ],
    badges: [
      createElement({ [EXTRADAR_BADGE_ATTR]: 'chrome', hidden: '' }),
      createElement({ [EXTRADAR_BADGE_ATTR]: 'firefox', hidden: '' }),
      createElement({ [EXTRADAR_BADGE_ATTR]: 'edge', hidden: '' }),
      createElement({ [EXTRADAR_BADGE_ATTR]: 'chrome', hidden: '' }),
      createElement({ [EXTRADAR_BADGE_ATTR]: 'edge', hidden: '' }),
    ],
  };
}

function createMemoryCache() {
  const store = new Map();
  return {
    store,
    putCalls: [],
    async match(request) {
      const key = typeof request === 'string' ? request : request.url;
      const hit = store.get(key);
      return hit ? hit.clone() : undefined;
    },
    async put(request, response) {
      const key = typeof request === 'string' ? request : request.url;
      this.putCalls.push({ key, cacheControl: response.headers.get('cache-control') });
      store.set(key, response.clone());
    },
  };
}

test('redirects www path to apex with 301 without calling ASSETS', async () => {
  let called = false;
  const env = createEnv(() => {
    called = true;
    return new Response('unexpected', { status: 500 });
  });

  const response = await worker.fetch(
    new Request('https://www.maximtop.dev/extensions/website-blocker/'),
    env,
  );

  assert.equal(called, false);
  assert.equal(response.status, 301);
  assert.equal(
    response.headers.get('location'),
    'https://maximtop.dev/extensions/website-blocker/',
  );
});

test('preserves path and query parameters on www redirect', async () => {
  const env = createEnv();
  const response = await worker.fetch(
    new Request('https://www.maximtop.dev/extensions/website-blocker/?utm_source=google&ref=1'),
    env,
  );

  assert.equal(response.status, 301);
  assert.equal(
    response.headers.get('location'),
    'https://maximtop.dev/extensions/website-blocker/?utm_source=google&ref=1',
  );
});

test('redirects www root to apex root with 301', async () => {
  const env = createEnv();
  const response = await worker.fetch(new Request('https://www.maximtop.dev/'), env);

  assert.equal(response.status, 301);
  assert.equal(response.headers.get('location'), 'https://maximtop.dev/');
});

test('upgrades http www request to https apex in a single 301 hop', async () => {
  const env = createEnv();
  const response = await worker.fetch(
    new Request('http://www.maximtop.dev/talks/?page=2'),
    env,
  );

  assert.equal(response.status, 301);
  assert.equal(response.headers.get('location'), 'https://maximtop.dev/talks/?page=2');
});

test('handles uppercase WWW hostname case-insensitively', async () => {
  const env = createEnv();
  const response = await worker.fetch(
    new Request('https://WWW.MAXIMTOP.DEV/extensions/website-blocker/'),
    env,
  );

  assert.equal(response.status, 301);
  assert.equal(
    response.headers.get('location'),
    'https://maximtop.dev/extensions/website-blocker/',
  );
});

test('passes canonical apex requests through to ASSETS', async () => {
  let forwardedRequest;
  const expectedResponse = new Response('asset body', {
    status: 200,
    headers: { 'x-asset': '1' },
  });
  const env = createEnv((request) => {
    forwardedRequest = request;
    return expectedResponse;
  });

  const input = new Request('https://maximtop.dev/talks/');
  const response = await worker.fetch(input, env);

  assert.equal(forwardedRequest, input);
  assert.equal(response, expectedResponse);
});

test('passes preview and workers.dev hosts through to ASSETS', async () => {
  let forwardedRequest;
  const expectedResponse = new Response('preview body', { status: 200 });
  const env = createEnv((request) => {
    forwardedRequest = request;
    return expectedResponse;
  });

  const input = new Request('https://preview.maximtop-dev.workers.dev/');
  const response = await worker.fetch(input, env);

  assert.equal(forwardedRequest, input);
  assert.equal(response, expectedResponse);
});

test('fetches Radar once in parallel, strips conditional headers, caches via Cache API, and rewrites buttons', async () => {
  const radarCalls = [];
  const waitUntilPromises = [];
  let assetRequestHeaders;
  let assetFetchStarted = false;
  let radarFetchStartedDuringAssetFetch = false;
  const cache = createMemoryCache();
  const elements = createOverviewElements();

  const env = createEnv(async (request) => {
    assetFetchStarted = true;
    assetRequestHeaders = request.headers;
    await Promise.resolve();
    await Promise.resolve();
    radarFetchStartedDuringAssetFetch = radarCalls.length === 1;
    return new Response('<html>overview</html>', {
      status: 200,
      headers: {
        'content-type': 'text/html; charset=utf-8',
        etag: '"static-v1"',
        'cache-control': 'public, max-age=3600',
      },
    });
  });

  const handler = createWorkerHandler({
    cache,
    fetchImpl: async (url, init) => {
      assert.equal(assetFetchStarted, true);
      radarCalls.push({ url: String(url), init });
      return Response.json({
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
            checkedAt: '2026-12-17T08:57:47.450Z',
            stale: false,
          },
        },
        firefox: {
          'hide-upgrade-gmail-drive-docs': {
            version: '1.4.0',
            checkedAt: '2026-12-17T08:57:46.548Z',
            stale: false,
          },
        },
      });
    },
    createRewriter: () => createRecordingRewriter(elements),
  });

  const ctx = {
    waitUntil(promise) {
      waitUntilPromises.push(promise);
    },
  };

  const response = await handler.fetch(
    new Request('https://maximtop.dev/extensions/hide-upgrade-button/', {
      headers: {
        'if-none-match': '"static-v1"',
        'if-modified-since': 'Wed, 16 Dec 2026 00:00:00 GMT',
        accept: 'text/html',
      },
    }),
    env,
    ctx,
  );
  await Promise.all(waitUntilPromises);

  assert.equal(radarFetchStartedDuringAssetFetch, true);
  assert.equal(radarCalls.length, 1);
  assert.equal(
    radarCalls[0].url,
    'https://extradar.maximtop.dev/api/v1/versions?chrome=flakajdfnklpgiefoffmecgbfbckmpcb&edge=oifpjlhikjiifjlcihandpghdiechhik&firefox=hide-upgrade-gmail-drive-docs',
  );
  assert.ok(radarCalls[0].init.signal instanceof AbortSignal);

  assert.equal(assetRequestHeaders.get('if-none-match'), null);
  assert.equal(assetRequestHeaders.get('if-modified-since'), null);
  assert.equal(assetRequestHeaders.get('accept'), 'text/html');

  assert.equal(response.status, 200);
  assert.equal(response.headers.get('etag'), null);
  assert.equal(response.headers.get('cache-control'), 'public, max-age=0, must-revalidate');

  assert.equal(elements.anchors[0].getAttribute('aria-label'), 'Install from Chrome Web Store, version 1.4.0');
  assert.equal(elements.anchors[1].getAttribute('aria-label'), 'Install from Firefox Add-ons, version 1.4.0');
  assert.equal(elements.anchors[2].getAttribute('aria-label'), 'Install from Microsoft Edge Add-ons, version 1.3.2.0');
  assert.equal(elements.anchors[3].getAttribute('aria-label'), 'Install from Chrome Web Store, version 1.4.0');
  assert.equal(elements.anchors[4].getAttribute('aria-label'), 'Install from Microsoft Edge Add-ons, version 1.3.2.0');

  assert.deepEqual(
    elements.badges.map((badge) => ({
      hidden: badge.getAttribute('hidden'),
      text: badge.innerContent,
      options: badge.innerOptions,
    })),
    [
      { hidden: null, text: 'v1.4.0', options: { html: false } },
      { hidden: null, text: 'v1.4.0', options: { html: false } },
      { hidden: null, text: 'v1.3.2.0', options: { html: false } },
      { hidden: null, text: 'v1.4.0', options: { html: false } },
      { hidden: null, text: 'v1.3.2.0', options: { html: false } },
    ],
  );

  assert.equal(cache.putCalls.length, 1);
  assert.equal(cache.putCalls[0].cacheControl, 'public, max-age=300');

  const secondElements = createOverviewElements();
  const secondHandler = createWorkerHandler({
    cache,
    fetchImpl: async () => {
      throw new Error('should serve from cache');
    },
    createRewriter: () => createRecordingRewriter(secondElements),
  });
  const secondResponse = await secondHandler.fetch(
    new Request('https://maximtop.dev/extensions/hide-upgrade-button/'),
    env,
    ctx,
  );
  assert.equal(secondResponse.status, 200);
  assert.equal(secondElements.badges[0].innerContent, 'v1.4.0');
});

test('rewrites only confirmed stores and leaves stale or null stores hidden', async () => {
  const elements = createOverviewElements();
  const handler = createWorkerHandler({
    cache: null,
    fetchImpl: async () =>
      Response.json({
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
          'hide-upgrade-gmail-drive-docs': { version: null, checkedAt: null, stale: true },
        },
      }),
    createRewriter: () => createRecordingRewriter(elements),
  });

  await handler.fetch(
    new Request('https://maximtop.dev/extensions/hide-upgrade-button/'),
    createOverviewEnv(),
  );

  assert.equal(elements.anchors[0].getAttribute('aria-label'), 'Install from Chrome Web Store, version 1.4.0');
  assert.equal(elements.anchors[1].getAttribute('aria-label'), null);
  assert.equal(elements.anchors[2].getAttribute('aria-label'), null);
  assert.equal(elements.badges[0].getAttribute('hidden'), null);
  assert.equal(elements.badges[0].innerContent, 'v1.4.0');
  assert.equal(elements.badges[1].getAttribute('hidden'), '');
  assert.equal(elements.badges[1].innerContent, null);
  assert.equal(elements.badges[2].getAttribute('hidden'), '');
  assert.equal(elements.badges[2].innerContent, null);
});

test('skips HTMLRewriter on valid empty or all-stale response and sets revalidate cache without ETag', async () => {
  for (const payload of [
    {},
    { chrome: { flakajdfnklpgiefoffmecgbfbckmpcb: { version: '1.4.0', stale: true } } },
  ]) {
    let rewriterCalled = false;
    const html = '<html><body>empty fallback</body></html>';
    const handler = createWorkerHandler({
      cache: null,
      fetchImpl: async () => Response.json(payload),
      createRewriter: () => {
        rewriterCalled = true;
        return createRecordingRewriter(createOverviewElements());
      },
    });

    const response = await handler.fetch(
      new Request('https://maximtop.dev/extensions/hide-upgrade-button/'),
      createOverviewEnv(html),
    );

    assert.equal(rewriterCalled, false);
    assert.equal(response.headers.get('etag'), null);
    assert.equal(response.headers.get('cache-control'), 'public, max-age=0, must-revalidate');
    assert.equal(await response.text(), html);
  }
});

test('fails open without caching Radar errors on timeout, network errors, non-200, or invalid JSON', async () => {
  const failureCases = [
    async () => {
      const error = new Error('The operation timed out');
      error.name = 'AbortError';
      throw error;
    },
    async () => {
      throw new TypeError('network down');
    },
    async () => new Response('upstream error', { status: 500 }),
    async () => new Response('not json', { status: 200, headers: { 'content-type': 'text/plain' } }),
    async () => new Response('{broken json', { status: 200, headers: { 'content-type': 'application/json' } }),
  ];

  const html = '<html><body>static</body></html>';
  for (const fetchImpl of failureCases) {
    let rewriterCalled = false;
    const cache = createMemoryCache();
    const handler = createWorkerHandler({
      cache,
      fetchImpl,
      createRewriter: () => {
        rewriterCalled = true;
        return createRecordingRewriter(createOverviewElements());
      },
    });

    const response = await handler.fetch(
      new Request('https://maximtop.dev/extensions/hide-upgrade-button/'),
      createOverviewEnv(html),
    );

    assert.equal(rewriterCalled, false);
    assert.equal(cache.putCalls.length, 0);
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('etag'), null);
    assert.equal(response.headers.get('cache-control'), 'public, max-age=0, must-revalidate');
    assert.equal(await response.text(), html);
  }
});

test('never calls Radar for non-overview paths or non-GET methods', async () => {
  let radarCalled = false;
  const env = createEnv(() => new Response('ok', { status: 200 }));
  const handler = createWorkerHandler({
    cache: null,
    fetchImpl: async () => {
      radarCalled = true;
      return Response.json({});
    },
    createRewriter: () => createRecordingRewriter(createOverviewElements()),
  });

  const requests = [
    new Request('https://maximtop.dev/'),
    new Request('https://maximtop.dev/extensions/no-more-ago/privacy/'),
    new Request('https://maximtop.dev/missing-page/'),
    new Request('https://maximtop.dev/extensions/hide-upgrade-button/icon.svg'),
    new Request('https://maximtop.dev/styles.css'),
    new Request('https://maximtop.dev/extensions/hide-upgrade-button/', { method: 'HEAD' }),
    new Request('https://maximtop.dev/extensions/hide-upgrade-button/', { method: 'POST' }),
  ];

  for (const request of requests) {
    await handler.fetch(request, env);
  }

  assert.equal(radarCalled, false);
});

test('skips rewriting and returns asset response as-is when overview asset is 404 or non-HTML', async () => {
  for (const assetResponse of [
    new Response('not found', { status: 404, headers: { 'content-type': 'text/html' } }),
    new Response('binary', { status: 200, headers: { 'content-type': 'application/octet-stream' } }),
  ]) {
    let rewriterCalled = false;
    const env = createEnv(() => assetResponse);
    const handler = createWorkerHandler({
      cache: null,
      fetchImpl: async () =>
        Response.json({
          chrome: {
            flakajdfnklpgiefoffmecgbfbckmpcb: { version: '1.4.0', stale: false },
          },
        }),
      createRewriter: () => {
        rewriterCalled = true;
        return createRecordingRewriter(createOverviewElements());
      },
    });

    const response = await handler.fetch(
      new Request('https://maximtop.dev/extensions/hide-upgrade-button/'),
      env,
    );

    assert.equal(rewriterCalled, false);
    assert.equal(response, assetResponse);
  }
});
