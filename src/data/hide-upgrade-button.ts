import { contactEmail } from './contact';
import { extensionStoreCatalog, extensionStoreLinks } from './store-links';

const baseUrl = extensionStoreCatalog.hideUpgradeButton.pagePath;

export const hideUpgradeButton = {
  name: 'Hide Upgrade Button',
  fullName: 'Hide Upgrade Button for Gmail, Drive & More',
  summary:
    'Hide the Ask YouTube button next to search and Ask below videos. Hide Upgrade and Ask Gemini in Gmail, Drive and Docs.',
  baseUrl,
  pageUrl: `https://maximtop.dev${baseUrl}`,
  storeUrl: extensionStoreLinks.hideUpgradeButton.chrome.url,
  edgeStoreUrl: extensionStoreLinks.hideUpgradeButton.edge.url,
  firefoxStoreUrl: extensionStoreLinks.hideUpgradeButton.firefox.url,
  githubUrl: 'https://github.com/maximtop/hide-gmail-upgrade-button',
  issuesUrl: 'https://github.com/maximtop/hide-gmail-upgrade-button/issues',
  newIssueUrl: 'https://github.com/maximtop/hide-gmail-upgrade-button/issues/new',
  buttonReportUrl:
    'https://github.com/maximtop/hide-gmail-upgrade-button/issues/new?template=button-came-back.yml',
  privacySourceUrl:
    'https://github.com/maximtop/hide-gmail-upgrade-button/blob/master/PRIVACY.md',
  iconUrl: '/extensions/hide-upgrade-button/icon.svg',
  ogImageUrl: '/extensions/hide-upgrade-button/og.png',
  contactEmail,
} as const;

export const hideUpgradeButtonNav = [
  {
    name: 'Overview',
    href: hideUpgradeButton.baseUrl,
    key: 'overview',
  },
  {
    name: 'Privacy',
    href: `${hideUpgradeButton.baseUrl}privacy/`,
    key: 'privacy',
  },
  {
    name: 'Support',
    href: `${hideUpgradeButton.baseUrl}support/`,
    key: 'support',
  },
] as const;

export type HideUpgradeButtonPage =
  (typeof hideUpgradeButtonNav)[number]['key'];
