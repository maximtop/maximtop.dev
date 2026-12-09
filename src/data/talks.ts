export const abds2026 = {
  title: 'Automating Filter Reports with an AI Agent',
  url: '/talks/automating-filter-reports-with-an-ai-agent/',
  conference: 'Ad Blocker Dev Summit 2026',
  date: '2026-11-04',
  dateLabel: '4 November 2026',
  location: 'Copenhagen, Denmark',
  description:
    'Why I chose to speak about AI and ad blocking, preparing the talk while FiltersAgent was still in development, and what I took away from the work.',
  ogImage: '/og.png',
  githubUrl: 'https://github.com/AdguardTeam/FiltersAgent',
  scheduleUrl: 'https://adblockerdevsummit.com/schedule/',
} as const;

export const afds2025 = {
  title: 'Beyond filter lists: using LLMs to rethink ad blocking',
  url: '/talks/beyond-filter-lists-using-llms-to-rethink-ad-blocking/',
  conference: 'Ad-Filtering Dev Summit 2025',
  date: '2025-10',
  dateLabel: 'October 2025',
  location: 'Limassol, Cyprus',
  description:
    'My first conference talk: experimenting with LLMs for ad blocking, discovering embeddings, and finding the limits of a browser prototype.',
  ogImage: '/og.png',
  githubUrl: 'https://github.com/maximtop/ai-blocker-experiment',
  articleUrl: 'https://adguard.com/en/blog/beyond-filter-lists-rethinking-ad-blocking-with-llms.html',
  recordingUrl: 'https://www.youtube.com/watch?v=d-aPZ4Q8zVw',
} as const;

export const talks = [abds2026, afds2025] as const;
