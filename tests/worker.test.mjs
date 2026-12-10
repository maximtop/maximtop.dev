import assert from 'node:assert/strict';
import { test } from 'node:test';
import worker from '../src/worker.mjs';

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

  const input = new Request('https://maximtop.dev/extensions/website-blocker/');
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
