import { extensionStoreLinks as rawExtensionStoreLinks } from './store-links.mjs';

export interface StoreLink {
  label: string;
  url: string;
}

export interface MultiStoreLinks {
  readonly chrome: StoreLink;
  readonly edge: StoreLink;
  readonly firefox: StoreLink;
}

export interface ChromeOnlyStoreLinks {
  readonly chrome: StoreLink;
}

export interface ExtensionStoreLinks {
  readonly noMoreAgo: MultiStoreLinks;
  readonly splitForHackerNews: MultiStoreLinks;
  readonly hideUpgradeButton: MultiStoreLinks;
  readonly extensionsUpdateTracker: MultiStoreLinks;
  readonly aiAdBlocker: ChromeOnlyStoreLinks;
  readonly kodeInjector: MultiStoreLinks;
  readonly websiteBlocker: MultiStoreLinks;
}

export const extensionStoreLinks: ExtensionStoreLinks = rawExtensionStoreLinks;
