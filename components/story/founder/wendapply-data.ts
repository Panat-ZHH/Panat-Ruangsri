// WendApply case study – content (phase 5). ONLY facts from PLAN-PHASE5.md / research/STORY-FACTS.md.
// Unknown (user numbers, schools signed, prices, business plan) is deliberately left out.

export const WA_AUDIENCES = [
  { name: 'Pupils', text: 'Search apprenticeships and taster days, and track every application with status, deadlines, notes and CVs.' },
  { name: 'Teachers', text: 'See where their class stands and who needs support. Pupils decide what they share.' },
  { name: 'Parents', text: 'Follow along with a family account.' },
  { name: 'Schools', text: 'Licences with their own admin area.' },
] as const;

export const WA_SCREENS = [
  {
    key: 'dashboard',
    label: 'Dashboard',
    text: 'Applications, statuses and upcoming deadlines at a glance.',
    src: '/story/founder/wendapply-dashboard-fs.webp',
    width: 1200,
    height: 978,
    url: 'wendapply.ch/start',
    alt: 'WendApply dashboard in dark mode with demo applications, statuses and upcoming deadlines',
  },
  {
    key: 'search',
    label: 'Search',
    text: 'Finding apprenticeships and taster days, filtered by place and canton.',
    src: '/story/founder/wendapply-search-fs.webp',
    width: 1200,
    height: 1019,
    url: 'wendapply.ch/suchen',
    alt: 'WendApply search page with filters for place, canton and type of position',
  },
  {
    key: 'site',
    label: 'wendapply.ch',
    text: 'The public site, on desktop and as an installable PWA on the phone.',
    src: '/story/founder/wendapply-site.webp',
    width: 1600,
    height: 1000,
    url: 'wendapply.ch',
    alt: 'wendapply.ch landing page: “Von der ersten Bewerbung bis zur Zusage”',
  },
] as const;

export const WA_STATS = [
  { value: 540, prefix: '', suffix: '+', label: 'automated tests' },
  { value: 700, prefix: '~', suffix: '', label: 'commits by Panat' },
  { value: null, display: '13–16', label: 'target age of the pupils' },
  { value: null, display: '6.11.26', label: 'live since, with Google login' },
] as const;

export const WA_TIMELINE = [
  { when: '15 Sep 2026', what: 'First commit' },
  { when: '6 Nov 2026', what: 'wendapply.ch live, Google login' },
  { when: 'Mid-Nov 2026', what: 'Schools, families and PWA' },
  { when: 'Dec 2026 – Jun 2027', what: 'Pilot plan: 3–5 classes, canton of Zurich', planned: true },
] as const;

export const WA_STACK = ['Next.js 16', 'React 19', 'TypeScript', 'Tailwind CSS 4', 'Supabase', 'PWA', 'Netlify'] as const;

export const WA_LINKS = {
  site: 'https://wendapply.ch',
  repo: 'https://github.com/Panat-ZHH/bewerbungen-tracker',
} as const;
