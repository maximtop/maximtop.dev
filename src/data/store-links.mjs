const STORE_LABELS = /** @type {const} */ ({
  chrome: 'Chrome',
  edge: 'Edge',
  firefox: 'Firefox',
});

/**
 * @template {keyof typeof STORE_LABELS} K
 * @param {K} store
 * @param {string} url
 * @returns {{ label: (typeof STORE_LABELS)[K]; url: string }}
 */
function storeLink(store, url) {
  return { label: STORE_LABELS[store], url };
}

export const extensionStoreCatalog = {
  noMoreAgo: {
    pagePath: '/extensions/no-more-ago/',
    stores: {
      chrome: storeLink(
        'chrome',
        'https://chromewebstore.google.com/detail/no-more-ago/pcaimklimkjljhmbfkhidealekkiopbd',
      ),
      edge: storeLink(
        'edge',
        'https://microsoftedge.microsoft.com/addons/detail/mpgekpchclaplfofhpbnpmbcnafkkjne',
      ),
      firefox: storeLink(
        'firefox',
        'https://addons.mozilla.org/en-US/firefox/addon/no-more-ago/',
      ),
    },
  },
  splitForHackerNews: {
    pagePath: '/extensions/split-for-hacker-news/',
    stores: {
      chrome: storeLink(
        'chrome',
        'https://chromewebstore.google.com/detail/split-for-hacker-news/jmocibcalpebojmljmhlkeackggnkhfm',
      ),
      edge: storeLink(
        'edge',
        'https://microsoftedge.microsoft.com/addons/detail/bofpcafdmcaidmhbcnndgeagmcjhmboa',
      ),
      firefox: storeLink(
        'firefox',
        'https://addons.mozilla.org/en-US/firefox/addon/split-for-hacker-news/',
      ),
    },
  },
  hideUpgradeButton: {
    pagePath: '/extensions/hide-upgrade-button/',
    stores: {
      chrome: storeLink(
        'chrome',
        'https://chromewebstore.google.com/detail/hide-upgrade-button-for-g/flakajdfnklpgiefoffmecgbfbckmpcb',
      ),
      edge: storeLink(
        'edge',
        'https://microsoftedge.microsoft.com/addons/detail/oifpjlhikjiifjlcihandpghdiechhik',
      ),
      firefox: storeLink(
        'firefox',
        'https://addons.mozilla.org/en-US/firefox/addon/hide-upgrade-gmail-drive-docs/',
      ),
    },
  },
  extensionsUpdateTracker: {
    pagePath: '/extensions/update-tracker/',
    stores: {
      chrome: storeLink(
        'chrome',
        'https://chromewebstore.google.com/detail/cdgepknigaiclfdmjckaknepgcighbnh',
      ),
      edge: storeLink(
        'edge',
        'https://microsoftedge.microsoft.com/addons/detail/mcblolcgepoahkfedfkjohdgnpgbfnpf',
      ),
      firefox: storeLink(
        'firefox',
        'https://addons.mozilla.org/en-US/firefox/addon/extensions-update-tracker/',
      ),
    },
  },
  aiAdBlocker: {
    pagePath: '/extensions/ai-adblocker/',
    stores: {
      chrome: storeLink(
        'chrome',
        'https://chromewebstore.google.com/detail/icmfnmnifkggchbpaikgbpoenjgkkofb',
      ),
    },
  },
  kodeInjector: {
    pagePath: '/extensions/kode-injector/',
    stores: {
      chrome: storeLink(
        'chrome',
        'https://chromewebstore.google.com/detail/kode-injector/fgdehkdkmaiedleekbjpfoicpmodbicg',
      ),
      edge: storeLink(
        'edge',
        'https://microsoftedge.microsoft.com/addons/detail/kode-injector/allgihdbdjaficgacdildgfdcnnkjmjp',
      ),
      firefox: storeLink(
        'firefox',
        'https://addons.mozilla.org/en-US/firefox/addon/kode-injector/',
      ),
    },
  },
  websiteBlocker: {
    pagePath: '/extensions/website-blocker/',
    stores: {
      chrome: storeLink(
        'chrome',
        'https://chromewebstore.google.com/detail/website-blocker-by-mt/enffllmgjpgoifnfeljkfhpedcadnpbj',
      ),
      edge: storeLink(
        'edge',
        'https://microsoftedge.microsoft.com/addons/detail/ihcdcnlbngigimopaainepmmhlgljikc',
      ),
      firefox: storeLink(
        'firefox',
        'https://addons.mozilla.org/en-US/firefox/addon/website-blocker-mt/',
      ),
    },
  },
};

export const extensionStoreLinks = {
  noMoreAgo: extensionStoreCatalog.noMoreAgo.stores,
  splitForHackerNews: extensionStoreCatalog.splitForHackerNews.stores,
  hideUpgradeButton: extensionStoreCatalog.hideUpgradeButton.stores,
  extensionsUpdateTracker: extensionStoreCatalog.extensionsUpdateTracker.stores,
  aiAdBlocker: extensionStoreCatalog.aiAdBlocker.stores,
  kodeInjector: extensionStoreCatalog.kodeInjector.stores,
  websiteBlocker: extensionStoreCatalog.websiteBlocker.stores,
};
