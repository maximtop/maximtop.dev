export const makeItSoundNatural = {
  name: 'Make It Sound Natural',
  baseUrl: '/apps/make-it-sound-natural/',
  iconUrl: '/apps/make-it-sound-natural/icon.svg',
  ogImageUrl: '/apps/make-it-sound-natural/og.png',
  ogImageAlt:
    'Make It Sound Natural for Mac: the app window with one message rewritten in four styles',
  shortDescription:
    'Rewrites selected text in any Mac app and lets you change its style in place.',
  stackLabel: 'macOS · Flutter · MIT',
  githubUrl: 'https://github.com/make-it-sound-natural/misn-desktop',
  releasesUrl: 'https://github.com/make-it-sound-natural/misn-desktop/releases',
  issuesUrl: 'https://github.com/make-it-sound-natural/misn-desktop/issues/new',
  licenseUrl:
    'https://github.com/make-it-sound-natural/misn-desktop/blob/master/LICENSE',
  privacyUrl:
    'https://github.com/make-it-sound-natural/misn-desktop/blob/master/PRIVACY_POLICY.md',
  exampleOriginal:
    'Hi, I look at the bug and it seems it was introduced in last release, I will try to fix it until tomorrow.',
  styles: [
    {
      key: '⌥1',
      name: 'Balanced',
      hint: 'Clear and natural',
      example:
        "Hi, I looked into the bug, and it looks like it was introduced in the last release. I'll try to fix it by tomorrow.",
    },
    {
      key: '⌥2',
      name: 'Casual',
      hint: 'Like a chat message',
      example:
        "Hi, I took a look at the bug, and it looks like it was introduced in the last release. I'll try to get it fixed by tomorrow.",
    },
    {
      key: '⌥3',
      name: 'Formal',
      hint: 'Letters and documents',
      example:
        'Hi, I investigated the bug, and it appears to have been introduced in the last release. I will try to resolve it by tomorrow.',
    },
    {
      key: '⌥4',
      name: 'Concise',
      hint: 'Straight to the point',
      example:
        "Hi, I looked at the bug, and it seems it was introduced in the last release. I'll try to fix it by tomorrow.",
    },
  ],
  contextModes: [
    {
      name: 'Field text',
      description:
        'the text around your selection in the same field. This is on after you install the app.',
    },
    {
      name: 'Field and nearby text',
      description:
        "also the text above the field, such as messages in a chat. On a new install it's off until you turn it on.",
    },
    {
      name: 'Screenshot context',
      description:
        "a picture of the area around the field, the window, or the whole screen. Other windows that cover it are in the picture too. If App context is off or the app can't find the field, the first option shows the whole window. It's off until you turn it on. It needs macOS 14 or later and the Screen Recording permission.",
    },
  ],
  pictures: {
    window: {
      alt: 'The Make It Sound Natural window with the original text and its rewrites in the Balanced, Casual, Formal, and Concise styles',
      caption: 'One text in all four styles. Click the number of edits to see them marked.',
    },
  },
  demo: {
    videoWebmUrl: '/apps/make-it-sound-natural/demo.webm',
    videoMp4Url: '/apps/make-it-sound-natural/demo.mp4',
    posterUrl: '/apps/make-it-sound-natural/demo-poster.webp',
    label:
      'In TextEdit, a message with mistakes is selected and Command-Shift-K is pressed. A corrected version replaces it, and a bubble offers four styles. Option-3 makes the message formal, and Option-2 makes it casual.',
    caption: 'Recorded in TextEdit at real speed. The keys above the text were added to the video.',
  },
  faqs: [
    {
      question: 'Is it free?',
      answer:
        'Yes, the app is free and open source under the MIT license. You use your own API key, so your AI provider bills you for the requests.',
    },
    {
      question: 'Which Macs does it run on?',
      answer: 'Macs with Apple silicon and macOS 12 or later. There is no Intel build.',
    },
    {
      question: 'Does it work in every app?',
      answer:
        "It works where you can select and edit text. In some apps the style can't be changed after the text is replaced. Then the other version is copied, and you paste it. In Slack, changing the style currently adds the new version after the old one, so you have to delete the old one yourself.",
    },
    {
      question: 'Why does it ask for Accessibility permission?',
      answer:
        "macOS requires it before an app can read or replace text in other apps. Without it the shortcut doesn't work, but you can still rewrite text in the app window.",
    },
    {
      question: 'Can I change the shortcuts?',
      answer:
        'Yes, you can change all three in Settings: ⌘⇧K rewrites the selected text, ⌘⇧J makes it the context note, and ⌘⇧L adds it to the note. The style keys ⌥1 to ⌥4 stay the same.',
    },
  ],
} as const;
