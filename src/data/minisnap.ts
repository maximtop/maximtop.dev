export const minisnap = {
  name: 'Minisnap',
  baseUrl: '/apps/minisnap/',
  pageUrl: 'https://maximtop.dev/apps/minisnap/',
  ogImageUrl: '/apps/minisnap/og.png',
  ogImageAlt:
    'Minisnap macOS screenshot editor showing an annotated trail map with a red callout arrow',
  iconUrl: '/apps/minisnap/icon.svg',
  githubUrl: 'https://github.com/maximtop/minisnap',
  releasesUrl: 'https://github.com/maximtop/minisnap/releases',
  issuesUrl: 'https://github.com/maximtop/minisnap/issues/new',
  userGuideUrl:
    'https://github.com/maximtop/minisnap/blob/master/docs/user-guide.md',
  licenseUrl: 'https://github.com/maximtop/minisnap/blob/master/LICENSE',
  publishedDate: '2026-12-09',
  publishedLabel: '9 December 2026',
  shortDescription:
    'Lightweight macOS menu bar app in Rust for screenshots, annotations, silent screen recordings, and SFTP upload.',
  stackLabel: 'macOS · Rust · MIT',
  shortcuts: [
    { action: 'Capture an area', shortcut: '⌥⌘5' },
    { action: 'Capture the full screen', shortcut: '⌥⌘6' },
    { action: 'Record an area', shortcut: '⌥⌘7' },
    { action: 'Record the main display', shortcut: '⌥⌘8' },
  ],
  annotationTools: [
    {
      name: 'Arrow',
      key: 'A',
      description: 'Drag from tail to tip to point at a UI detail.',
    },
    {
      name: 'Rectangle',
      key: 'R',
      description:
        'Outline a region, or hold ⌥ at the start for spotlight mode to dim the outside area.',
    },
    {
      name: 'Ellipse',
      key: 'O',
      description: 'Draw an oval, or hold Shift for a circle.',
    },
    {
      name: 'Highlight',
      key: 'H',
      description: 'Mark text or UI areas with a semi-transparent highlighter stroke.',
    },
    {
      name: 'Text',
      key: 'T',
      description: 'Click to place a label and rotate it if needed.',
    },
    {
      name: 'Text with arrow',
      key: 'X',
      description: 'Place a callout label connected to an arrow in one gesture.',
    },
    {
      name: 'Blur',
      key: 'B',
      description: 'Redact sensitive text or tokens with adjustable blur strength.',
    },
    {
      name: 'Crop',
      key: 'C',
      description: 'Drag handles to keep only the part of the image you need.',
    },
    {
      name: 'Resize',
      key: 'S',
      description:
        'Enter pixel dimensions or pick the quick 50% or 75% presets.',
    },
  ],
  faqs: [
    {
      question: 'Which Macs does Minisnap support?',
      answer:
        'Signed and notarized release builds target Apple silicon Macs. If you use an Intel Mac, you can build Minisnap from source with Rust 1.89 or newer.',
    },
    {
      question: 'Do I need an SFTP server to use Minisnap?',
      answer:
        'No. Capture, annotation, clipboard copy, local PNG/JPEG export, screen recording, trimming, and MP4/MOV export all work locally without any server configuration.',
    },
    {
      question: 'Why does Minisnap ask for Screen Recording access?',
      answer:
        'macOS requires Screen Recording permission before any app can capture screenshots or screen video. Minisnap uses Apple’s built-in screencapture tool and never uploads anything unless you trigger an SFTP upload yourself.',
    },
    {
      question: 'What is the current release status?',
      answer:
        'Minisnap is currently shipping signed, notarized Apple silicon nightly prereleases (v0.1.0-nightly.*) on GitHub Releases ahead of the first stable release. The built-in updater lets you switch between Nightly and Stable channels.',
    },
    {
      question: 'Is Minisnap open source and free of telemetry?',
      answer:
        'Yes. Minisnap is released under the MIT license, requires no account, and contains no analytics or telemetry.',
    },
  ],
} as const;
