import {
  EXTRADAR_ORIGIN,
  buildVersionsUrl,
  getExtensionForPath,
  resolveConfirmedVersions,
} from './lib/extradar.mjs';

const CANONICAL_HOST = 'maximtop.dev';
const WWW_HOST = `www.${CANONICAL_HOST}`;
const DEFAULT_TIMEOUT_MS = 1500;
const OVERVIEW_CACHE_CONTROL = 'public, max-age=300';
const FALLBACK_CACHE_CONTROL = 'public, max-age=60';
const RADAR_FETCH_CACHE = {
  cacheTtlByStatus: {
    '200-299': 300,
    '400-599': 0,
  },
};

function createOverviewResponse(assetResponse, cacheControl) {
  const headers = new Headers(assetResponse.headers);
  headers.delete('etag');
  headers.set('cache-control', cacheControl);
  return new Response(assetResponse.body, {
    status: assetResponse.status,
    statusText: assetResponse.statusText,
    headers,
  });
}

function getMediaType(response) {
  return response.headers.get('content-type')?.split(';')[0]?.trim().toLowerCase() ?? '';
}

async function fetchConfirmedVersions(extension, { fetchImpl, timeoutMs, extradarOrigin }) {
  const versionsUrl = buildVersionsUrl(extension, extradarOrigin);

  try {
    const init = { cf: RADAR_FETCH_CACHE };
    if (timeoutMs > 0) {
      init.signal = AbortSignal.timeout(timeoutMs);
    }

    const response = await fetchImpl(versionsUrl, init);
    if (response.status !== 200) {
      console.warn(`Extension Radar returned ${response.status} for ${extension.key}`);
      return { confirmedVersions: {}, ok: false };
    }

    if (getMediaType(response) !== 'application/json') {
      console.warn(`Extension Radar returned non-JSON response for ${extension.key}`);
      return { confirmedVersions: {}, ok: false };
    }

    const payload = await response.json();
    return {
      confirmedVersions: resolveConfirmedVersions(extension, payload),
      ok: true,
    };
  } catch (error) {
    console.warn(`Extension Radar lookup failed for ${extension.key}:`, error);
    return { confirmedVersions: {}, ok: false };
  }
}

export function createWorkerHandler({
  fetchImpl = globalThis.fetch,
  createRewriter = () => new HTMLRewriter(),
  timeoutMs = DEFAULT_TIMEOUT_MS,
  extradarOrigin = EXTRADAR_ORIGIN,
} = {}) {
  return {
    async fetch(request, env) {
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

      const assetHeaders = new Headers(request.headers);
      assetHeaders.delete('if-none-match');
      assetHeaders.delete('if-modified-since');
      const assetRequest = new Request(request, { headers: assetHeaders });

      const [assetResponse, radarResult] = await Promise.all([
        env.ASSETS.fetch(assetRequest),
        fetchConfirmedVersions(extension, { fetchImpl, timeoutMs, extradarOrigin }),
      ]);

      if (assetResponse.status !== 200 || getMediaType(assetResponse) !== 'text/html') {
        return assetResponse;
      }

      const { confirmedVersions, ok } = radarResult;
      if (Object.keys(confirmedVersions).length === 0) {
        return createOverviewResponse(
          assetResponse,
          ok ? OVERVIEW_CACHE_CONTROL : FALLBACK_CACHE_CONTROL,
        );
      }

      try {
        const rewriter = createRewriter();
        rewriter.on('a[data-extradar-store]', {
          element(element) {
            const store = element.getAttribute('data-extradar-store');
            const label = element.getAttribute('data-extradar-label');
            const version = store && Object.hasOwn(confirmedVersions, store)
              ? confirmedVersions[store]
              : undefined;
            if (version && label) {
              element.setAttribute('aria-label', `${label}, version ${version}`);
            }
          },
        });
        rewriter.on('[data-extradar-badge]', {
          element(element) {
            const store = element.getAttribute('data-extradar-badge');
            const version = store && Object.hasOwn(confirmedVersions, store)
              ? confirmedVersions[store]
              : undefined;
            if (version) {
              element.removeAttribute('hidden');
              element.setInnerContent(`v${version}`, { html: false });
            }
          },
        });

        return rewriter.transform(createOverviewResponse(assetResponse, OVERVIEW_CACHE_CONTROL));
      } catch (error) {
        console.warn(`HTMLRewriter failed for ${extension.key}:`, error);
        return createOverviewResponse(assetResponse, FALLBACK_CACHE_CONTROL);
      }
    },
  };
}

export default createWorkerHandler();
