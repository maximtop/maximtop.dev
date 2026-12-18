import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  EXTRADAR_BADGE_ATTR,
  EXTRADAR_LABEL_ATTR,
  EXTRADAR_STORE_ATTR,
} from '../src/lib/extradar.mjs';
import worker, { createWorkerHandler } from '../src/worker.mjs';

const fakeKey = 'a1'.repeat(32);
const ownerHeaders = {
  'X-Extradar-Auth': 'owner',
  'Cache-Control': 'private, no-store',
};

function ownerResponse(payload) {
  return Response.json(payload, { headers: ownerHeaders });
}

function createEnv(onFetch) {
  return {
    EXTRADAR_API_KEY: fakeKey,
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

test('authenticates one parallel lookup and rewrites only the requested store buttons', async (t) => {
  const info = t.mock.method(console, 'info', () => {});
  const radarCalls = [];
  let assetRequestHeaders;
  let assetFetchStarted = false;
  let radarFetchStartedDuringAssetFetch = false;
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
    fetchImpl: async (url, init) => {
      assert.equal(assetFetchStarted, true);
      radarCalls.push({ url: String(url), init });
      return ownerResponse({
        chrome: {
          pcaimklimkjljhmbfkhidealekkiopbd: { version: '9.9', stale: false },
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

  const response = await handler.fetch(
    new Request('https://maximtop.dev/extensions/hide-upgrade-button/?chrome=untrusted', {
      headers: {
        authorization: 'Bearer visitor',
        cookie: 'session=visitor',
        'if-none-match': '"static-v1"',
        'if-modified-since': 'Wed, 16 Dec 2026 00:00:00 GMT',
        accept: 'text/html',
      },
    }),
    env,
  );

  assert.equal(radarFetchStartedDuringAssetFetch, true);
  assert.equal(radarCalls.length, 1);
  assert.equal(
    radarCalls[0].url,
    'https://extradar.maximtop.dev/api/v1/versions?chrome=flakajdfnklpgiefoffmecgbfbckmpcb&edge=oifpjlhikjiifjlcihandpghdiechhik&firefox=hide-upgrade-gmail-drive-docs',
  );
  const { init } = radarCalls[0];
  assert.ok(init.signal instanceof AbortSignal);
  assert.deepEqual([...new Headers(init.headers)], [['authorization', `Bearer ${fakeKey}`]]);
  assert.equal(init.redirect, 'manual');
  assert.equal(init.cache, 'no-store');
  assert.equal(assetRequestHeaders.get('authorization'), 'Bearer visitor');
  assert.deepEqual(info.mock.calls.map((call) => call.arguments), [
    [{ page: 'hideUpgradeButton', status: 200, auth: 'owner' }],
  ]);

  assert.equal(assetRequestHeaders.get('if-none-match'), null);
  assert.equal(assetRequestHeaders.get('if-modified-since'), null);
  assert.equal(assetRequestHeaders.get('accept'), 'text/html');

  assert.equal(response.status, 200);
  assert.equal(response.headers.get('etag'), null);
  assert.equal(response.headers.get('cache-control'), 'private, no-store');
  assert.equal(response.headers.has('x-extradar-auth'), false);
  assert.equal(JSON.stringify([...response.headers]).includes(fakeKey), false);
  assert.equal(await response.text(), '<html>overview</html>');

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
});

test('rechecks the same page after key rotation and drops previously visible versions on denial', async () => {
  const requests = [];
  const env = createOverviewEnv();
  const request = new Request('https://maximtop.dev/extensions/hide-upgrade-button/');
  const handler = createWorkerHandler({
    fetchImpl: async (url, init) => {
      requests.push(new Headers(init.headers).get('authorization'));
      if (requests.length === 1) {
        return ownerResponse({
          chrome: { flakajdfnklpgiefoffmecgbfbckmpcb: { version: '1.4.0', stale: false } },
        });
      }
      return new Response(null, { status: 403 });
    },
    createRewriter: () => createRecordingRewriter(createOverviewElements()),
  });

  const first = await handler.fetch(request, env);
  assert.equal(first.headers.get('cache-control'), 'private, no-store');
  env.EXTRADAR_API_KEY = 'b2'.repeat(32);
  const second = await handler.fetch(request, env);
  assert.deepEqual(requests, [`Bearer ${fakeKey}`, `Bearer ${env.EXTRADAR_API_KEY}`]);
  assert.equal(second.headers.get('cache-control'), 'public, max-age=0, must-revalidate');
});

test('rewrites only confirmed stores and leaves stale or null stores hidden', async () => {
  const elements = createOverviewElements();
  const handler = createWorkerHandler({
    fetchImpl: async () =>
      ownerResponse({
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
      fetchImpl: async () => ownerResponse(payload),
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

test('leaves links intact without contacting Radar when the secret is missing', async (t) => {
  const html = '<a href="https://example.com/store">Install</a>';
  const env = createOverviewEnv(html);
  delete env.EXTRADAR_API_KEY;
  const fetchImpl = t.mock.fn();
  const handler = createWorkerHandler({ fetchImpl });
  const response = await handler.fetch(new Request('https://maximtop.dev/extensions/no-more-ago/'), env);
  assert.equal(fetchImpl.mock.callCount(), 0);
  assert.equal(await response.text(), html);
});

test('keeps static links without retrying anonymously or leaking error details', async (t) => {
  const warn = t.mock.method(console, 'warn', () => {});
  const payload = {
    chrome: { flakajdfnklpgiefoffmecgbfbckmpcb: { version: '1.4.0', stale: false } },
  };
  const failureCases = [
    async () => { throw new DOMException('Timed out', 'TimeoutError'); },
    async () => { throw new TypeError(`Failed request with Bearer ${fakeKey}`); },
    async () => Response.redirect('https://example.com/', 302),
    ...[401, 403, 500].map((status) => async () => Response.json(payload, { status, headers: ownerHeaders })),
    async () => Response.json(payload, { headers: { 'Cache-Control': 'private, no-store' } }),
    async () => Response.json(payload, { headers: { ...ownerHeaders, 'X-Extradar-Auth': fakeKey } }),
    ...['public, max-age=300', 'private', 'no-store', 'public, private, no-store'].map(
      (value) => async () => Response.json(payload, { headers: { ...ownerHeaders, 'Cache-Control': value } }),
    ),
    async () => new Response(JSON.stringify(payload), { headers: ownerHeaders }),
    async () => new Response(fakeKey, { headers: { ...ownerHeaders, 'content-type': 'application/json' } }),
  ];

  const html = '<a href="https://example.com/store" aria-label="Install">Install</a>';
  for (const failure of failureCases) {
    const fetchImpl = t.mock.fn(failure);
    const createRewriter = t.mock.fn();
    const handler = createWorkerHandler({ fetchImpl, createRewriter });
    const response = await handler.fetch(
      new Request('https://maximtop.dev/extensions/hide-upgrade-button/'),
      createOverviewEnv(html),
    );

    assert.equal(fetchImpl.mock.callCount(), 1);
    assert.equal(createRewriter.mock.callCount(), 0);
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('etag'), null);
    assert.equal(response.headers.get('cache-control'), 'public, max-age=0, must-revalidate');
    assert.equal(await response.text(), html);
  }
  assert.equal(warn.mock.callCount(), failureCases.length);
  for (const { arguments: args } of warn.mock.calls) {
    assert.equal(JSON.stringify(args).includes(fakeKey), false);
    assert.equal(args.some((arg) => arg instanceof Error), false);
  }
});

test('never calls Radar for non-overview paths or non-GET methods', async () => {
  let radarCalled = false;
  const env = createEnv(() => new Response('ok', { status: 200 }));
  const handler = createWorkerHandler({
    fetchImpl: async () => {
      radarCalled = true;
      return ownerResponse({});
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
      fetchImpl: async () =>
        ownerResponse({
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
