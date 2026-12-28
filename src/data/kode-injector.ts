import { contactEmail } from './contact';
import { extensionStoreCatalog, extensionStoreLinks } from './store-links';

const baseUrl = extensionStoreCatalog.kodeInjector.pagePath;

export const kodeInjector = {
  name: 'Kode Injector',
  baseUrl,
  pageUrl: `https://maximtop.dev${baseUrl}`,
  storeUrl: extensionStoreLinks.kodeInjector.chrome.url,
  edgeStoreUrl: extensionStoreLinks.kodeInjector.edge.url,
  firefoxStoreUrl: extensionStoreLinks.kodeInjector.firefox.url,
  githubUrl: 'https://github.com/maximtop/kode-injector',
  issuesUrl: 'https://github.com/maximtop/kode-injector/issues/new',
  releasesUrl: 'https://github.com/maximtop/kode-injector/releases',
  iconUrl: '/extensions/kode-injector/icon.png',
  ogImageUrl: '/extensions/kode-injector/og.png',
  contactEmail,
} as const;

export const kodeInjectorNav = [
  { name: 'Overview', href: kodeInjector.baseUrl, key: 'overview' },
  {
    name: 'How it works',
    href: `${kodeInjector.baseUrl}how-it-works/`,
    key: 'how-it-works',
  },
  { name: 'FAQ', href: `${kodeInjector.baseUrl}faq/`, key: 'faq' },
  {
    name: 'Privacy',
    href: `${kodeInjector.baseUrl}privacy/`,
    key: 'privacy',
  },
  {
    name: 'Support',
    href: `${kodeInjector.baseUrl}support/`,
    key: 'support',
  },
] as const;

export type KodeInjectorPage = (typeof kodeInjectorNav)[number]['key'];
