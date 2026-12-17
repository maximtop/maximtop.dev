import { extensionStoreCatalog } from '../data/store-links.mjs';

export const EXTRADAR_ORIGIN = 'https://extradar.maximtop.dev';
export const EXTRADAR_STORE_ATTR = 'data-extradar-store';
export const EXTRADAR_LABEL_ATTR = 'data-extradar-label';
export const EXTRADAR_BADGE_ATTR = 'data-extradar-badge';

const CHROMIUM_ID_RE = /^[a-p]{32}$/;
const FIREFOX_SLUG_RE = /^[a-zA-Z0-9][a-zA-Z0-9._-]*$/;
const MAX_VERSION_LENGTH = 32;
const UNSAFE_VERSION_CHAR_RE = /[\u0000-\u001f\u007f<>]/;

function isPlainObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Extracts and validates the store-specific identifier from a store listing URL.
 */
export function extractStoreId(store, rawUrl) {
  const url = new URL(rawUrl);
  const segments = url.pathname.split('/').filter(Boolean);

  if (store === 'chrome' || store === 'edge') {
    const id = segments.at(-1) ?? '';
    if (!CHROMIUM_ID_RE.test(id)) {
      throw new Error(`Invalid ${store} store ID extracted from ${rawUrl}`);
    }
    return id;
  }

  if (store === 'firefox') {
    const addonIndex = segments.indexOf('addon');
    const slug = addonIndex >= 0 ? (segments[addonIndex + 1] ?? '') : '';
    if (!FIREFOX_SLUG_RE.test(slug)) {
      throw new Error(`Invalid firefox slug extracted from ${rawUrl}`);
    }
    return slug;
  }

  throw new Error(`Unsupported store: ${store}`);
}

const extensionsByPath = new Map(
  Object.entries(extensionStoreCatalog).map(([key, entry]) => {
    const stores = {};
    for (const [store, link] of Object.entries(entry.stores)) {
      stores[store] = extractStoreId(store, link.url);
    }
    return [
      entry.pagePath,
      {
        key,
        pagePath: entry.pagePath,
        stores,
      },
    ];
  }),
);

/**
 * Looks up a tracked extension by its exact canonical overview pathname.
 */
export function getExtensionForPath(pathname) {
  return extensionsByPath.get(pathname) ?? null;
}

/**
 * Builds the single Extension Radar `/api/v1/versions` lookup URL for one extension.
 */
export function buildVersionsUrl(extension, origin = EXTRADAR_ORIGIN) {
  const url = new URL('/api/v1/versions', origin);
  for (const [store, storeId] of Object.entries(extension.stores)) {
    url.searchParams.set(store, storeId);
  }
  return url.toString();
}

/**
 * Filters an untrusted `/api/v1/versions` payload down to confirmed non-stale versions.
 */
export function resolveConfirmedVersions(extension, payload) {
  if (!isPlainObject(payload)) {
    return {};
  }

  const confirmed = {};
  for (const [store, storeId] of Object.entries(extension.stores)) {
    const byId = payload[store];
    if (!isPlainObject(byId) || !Object.hasOwn(byId, storeId)) {
      continue;
    }

    const status = byId[storeId];
    if (!isPlainObject(status) || status.stale !== false || typeof status.version !== 'string') {
      continue;
    }

    const version = status.version.trim();
    if (
      version.length === 0 ||
      status.version.length > MAX_VERSION_LENGTH ||
      UNSAFE_VERSION_CHAR_RE.test(status.version)
    ) {
      continue;
    }

    confirmed[store] = version;
  }

  return confirmed;
}

/**
 * Resolves the aria-label and badge text for a store button from confirmed versions.
 */
export function getStoreButtonUpdate(store, label, versions) {
  if (!store) {
    return null;
  }
  const version = versions.get(store);
  if (!version) {
    return null;
  }
  return {
    ariaLabel: label ? `${label}, version ${version}` : null,
    badgeText: `v${version}`,
  };
}
