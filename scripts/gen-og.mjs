import fs from 'node:fs/promises';
import sharp from 'sharp';

const og = `<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg">
  <rect width="1200" height="630" fill="#faf8f4"/>
  <text x="96" y="120" font-family="Helvetica, Arial, sans-serif" font-size="24" letter-spacing="6" fill="#6f6a5d">MAXIMTOP.DEV</text>
  <text x="90" y="330" font-family="Georgia, serif" font-size="110" font-weight="500" fill="#1c1b18">Maxim Topciu</text>
  <text x="94" y="410" font-family="Georgia, serif" font-style="italic" font-size="46" fill="#0d7a5f">I build browser extensions</text>
  <text x="96" y="540" font-family="Helvetica, Arial, sans-serif" font-size="26" fill="#6f6a5d">Team lead @ AdGuard &#183; 30M+ users &#183; Chrome Web Store</text>
  <rect x="960" y="84" width="120" height="56" rx="28" fill="#0d7a5f"/>
  <circle cx="1052" cy="112" r="22" fill="#ffffff"/>
</svg>`;

const hideUpgradeButtonHeader = (y, buttons, searchWidth) => `
  <rect x="190" y="${y}" width="938" height="104" rx="26" fill="#ffffff"/>
  <path d="M222 ${y + 41}h28M222 ${y + 52}h28M222 ${y + 63}h28" stroke="#7f8a98" stroke-width="3.5" stroke-linecap="round"/>
  <rect x="276" y="${y + 24}" width="${searchWidth}" height="56" rx="28" fill="#ebeff2"/>
  <circle cx="307" cy="${y + 50}" r="9" fill="none" stroke="#7f8a98" stroke-width="3.5"/>
  <path d="M314 ${y + 57}l7 7" stroke="#7f8a98" stroke-width="3.5" stroke-linecap="round"/>
  ${buttons}
  ${[0, 1, 2].map((row) => [0, 1, 2].map((column) => `<circle cx="${1003 + column * 11}" cy="${y + 41 + row * 11}" r="3.2" fill="#7f8a98"/>`).join('')).join('')}
  <circle cx="1078" cy="${y + 52}" r="23" fill="#c3cad3"/>`;

const hideUpgradeButtonOg = `<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg">
  <rect width="1200" height="630" fill="#0f766e"/>
  <text x="72" y="76" font-family="Helvetica, Arial, sans-serif" font-size="20" letter-spacing="5" fill="#ccfbf1">MAXIMTOP.DEV</text>
  <text x="70" y="186" font-family="Helvetica, Arial, sans-serif" font-size="66" font-weight="700" fill="#ffffff">Hide the</text>
  <rect x="350" y="124" width="340" height="84" rx="42" fill="#ffffff"/>
  <text x="376" y="186" font-family="Helvetica, Arial, sans-serif" font-size="62" font-weight="700" fill="#0f766e">Up</text>
  <text x="496" y="186" font-family="Helvetica, Arial, sans-serif" font-size="62" font-weight="700" fill="#0f766e">grade</text>
  <line x1="443" y1="222" x2="511" y2="110" stroke="#0f766e" stroke-width="22"/>
  <line x1="443" y1="222" x2="511" y2="110" stroke="#ffffff" stroke-width="8" stroke-linecap="round"/>
  <text x="712" y="186" font-family="Helvetica, Arial, sans-serif" font-size="66" font-weight="700" fill="#ffffff">button</text>
  <text x="72" y="262" font-family="Helvetica, Arial, sans-serif" font-size="29" fill="#ccfbf1">And Ask Gemini, in Gmail, Google Drive, Docs, Sheets and Slides</text>
  <text x="72" y="373" font-family="Helvetica, Arial, sans-serif" font-size="25" fill="#ccfbf1">Before</text>
  ${hideUpgradeButtonHeader(
    312,
    `<rect x="560" y="336" width="232" height="56" rx="28" fill="#ece7ff"/>
  <path transform="translate(582 350) scale(1.4)" d="M10 1.2c.75 5 3.8 8.05 8.8 8.8-5 .75-8.05 3.8-8.8 8.8-.75-5-3.8-8.05-8.8-8.8 5-.75 8.05-3.8 8.8-8.8z" fill="#5327b8"/>
  <text x="624" y="373" font-family="Helvetica, Arial, sans-serif" font-size="25" font-weight="700" fill="#5327b8">Ask Gemini</text>
  <rect x="812" y="336" width="160" height="56" rx="28" fill="#dce8ff"/>
  <text x="892" y="373" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="25" font-weight="700" fill="#1d4ed8">Upgrade</text>`,
    264,
  )}
  <text x="72" y="501" font-family="Helvetica, Arial, sans-serif" font-size="25" fill="#ffffff">After</text>
  ${hideUpgradeButtonHeader(440, '', 696)}
  <text x="72" y="592" font-family="Helvetica, Arial, sans-serif" font-size="22" fill="#ccfbf1">Free · open source · no tracking</text>
</svg>`;

const kodeInjectorOg = `<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="kode-bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#eefaf7"/>
      <stop offset="1" stop-color="#8ed8c7"/>
    </linearGradient>
    <filter id="kode-shadow" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="14" stdDeviation="18" flood-color="#064e3b" flood-opacity="0.18"/>
    </filter>
  </defs>
  <rect width="1200" height="630" fill="url(#kode-bg)"/>
  <text x="72" y="72" font-family="Helvetica, Arial, sans-serif" font-size="20" letter-spacing="5" fill="#28665a">MAXIMTOP.DEV</text>
  <rect x="72" y="124" width="104" height="104" rx="18" fill="#ffffff" stroke="#0f9f7e" stroke-width="5"/>
  <text x="91" y="195" font-family="Georgia, serif" font-size="54" font-style="italic" fill="#0f9f7e">Ki</text>
  <text x="208" y="190" font-family="Helvetica, Arial, sans-serif" font-size="64" font-weight="700" fill="#072b25">Kode Injector</text>
  <text x="72" y="314" font-family="Helvetica, Arial, sans-serif" font-size="52" font-weight="700" fill="#072b25">Your local code, on any website</text>
  <text x="74" y="370" font-family="Helvetica, Arial, sans-serif" font-size="25" fill="#285c53">Inject JavaScript and CSS automatically on every visit.</text>
  <rect x="72" y="426" width="1056" height="132" rx="24" fill="#ffffff" filter="url(#kode-shadow)"/>
  <rect x="104" y="458" width="56" height="32" rx="16" fill="#169f80"/>
  <circle cx="144" cy="474" r="13" fill="#ffffff"/>
  <text x="184" y="482" font-family="monospace" font-size="24" font-weight="700" fill="#102a26">github.com</text>
  <rect x="104" y="510" width="202" height="28" rx="8" fill="#eef5f3" stroke="#cbded9"/>
  <text x="119" y="530" font-family="monospace" font-size="16" fill="#1e3d37">JS  wide-diffs.js</text>
  <rect x="326" y="510" width="208" height="28" rx="8" fill="#eef5f3" stroke="#cbded9"/>
  <text x="341" y="530" font-family="monospace" font-size="16" fill="#1e3d37">CSS dark-tweaks.css</text>
  <text x="874" y="482" font-family="Helvetica, Arial, sans-serif" font-size="18" font-weight="700" fill="#0c735c">Free · open source</text>
</svg>`;

const splitForHackerNewsMarquee = await fs.readFile(
  'src/assets/extensions/split-for-hacker-news/marquee.png',
);
const splitForHackerNewsMarqueeUrl =
  `data:image/png;base64,${splitForHackerNewsMarquee.toString('base64')}`;

const splitForHackerNewsOg = `<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg">
  <rect width="1200" height="630" fill="#151922"/>
  <text x="48" y="48" font-family="Helvetica, Arial, sans-serif" font-size="18" letter-spacing="5" fill="#a9b2c3">MAXIMTOP.DEV</text>
  <image href="${splitForHackerNewsMarqueeUrl}" x="0" y="75" width="1200" height="480"/>
  <text x="48" y="598" font-family="Helvetica, Arial, sans-serif" font-size="18" letter-spacing="2" fill="#a9b2c3">FREE · OPEN SOURCE · NO TELEMETRY</text>
  <text x="1152" y="598" text-anchor="end" font-family="Helvetica, Arial, sans-serif" font-size="18" fill="#ff761b">ADD TO CHROME</text>
</svg>`;

const minisnapPreview = await fs.readFile(
  'src/assets/apps/minisnap/editor-preview.png',
);
const minisnapPreviewUrl =
  `data:image/png;base64,${minisnapPreview.toString('base64')}`;

const minisnapIcon = await fs.readFile('public/apps/minisnap/icon.svg');
const minisnapIconUrl =
  `data:image/svg+xml;base64,${minisnapIcon.toString('base64')}`;

const minisnapOg = `<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <clipPath id="minisnap-preview-clip">
      <rect x="532" y="130" width="612" height="370" rx="16"/>
    </clipPath>
    <filter id="minisnap-shadow" x="-10%" y="-10%" width="125%" height="130%">
      <feDropShadow dx="0" dy="14" stdDeviation="18" flood-color="#1c1b18" flood-opacity="0.16"/>
    </filter>
  </defs>
  <rect width="1200" height="630" fill="#faf8f4"/>
  <text x="60" y="66" font-family="Helvetica, Arial, sans-serif" font-size="18" letter-spacing="5" fill="#6f6a5d">MAXIMTOP.DEV</text>
  <image href="${minisnapIconUrl}" x="60" y="104" width="80" height="80"/>
  <text x="60" y="260" font-family="Georgia, serif" font-size="74" font-weight="500" fill="#1c1b18">Minisnap</text>
  <text x="62" y="318" font-family="Georgia, serif" font-style="italic" font-size="32" fill="#0a6650">Lightweight macOS</text>
  <text x="62" y="360" font-family="Georgia, serif" font-style="italic" font-size="32" fill="#0a6650">screenshot &amp; recording app</text>
  <text x="62" y="432" font-family="Helvetica, Arial, sans-serif" font-size="21" fill="#5c594f">Pure Rust · Menu bar · Annotations</text>
  <text x="62" y="466" font-family="Helvetica, Arial, sans-serif" font-size="21" fill="#5c594f">Silent screen recording · SFTP upload</text>
  <text x="62" y="564" font-family="Helvetica, Arial, sans-serif" font-size="16" letter-spacing="2" fill="#6f6a5d">FREE · MIT LICENSE · APPLE SILICON</text>
  <rect x="532" y="130" width="612" height="370" rx="16" fill="#ffffff" filter="url(#minisnap-shadow)"/>
  <image href="${minisnapPreviewUrl}" x="532" y="130" width="612" height="370" preserveAspectRatio="xMidYMid meet" clip-path="url(#minisnap-preview-clip)"/>
  <rect x="532" y="130" width="612" height="370" rx="16" fill="none" stroke="#e0dcd2" stroke-width="2"/>
</svg>`;

const makeItSoundNaturalWindow = await fs.readFile(
  'src/assets/apps/make-it-sound-natural/window.png',
);
const makeItSoundNaturalWindowUrl =
  `data:image/png;base64,${makeItSoundNaturalWindow.toString('base64')}`;

const makeItSoundNaturalIcon = await fs.readFile(
  'public/apps/make-it-sound-natural/icon.svg',
);
const makeItSoundNaturalIconUrl =
  `data:image/svg+xml;base64,${makeItSoundNaturalIcon.toString('base64')}`;

const makeItSoundNaturalOg = `<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <clipPath id="make-it-sound-natural-window-clip">
      <rect x="532" y="128" width="612" height="374" rx="16"/>
    </clipPath>
    <filter id="make-it-sound-natural-shadow" x="-10%" y="-10%" width="125%" height="130%">
      <feDropShadow dx="0" dy="14" stdDeviation="18" flood-color="#1c1b18" flood-opacity="0.16"/>
    </filter>
  </defs>
  <rect width="1200" height="630" fill="#faf8f4"/>
  <text x="60" y="66" font-family="Helvetica, Arial, sans-serif" font-size="18" letter-spacing="5" fill="#6f6a5d">MAXIMTOP.DEV</text>
  <image href="${makeItSoundNaturalIconUrl}" x="60" y="104" width="80" height="80"/>
  <text x="60" y="250" font-family="Georgia, serif" font-size="60" font-weight="500" fill="#1c1b18">Make It Sound</text>
  <text x="60" y="316" font-family="Georgia, serif" font-size="60" font-weight="500" fill="#1c1b18">Natural</text>
  <text x="62" y="374" font-family="Georgia, serif" font-style="italic" font-size="32" fill="#0a6650">Rewrite text in any Mac app,</text>
  <text x="62" y="416" font-family="Georgia, serif" font-style="italic" font-size="32" fill="#0a6650">then change its style in place</text>
  <text x="62" y="564" font-family="Helvetica, Arial, sans-serif" font-size="16" letter-spacing="2" fill="#6f6a5d">FREE · MIT LICENSE · APPLE SILICON</text>
  <rect x="532" y="128" width="612" height="374" rx="16" fill="#ffffff" filter="url(#make-it-sound-natural-shadow)"/>
  <image href="${makeItSoundNaturalWindowUrl}" x="532" y="128" width="612" height="374" preserveAspectRatio="xMidYMid meet" clip-path="url(#make-it-sound-natural-window-clip)"/>
  <rect x="532" y="128" width="612" height="374" rx="16" fill="none" stroke="#e0dcd2" stroke-width="2"/>
</svg>`;

const favicon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect width="64" height="64" rx="14" fill="#0d7a5f"/>
  <rect x="10" y="22" width="44" height="20" rx="10" fill="#ffffff" opacity="0.3"/>
  <circle cx="43" cy="32" r="13" fill="#ffffff"/>
</svg>`;

await sharp(Buffer.from(og), { density: 144 })
  .resize(1200, 630)
  .png()
  .toFile('public/og.png');

await sharp(Buffer.from(hideUpgradeButtonOg), { density: 144 })
  .resize(1200, 630)
  .png()
  .toFile('public/extensions/hide-upgrade-button/og.png');

await sharp(Buffer.from(kodeInjectorOg), { density: 144 })
  .resize(1200, 630)
  .png()
  .toFile('public/extensions/kode-injector/og.png');

await sharp(Buffer.from(splitForHackerNewsOg), { density: 144 })
  .resize(1200, 630)
  .png()
  .toFile('public/extensions/split-for-hacker-news/og.png');

await fs.mkdir('public/apps/minisnap', { recursive: true });
await sharp(Buffer.from(minisnapOg), { density: 144 })
  .resize(1200, 630)
  .png()
  .toFile('public/apps/minisnap/og.png');

await sharp(Buffer.from(makeItSoundNaturalOg), { density: 144 })
  .resize(1200, 630)
  .png()
  .toFile('public/apps/make-it-sound-natural/og.png');

await sharp(Buffer.from(favicon), { density: 300 })
  .resize(180, 180)
  .png()
  .toFile('public/apple-touch-icon.png');

await sharp(Buffer.from(favicon), { density: 300 })
  .resize(32, 32)
  .png()
  .toFile('public/favicon-32.png');

console.log('done');
