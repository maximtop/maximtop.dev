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
const PRIVATE_CACHE_CONTROL = 'private, no-store';

function createOverviewResponse(assetResponse, cacheControl = OVERVIEW_CACHE_CONTROL) {
  const headers = new Headers(assetResponse.headers);
  // Drop static ETag so browsers do not revalidate against the unrewritten asset.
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

function isOwnerResponse(response) {
  // Anonymous lookups can also return 200 during the transition.
  const cacheControl = response.headers.get('cache-control') ?? '';
  const directives = cacheControl.toLowerCase().split(',').map((value) => value.trim());
  return (
    response.status === 200 &&
    response.headers.get('x-extradar-auth') === 'owner' &&
    directives.includes('private') &&
    directives.includes('no-store') &&
    !directives.includes('public') &&
    getMediaType(response) === 'application/json'
  );
}

async function fetchConfirmedVersions(extension, apiKey, { fetchImpl, timeoutMs }) {
  const page = extension.key;
  if (!apiKey) {
    console.warn({ page, auth: 'missing-key' });
    return {};
  }

  try {
    const response = await fetchImpl(buildVersionsUrl(extension), {
      headers: { Authorization: `Bearer ${apiKey}` },
      cache: 'no-store',
      redirect: 'manual',
      signal: AbortSignal.timeout(timeoutMs),
    });

    const { status } = response;
    if (!isOwnerResponse(response)) {
      await response.body?.cancel();
      console.warn({ page, status, auth: 'unconfirmed' });
      return {};
    }

    const versions = resolveConfirmedVersions(extension, await response.json());
    console.info({ page, status, auth: 'owner' });
    return versions;
  } catch {
    // Fetch and JSON errors can include request or response data.
    console.warn({ page, auth: 'lookup-failed' });
    return {};
  }
}

export function createWorkerHandler({
  fetchImpl = globalThis.fetch,
  createRewriter = () => new HTMLRewriter(),
  timeoutMs = DEFAULT_TIMEOUT_MS,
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

      // Strip conditional headers so ASSETS returns a 200 HTML body rather than a 304 to rewrite.
      const assetHeaders = new Headers(request.headers);
      assetHeaders.delete('if-none-match');
      assetHeaders.delete('if-modified-since');
      const assetRequest = new Request(request, { headers: assetHeaders });

      const [assetResponse, confirmedVersions] = await Promise.all([
        env.ASSETS.fetch(assetRequest),
        fetchConfirmedVersions(extension, env.EXTRADAR_API_KEY, { fetchImpl, timeoutMs }),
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

      return rewriter.transform(createOverviewResponse(assetResponse, PRIVATE_CACHE_CONTROL));
    },
  };
}

export default createWorkerHandler();
