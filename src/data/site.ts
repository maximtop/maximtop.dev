// The product icons, cut to the edges of the drawing so that they line up: `sharp(icon).trim()`
// makes an `icon-trimmed.png` from the product's `icon.png`, only the Update Tracker one is kept
// a pixel wider. The Hide Upgrade Button icon has no empty edges.
import aiAdBlockerIcon from '../assets/extensions/ai-adblocker/icon-trimmed.png';
import kodeInjectorIcon from '../assets/extensions/kode-injector/icon-trimmed.png';
import noMoreAgoIcon from '../assets/extensions/no-more-ago/icon-trimmed.png';
import splitForHackerNewsIcon from '../assets/extensions/split-for-hacker-news/icon-trimmed.png';
import updateTrackerIcon from '../assets/extensions/update-tracker/icon-trimmed.png';
import websiteBlockerIcon from '../assets/extensions/website-blocker/icon-trimmed.png';
import { hideUpgradeButton } from './hide-upgrade-button';
import { extensionStoreCatalog, extensionStoreLinks } from './store-links';

const email = 'me@maximtop.dev';
const githubUrl = 'https://github.com/maximtop';

export const site = {
  name: 'Maxim Topciu',
  title: 'Maxim Topciu — Browser Extensions Team Lead',
  tagline: 'I build browser extensions',
  description:
    'Team lead of the browser extensions team at AdGuard. I build ad blockers and developer tools used by more than 30 million people.',
  email,
  githubUrl,
  bio: [
    'I lead the browser extensions development team at AdGuard, where we build the AdGuard Browser Extension — an open-source ad blocker trusted by 30+ million users across Chrome, Firefox, Edge, and Opera — 16 million on Chrome alone.',
    'Outside of work I ship my own extensions: small, focused tools that solve everyday problems — from tracking extension updates to experimenting with AI-powered ad blocking.',
  ],
  work: {
    name: 'AdGuard Browser Extension',
    description:
      'Open-source ad blocker for all major browsers. I lead the team behind it.',
    url: 'https://github.com/AdguardTeam/AdguardBrowserExtension',
    users: '30M+',
  },
  projects: [
    {
      name: 'No More Ago',
      badge: 'New',
      description: 'Replace trusted relative timestamps with exact dates.',
      url: extensionStoreCatalog.noMoreAgo.pagePath,
      icon: noMoreAgoIcon,
      storeLinks: Object.values(extensionStoreLinks.noMoreAgo),
    },
    {
      name: 'Split for Hacker News',
      badge: 'New',
      description: 'Find exact Hacker News discussions and read them beside the article.',
      url: extensionStoreCatalog.splitForHackerNews.pagePath,
      icon: splitForHackerNewsIcon,
      storeLinks: Object.values(extensionStoreLinks.splitForHackerNews),
    },
    {
      name: hideUpgradeButton.name,
      badge: 'New',
      description: hideUpgradeButton.summary,
      url: hideUpgradeButton.baseUrl,
      icon: hideUpgradeButton.iconUrl,
      storeLinks: Object.values(extensionStoreLinks.hideUpgradeButton),
    },
    {
      name: 'Extensions Update Tracker',
      description: 'Track browser extension updates and review local version history.',
      url: extensionStoreCatalog.extensionsUpdateTracker.pagePath,
      icon: updateTrackerIcon,
      storeLinks: Object.values(extensionStoreLinks.extensionsUpdateTracker),
    },
    {
      name: 'AI AdBlocker',
      badge: 'Experimental',
      description: 'Experiment with AI rules that blur selected ads and unwanted content.',
      url: extensionStoreCatalog.aiAdBlocker.pagePath,
      icon: aiAdBlockerIcon,
      storeLinks: Object.values(extensionStoreLinks.aiAdBlocker),
    },
    {
      name: 'Kode Injector',
      description: 'Inject JavaScript and CSS from local files into websites.',
      url: extensionStoreCatalog.kodeInjector.pagePath,
      icon: kodeInjectorIcon,
      storeLinks: Object.values(extensionStoreLinks.kodeInjector),
    },
    {
      name: 'Website Blocker: MT',
      description: 'Stay focused by blocking distracting websites.',
      url: extensionStoreCatalog.websiteBlocker.pagePath,
      icon: websiteBlockerIcon,
      storeLinks: Object.values(extensionStoreLinks.websiteBlocker),
    },
  ],
  links: [
    { name: 'GitHub', url: githubUrl },
    { name: 'X', url: 'https://x.com/maximtop' },
    { name: 'LinkedIn', url: 'https://www.linkedin.com/in/maximtop/' },
    { name: email, url: `mailto:${email}` },
  ],
} as const;
