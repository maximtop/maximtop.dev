function freezeCatalog(catalog) {
  for (const entry of Object.values(catalog)) {
    for (const link of Object.values(entry.stores)) {
      Object.freeze(link);
    }
    Object.freeze(entry.stores);
    Object.freeze(entry);
  }
  return Object.freeze(catalog);
}

export const extensionStoreCatalog = freezeCatalog({
  noMoreAgo: {
    pagePath: '/extensions/no-more-ago/',
    stores: {
      chrome: {
        label: 'Chrome',
        url: 'https://chromewebstore.google.com/detail/no-more-ago/pcaimklimkjljhmbfkhidealekkiopbd',
      },
      edge: {
        label: 'Edge',
        url: 'https://microsoftedge.microsoft.com/addons/detail/mpgekpchclaplfofhpbnpmbcnafkkjne',
      },
      firefox: {
        label: 'Firefox',
        url: 'https://addons.mozilla.org/en-US/firefox/addon/no-more-ago/',
      },
    },
  },
  splitForHackerNews: {
    pagePath: '/extensions/split-for-hacker-news/',
    stores: {
      chrome: {
        label: 'Chrome',
        url: 'https://chromewebstore.google.com/detail/split-for-hacker-news/jmocibcalpebojmljmhlkeackggnkhfm',
      },
      edge: {
        label: 'Edge',
        url: 'https://microsoftedge.microsoft.com/addons/detail/bofpcafdmcaidmhbcnndgeagmcjhmboa',
      },
      firefox: {
        label: 'Firefox',
        url: 'https://addons.mozilla.org/en-US/firefox/addon/split-for-hacker-news/',
      },
    },
  },
  hideUpgradeButton: {
    pagePath: '/extensions/hide-upgrade-button/',
    stores: {
      chrome: {
        label: 'Chrome',
        url: 'https://chromewebstore.google.com/detail/hide-upgrade-button-for-g/flakajdfnklpgiefoffmecgbfbckmpcb',
      },
      edge: {
        label: 'Edge',
        url: 'https://microsoftedge.microsoft.com/addons/detail/oifpjlhikjiifjlcihandpghdiechhik',
      },
      firefox: {
        label: 'Firefox',
        url: 'https://addons.mozilla.org/en-US/firefox/addon/hide-upgrade-gmail-drive-docs/',
      },
    },
  },
  extensionsUpdateTracker: {
    pagePath: '/extensions/update-tracker/',
    stores: {
      chrome: {
        label: 'Chrome',
        url: 'https://chromewebstore.google.com/detail/cdgepknigaiclfdmjckaknepgcighbnh',
      },
      edge: {
        label: 'Edge',
        url: 'https://microsoftedge.microsoft.com/addons/detail/mcblolcgepoahkfedfkjohdgnpgbfnpf',
      },
      firefox: {
        label: 'Firefox',
        url: 'https://addons.mozilla.org/en-US/firefox/addon/extensions-update-tracker/',
      },
    },
  },
  aiAdBlocker: {
    pagePath: '/extensions/ai-adblocker/',
    stores: {
      chrome: {
        label: 'Chrome',
        url: 'https://chromewebstore.google.com/detail/icmfnmnifkggchbpaikgbpoenjgkkofb',
      },
    },
  },
  kodeInjector: {
    pagePath: '/extensions/kode-injector/',
    stores: {
      chrome: {
        label: 'Chrome',
        url: 'https://chromewebstore.google.com/detail/kode-injector/fgdehkdkmaiedleekbjpfoicpmodbicg',
      },
      edge: {
        label: 'Edge',
        url: 'https://microsoftedge.microsoft.com/addons/detail/kode-injector/allgihdbdjaficgacdildgfdcnnkjmjp',
      },
      firefox: {
        label: 'Firefox',
        url: 'https://addons.mozilla.org/en-US/firefox/addon/kode-injector/',
      },
    },
  },
  websiteBlocker: {
    pagePath: '/extensions/website-blocker/',
    stores: {
      chrome: {
        label: 'Chrome',
        url: 'https://chromewebstore.google.com/detail/website-blocker-by-mt/enffllmgjpgoifnfeljkfhpedcadnpbj',
      },
      edge: {
        label: 'Edge',
        url: 'https://microsoftedge.microsoft.com/addons/detail/ihcdcnlbngigimopaainepmmhlgljikc',
      },
      firefox: {
        label: 'Firefox',
        url: 'https://addons.mozilla.org/en-US/firefox/addon/website-blocker-mt/',
      },
    },
  },
});

export const extensionStoreLinks = Object.freeze(
  Object.fromEntries(
    Object.entries(extensionStoreCatalog).map(([key, entry]) => [key, entry.stores]),
  ),
);
