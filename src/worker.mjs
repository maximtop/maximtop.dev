import {
  EXTRADAR_BADGE_ATTR,
  EXTRADAR_LABEL_ATTR,
  EXTRADAR_STORE_ATTR,
  buildVersionsUrl,
  getExtensionForPath,
  getStoreButtonUpdate,
  resolveConfirmedVersions,
} from './lib/extradar.mjs';

const CANONICAL_HOST = 'maximtop.dev';
const WWW_HOST = `www.${CANONICAL_HOST}`;
const DEFAULT_TIMEOUT_MS = 1500;
const OVERVIEW_CACHE_CONTROL = 'public, max-age=0, must-revalidate';
const RADAR_CACHE_CONTROL = 'public, max-age=300';

function createOverviewResponse(assetResponse) {
  const headers = new Headers(assetResponse.headers);
  // Drop static ETag so browsers do not revalidate against the unrewritten asset.
  headers.delete('etag');
  headers.set('cache-control', OVERVIEW_CACHE_CONTROL);
  return new Response(assetResponse.body, {
    status: assetResponse.status,
    statusText: assetResponse.statusText,
    headers,
  });
}

function getMediaType(response) {
  return response.headers.get('content-type')?.split(';')[0]?.trim().toLowerCase() ?? '';
}

async function fetchConfirmedVersions(extension, { fetchImpl, cache, timeoutMs, ctx }) {
  const versionsUrl = buildVersionsUrl(extension);
  const cacheKey = new Request(versionsUrl, { method: 'GET' });

  if (cache) {
    try {
      const cached = await cache.match(cacheKey);
      if (cached) {
        const payload = await cached.json();
        return resolveConfirmedVersions(extension, payload);
      }
    } catch (error) {
      console.warn(`Extension Radar cache read failed for ${extension.key}:`, error);
    }
  }

  try {
    const response = await fetchImpl(versionsUrl, {
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (response.status !== 200) {
      await response.body?.cancel();
      console.warn(`Extension Radar returned ${response.status} for ${extension.key}`);
      return {};
    }

    if (getMediaType(response) !== 'application/json') {
      await response.body?.cancel();
      console.warn(`Extension Radar returned non-JSON response for ${extension.key}`);
      return {};
    }

    const payload = await response.json();
    if (cache) {
      const cacheResponse = new Response(JSON.stringify(payload), {
        status: 200,
        headers: {
          'content-type': 'application/json',
          'cache-control': RADAR_CACHE_CONTROL,
        },
      });
      const putPromise = cache.put(cacheKey, cacheResponse).catch((error) => {
        console.warn(`Extension Radar cache write failed for ${extension.key}:`, error);
      });
      if (ctx?.waitUntil) {
        ctx.waitUntil(putPromise);
      } else {
        await putPromise;
      }
    }

    return resolveConfirmedVersions(extension, payload);
  } catch (error) {
    console.warn(`Extension Radar lookup failed for ${extension.key}:`, error);
    return {};
  }
}

export function createWorkerHandler({
  fetchImpl = globalThis.fetch,
  createRewriter = () => new HTMLRewriter(),
  cache = globalThis.caches?.default ?? null,
  timeoutMs = DEFAULT_TIMEOUT_MS,
} = {}) {
  return {
    async fetch(request, env, ctx) {
      const url = new URL(request.url);

      if (url.hostname === WWW_HOST) {
        url.protocol = 'https:';
        url.hostname = CANONICAL_HOST;
        url.port = '';
        return Response.redirect(url.toString(), 301);
      }

      if (request.method !== 'GET') {
        return env.ASSETS.fetch(request);
      }

      const extension = getExtensionForPath(url.pathname);
      if (!extension) {
        return env.ASSETS.fetch(request);
      }

      // Strip conditional headers so ASSETS returns a 200 HTML body rather than a 304 to rewrite.
      const assetHeaders = new Headers(request.headers);
      assetHeaders.delete('if-none-match');
      assetHeaders.delete('if-modified-since');
      const assetRequest = new Request(request, { headers: assetHeaders });

      const [assetResponse, confirmedVersions] = await Promise.all([
        env.ASSETS.fetch(assetRequest),
        fetchConfirmedVersions(extension, { fetchImpl, cache, timeoutMs, ctx }),
      ]);

      if (assetResponse.status !== 200 || getMediaType(assetResponse) !== 'text/html') {
        return assetResponse;
      }

      const versions = new Map(Object.entries(confirmedVersions));
      if (versions.size === 0) {
        return createOverviewResponse(assetResponse);
      }

      const rewriter = createRewriter();
      rewriter.on(`a[${EXTRADAR_STORE_ATTR}]`, {
        element(element) {
          const update = getStoreButtonUpdate(
            element.getAttribute(EXTRADAR_STORE_ATTR),
            element.getAttribute(EXTRADAR_LABEL_ATTR),
            versions,
          );
          if (update?.ariaLabel) {
            element.setAttribute('aria-label', update.ariaLabel);
          }
        },
      });
      rewriter.on(`[${EXTRADAR_BADGE_ATTR}]`, {
        element(element) {
          const update = getStoreButtonUpdate(
            element.getAttribute(EXTRADAR_BADGE_ATTR),
            null,
            versions,
          );
          if (update) {
            element.removeAttribute('hidden');
            element.setInnerContent(update.badgeText, { html: false });
          }
        },
      });

      return rewriter.transform(createOverviewResponse(assetResponse));
    },
  };
}

export default createWorkerHandler();
