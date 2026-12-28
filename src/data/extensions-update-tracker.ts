import { contactEmail } from './contact';
import { extensionStoreCatalog, extensionStoreLinks } from './store-links';

const baseUrl = extensionStoreCatalog.extensionsUpdateTracker.pagePath;

export const extensionsUpdateTracker = {
  name: 'Extensions Update Tracker',
  baseUrl,
  pageUrl: `https://maximtop.dev${baseUrl}`,
  chromeStoreUrl: extensionStoreLinks.extensionsUpdateTracker.chrome.url,
  edgeStoreUrl: extensionStoreLinks.extensionsUpdateTracker.edge.url,
  firefoxStoreUrl: extensionStoreLinks.extensionsUpdateTracker.firefox.url,
  githubUrl: 'https://github.com/maximtop/extensions-update-tracker',
  issuesUrl: 'https://github.com/maximtop/extensions-update-tracker/issues',
  iconUrl: '/extensions/update-tracker/icon.png',
  ogImageUrl: '/extensions/update-tracker/og.png',
  contactEmail,
} as const;

export const extensionsUpdateTrackerNav = [
  { name: 'Overview', href: extensionsUpdateTracker.baseUrl, key: 'overview' },
  { name: 'How it works', href: `${extensionsUpdateTracker.baseUrl}how-it-works/`, key: 'how-it-works' },
  { name: 'FAQ', href: `${extensionsUpdateTracker.baseUrl}faq/`, key: 'faq' },
  { name: 'Privacy', href: `${extensionsUpdateTracker.baseUrl}privacy/`, key: 'privacy' },
  { name: 'Support', href: `${extensionsUpdateTracker.baseUrl}support/`, key: 'support' },
] as const;

export type ExtensionsUpdateTrackerPage = (typeof extensionsUpdateTrackerNav)[number]['key'];
