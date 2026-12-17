import assert from 'node:assert/strict';
import { test } from 'node:test';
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

const SAMPLE_OVERVIEW_HTML = `<!doctype html>
<html>
<body>
  <section id="hero">
    <a href="https://chromewebstore.google.com/detail/hide-upgrade-button-for-g/flakajdfnklpgiefoffmecgbfbckmpcb" data-extradar-store="chrome" data-extradar-label="Install from Chrome Web Store"><span>Install from Chrome Web Store</span><span data-extradar-badge="chrome" hidden class="badge"></span><span>↗</span></a>
    <a href="https://addons.mozilla.org/en-US/firefox/addon/hide-upgrade-gmail-drive-docs/" data-extradar-store="firefox" data-extradar-label="Install from Firefox Add-ons"><span>Install from Firefox Add-ons</span><span data-extradar-badge="firefox" hidden class="badge"></span><span>↗</span></a>
    <a href="https://microsoftedge.microsoft.com/addons/detail/oifpjlhikjiifjlcihandpghdiechhik" data-extradar-store="edge" data-extradar-label="Install from Microsoft Edge Add-ons"><span>Install from Microsoft Edge Add-ons</span><span data-extradar-badge="edge" hidden class="badge"></span><span>↗</span></a>
  </section>
  <section id="bottom">
    <a href="https://chromewebstore.google.com/detail/hide-upgrade-button-for-g/flakajdfnklpgiefoffmecgbfbckmpcb" data-extradar-store="chrome" data-extradar-label="Install from Chrome Web Store"><span>Install from Chrome Web Store</span><span data-extradar-badge="chrome" hidden class="badge"></span><span>↗</span></a>
    <a href="https://microsoftedge.microsoft.com/addons/detail/oifpjlhikjiifjlcihandpghdiechhik" data-extradar-store="edge" data-extradar-label="Install from Microsoft Edge Add-ons"><span>Install from Microsoft Edge Add-ons</span><span data-extradar-badge="edge" hidden class="badge"></span><span>↗</span></a>
  </section>
</body>
</html>`;

function createMockRewriter({ throwOnCreate = false } = {}) {
  if (throwOnCreate) {
    throw new Error('rewriter init failed');
  }

  const handlers = new Map();

  function parseAttrs(raw) {
    const attrs = new Map();
    const re = /([a-zA-Z0-9:-]+)(?:="([^"]*)")?/g;
    let match;
    while ((match = re.exec(raw)) !== null) {
      attrs.set(match[1], match[2] ?? '');
    }
    return attrs;
  }

  function formatAttrs(attrs) {
    const parts = [];
    for (const [key, value] of attrs.entries()) {
      parts.push(value === '' ? key : `${key}="${value}"`);
    }
    return parts.length > 0 ? ` ${parts.join(' ')}` : '';
  }

  function escapeHtml(text) {
    return text
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;');
  }

  return {
    on(selector, handler) {
      handlers.set(selector, handler);
      return this;
    },
    transform(response) {
      const transformPromise = response.text().then((html) => {
        let output = html;

        const anchorHandler = handlers.get('a[data-extradar-store]');
        if (anchorHandler) {
          output = output.replace(/<a\b([^>]*\bdata-extradar-store="[^"]*"[^>]*)>/g, (full, rawAttrs) => {
            const attrs = parseAttrs(rawAttrs);
            anchorHandler.element({
              getAttribute: (name) => attrs.get(name) ?? null,
              setAttribute: (name, value) => attrs.set(name, String(value)),
              removeAttribute: (name) => attrs.delete(name),
              setInnerContent: () => {
                throw new Error('unexpected inner content mutation on anchor');
              },
            });
            return `<a${formatAttrs(attrs)}>`;
          });
        }

        const badgeHandler = handlers.get('[data-extradar-badge]');
        if (badgeHandler) {
          output = output.replace(
            /<span\b([^>]*\bdata-extradar-badge="[^"]*"[^>]*)>([^<]*)<\/span>/g,
            (full, rawAttrs, innerText) => {
              const attrs = parseAttrs(rawAttrs);
              let nextInner = innerText;
              badgeHandler.element({
                getAttribute: (name) => attrs.get(name) ?? null,
                setAttribute: (name, value) => attrs.set(name, String(value)),
                removeAttribute: (name) => attrs.delete(name),
                setInnerContent: (content, options) => {
                  assert.deepEqual(options, { html: false });
                  nextInner = escapeHtml(String(content));
                },
              });
              return `<span${formatAttrs(attrs)}>${nextInner}</span>`;
            },
          );
        }

        return output;
      });

      const headers = new Headers(response.headers);
      return new Response(
        new ReadableStream({
          async start(controller) {
            const text = await transformPromise;
            controller.enqueue(new TextEncoder().encode(text));
            controller.close();
          },
        }),
        { status: response.status, statusText: response.statusText, headers },
      );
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

test('fetches Radar once in parallel, strips conditional headers, and rewrites hero and bottom buttons', async () => {
  const radarCalls = [];
  let assetRequestHeaders;
  let assetFetchStarted = false;
  let radarFetchStartedDuringAssetFetch = false;

  const env = createEnv(async (request) => {
    assetFetchStarted = true;
    assetRequestHeaders = request.headers;
    await Promise.resolve();
    radarFetchStartedDuringAssetFetch = radarCalls.length === 1;
    return new Response(SAMPLE_OVERVIEW_HTML, {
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
    createRewriter: () => createMockRewriter(),
  });

  const response = await handler.fetch(
    new Request('https://maximtop.dev/extensions/hide-upgrade-button/', {
      headers: {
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
  assert.deepEqual(radarCalls[0].init.cf, {
    cacheTtlByStatus: { '200-299': 300, '400-599': 0 },
  });
  assert.ok(radarCalls[0].init.signal instanceof AbortSignal);

  assert.equal(assetRequestHeaders.get('if-none-match'), null);
  assert.equal(assetRequestHeaders.get('if-modified-since'), null);
  assert.equal(assetRequestHeaders.get('accept'), 'text/html');

  assert.equal(response.status, 200);
  assert.equal(response.headers.get('etag'), null);
  assert.equal(response.headers.get('cache-control'), 'public, max-age=300');

  const body = await response.text();
  assert.equal(
    body.match(/aria-label="Install from Chrome Web Store, version 1\.4\.0"/g)?.length,
    2,
  );
  assert.equal(
    body.match(/aria-label="Install from Microsoft Edge Add-ons, version 1\.3\.2\.0"/g)?.length,
    2,
  );
  assert.equal(
    body.match(/aria-label="Install from Firefox Add-ons, version 1\.4\.0"/g)?.length,
    1,
  );
  assert.equal(
    body.match(/<span data-extradar-badge="chrome" class="badge">v1\.4\.0<\/span>/g)?.length,
    2,
  );
  assert.equal(
    body.match(/<span data-extradar-badge="edge" class="badge">v1\.3\.2\.0<\/span>/g)?.length,
    2,
  );
  assert.equal(
    body.match(/<span data-extradar-badge="firefox" class="badge">v1\.4\.0<\/span>/g)?.length,
    1,
  );
  assert.equal(body.includes(' hidden'), false);
});

test('rewrites only confirmed stores and leaves stale or null stores hidden', async () => {
  const env = createEnv(() => new Response(SAMPLE_OVERVIEW_HTML, {
    status: 200,
    headers: { 'content-type': 'text/html; charset=utf-8', etag: '"static-v1"' },
  }));

  const handler = createWorkerHandler({
    fetchImpl: async () => Response.json({
      chrome: {
        flakajdfnklpgiefoffmecgbfbckmpcb: { version: '1.4.0', checkedAt: '2026-12-17T08:57:47.254Z', stale: false },
      },
      edge: {
        oifpjlhikjiifjlcihandpghdiechhik: { version: '1.3.2.0', checkedAt: '2026-12-17T07:00:00.000Z', stale: true },
      },
      firefox: {
        'hide-upgrade-gmail-drive-docs': { version: null, checkedAt: null, stale: true },
      },
    }),
    createRewriter: () => createMockRewriter(),
  });

  const response = await handler.fetch(
    new Request('https://maximtop.dev/extensions/hide-upgrade-button/'),
    env,
  );

  const body = await response.text();
  assert.match(body, /aria-label="Install from Chrome Web Store, version 1\.4\.0"/);
  assert.match(body, /<span data-extradar-badge="chrome" class="badge">v1\.4\.0<\/span>/);
  assert.doesNotMatch(body, /Install from Microsoft Edge Add-ons, version/);
  assert.doesNotMatch(body, /Install from Firefox Add-ons, version/);
  assert.match(body, /<span data-extradar-badge="edge" hidden class="badge"><\/span>/);
  assert.match(body, /<span data-extradar-badge="firefox" hidden class="badge"><\/span>/);
});

test('skips HTMLRewriter on valid empty or all-stale response and sets 300s cache without ETag', async () => {
  for (const payload of [{}, {
    chrome: { flakajdfnklpgiefoffmecgbfbckmpcb: { version: '1.4.0', stale: true } },
  }]) {
    let rewriterCalled = false;
    const env = createEnv(() => new Response(SAMPLE_OVERVIEW_HTML, {
      status: 200,
      headers: { 'content-type': 'text/html; charset=utf-8', etag: '"static-v1"' },
    }));

    const handler = createWorkerHandler({
      fetchImpl: async () => Response.json(payload),
      createRewriter: () => {
        rewriterCalled = true;
        return createMockRewriter();
      },
    });

    const response = await handler.fetch(
      new Request('https://maximtop.dev/extensions/hide-upgrade-button/'),
      env,
    );

    assert.equal(rewriterCalled, false);
    assert.equal(response.headers.get('etag'), null);
    assert.equal(response.headers.get('cache-control'), 'public, max-age=300');
    assert.equal(await response.text(), SAMPLE_OVERVIEW_HTML);
  }
});

test('fails open with untouched HTML and 60s cache on Radar timeout, errors, bad payloads, or rewriter failure', async () => {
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

  for (const fetchImpl of failureCases) {
    let rewriterCalled = false;
    const env = createEnv(() => new Response(SAMPLE_OVERVIEW_HTML, {
      status: 200,
      headers: { 'content-type': 'text/html; charset=utf-8', etag: '"static-v1"' },
    }));
    const handler = createWorkerHandler({
      fetchImpl,
      createRewriter: () => {
        rewriterCalled = true;
        return createMockRewriter();
      },
    });

    const response = await handler.fetch(
      new Request('https://maximtop.dev/extensions/hide-upgrade-button/'),
      env,
    );

    assert.equal(rewriterCalled, false);
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('etag'), null);
    assert.equal(response.headers.get('cache-control'), 'public, max-age=60');
    assert.equal(await response.text(), SAMPLE_OVERVIEW_HTML);
  }

  const rewriterFailureEnv = createEnv(() => new Response(SAMPLE_OVERVIEW_HTML, {
    status: 200,
    headers: { 'content-type': 'text/html; charset=utf-8', etag: '"static-v1"' },
  }));
  const rewriterFailureHandler = createWorkerHandler({
    fetchImpl: async () => Response.json({
      chrome: {
        flakajdfnklpgiefoffmecgbfbckmpcb: { version: '1.4.0', stale: false },
      },
    }),
    createRewriter: () => createMockRewriter({ throwOnCreate: true }),
  });

  const rewriterFailureResponse = await rewriterFailureHandler.fetch(
    new Request('https://maximtop.dev/extensions/hide-upgrade-button/'),
    rewriterFailureEnv,
  );
  assert.equal(rewriterFailureResponse.status, 200);
  assert.equal(rewriterFailureResponse.headers.get('etag'), null);
  assert.equal(rewriterFailureResponse.headers.get('cache-control'), 'public, max-age=60');
  assert.equal(await rewriterFailureResponse.text(), SAMPLE_OVERVIEW_HTML);
});

test('never calls Radar for non-overview paths or non-GET methods', async () => {
  let radarCalled = false;
  const env = createEnv(() => new Response('ok', { status: 200 }));
  const handler = createWorkerHandler({
    fetchImpl: async () => {
      radarCalled = true;
      return Response.json({});
    },
    createRewriter: () => createMockRewriter(),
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
      fetchImpl: async () => Response.json({
        chrome: {
          flakajdfnklpgiefoffmecgbfbckmpcb: { version: '1.4.0', stale: false },
        },
      }),
      createRewriter: () => {
        rewriterCalled = true;
        return createMockRewriter();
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
