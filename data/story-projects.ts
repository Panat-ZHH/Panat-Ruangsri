// Software projects for the /panat scroll story. Facts and images come from research/STORY-FACTS.md
// (branch p2b-research). Only these five, in this order. Nothing here may be guessed.

export type StoryShot = { src: string; width: number; height: number; alt: string };

export type StoryProject = {
  slug: string;
  index: string;
  name: string;
  kind: string; // short mono tag for the index list
  oneLiner: string;
  description: string;
  stack: string[];
  year: string;
  role: string;
  /** Public repo link, or null when the repo is private/internal. */
  repo: { href: string; label: string } | null;
  /** Shown instead of a repo link. */
  repoNote?: string;
  live: { href: string; label: string } | null;
  shot: StoryShot;
  /** Second desktop view, shown on hover (fine pointers). */
  alt?: StoryShot;
  /** Phone screenshot floating over the desktop shot (desktop only). */
  phone?: StoryShot;
  /** Phase 3: per-project accent colour for the 3D scene and overlay (CSS colour), taken from the product's own UI. */
  accent?: string;
  /** Phase 3: counted-up facts for the overlay. Only numbers that are documented in research/STORY-FACTS.md.
   *  The section adds a third stat itself: the number of stack items. */
  stats?: StoryStat[];
  /** Phase 4: the overview layer shown over the 3D scene (and in the 2D fallback). */
  overview: StoryOverview;
};

export type StoryStat = { value: number; prefix?: string; suffix?: string; label: string };

/** Phase 4 overview: one labelled fact (label in mono, value in plain text). Only facts from research/STORY-FACTS.md. */
export type StoryFact = { label: string; value: string };

/** Phase 4 overview layer (the big, clean per-project card over the 3D scene). */
export type StoryOverview = {
  /** The name broken into display lines (the h3 still reads as `name`). */
  nameLines: string[];
  /** One line: what it is. */
  line: string;
  /** 2–3 key facts. */
  facts: StoryFact[];
  /** Max 5 tech chips. */
  chips: string[];
  /** Credit line, e.g. a co-founder. */
  credit?: string;
  /** Small mono note under the links, e.g. that screenshots show demo data. */
  note?: string;
};

export const storyProjects: StoryProject[] = [
  {
    slug: 'wendapply',
    overview: {
      nameLines: ['WendApply'],
      line: 'An application cockpit for the apprenticeship search.',
      credit: 'Made together with Tim Biedermann',
      facts: [
        { label: 'Live since', value: '6 Nov 2026 on wendapply.ch' },
        { label: 'Made for', value: 'Pupils, teachers, parents and schools' },
        { label: 'Tested', value: '540+ automated tests' },
      ],
      chips: ['Next.js 16', 'React 19', 'Supabase', 'three.js', 'PWA'],
    },
    accent: '#3355ee', // WendApply logo dot / primary button blue
    stats: [
      { value: 700, prefix: '~', label: 'commits by Panat' },
      { value: 540, suffix: '+', label: 'automated tests' },
    ],
    index: '01',
    name: 'WendApply',
    kind: 'Product · SaaS',
    oneLiner: 'An application cockpit for the apprenticeship search, for pupils, teachers and parents.',
    description:
      'Co-built with Tim Biedermann. Pupils search for apprenticeships and taster days and track every application in one place, with status, deadlines, notes and CVs. Teachers see where their class stands, parents can follow along with a family account, and schools get licences with their own admin area.',
    stack: ['Next.js 16', 'React 19', 'TypeScript', 'Tailwind CSS 4', 'Supabase', 'three.js', 'PWA', 'Netlify'],
    year: '2026',
    role: 'Co-founder & developer, with Tim Biedermann',
    repo: { href: 'https://github.com/Panat-ZHH/bewerbungen-tracker', label: 'GitHub repo' },
    live: { href: 'https://wendapply.ch', label: 'wendapply.ch' },
    shot: { src: '/story/projects/wendapply.webp', width: 1600, height: 1000, alt: "WendApply landing page: 'Von der ersten Bewerbung bis zur Zusage' with a preview of the student dashboard" },
    alt: { src: '/story/projects/wendapply-app.webp', width: 1200, height: 978, alt: 'WendApply dashboard in dark mode with demo applications, statuses and upcoming deadlines' },
    phone: { src: '/story/projects/wendapply-m.webp', width: 780, height: 1688, alt: 'WendApply landing page on a phone' },
  },
  {
    slug: 'panat-website',
    overview: {
      nameLines: ['Panat’s', 'Website'],
      line: 'This portfolio, with a real-time 3D hero and scroll animations.',
      facts: [
        { label: 'Live since', value: 'Redesign live on 25 Nov 2026' },
        { label: 'Hero', value: 'Glass letters P and R in front of a curved LED wall' },
        { label: 'Made by', value: 'Designed and built by me' },
      ],
      chips: ['Next.js 16', 'React 19', 'TypeScript', 'three.js', 'Lenis'],
    },
    accent: '#5b3fd1', // indigo of the hero's LED wall
    stats: [
      { value: 4, label: 'detail pages' },
      { value: 2, label: 'glass 3D letters' },
    ],
    index: '02',
    name: 'Panat’s Website',
    kind: 'Portfolio · 3D',
    oneLiner: 'This portfolio, with a real-time 3D hero and scroll animations.',
    description:
      'My personal portfolio inside the family site ruangsri.ch, designed and built by myself. The hero is a three.js scene with glass “PR” letters in front of a curved wall of LED-style screens showing my roles, followed by detail pages with smooth scrolling and motion.',
    stack: ['Next.js 16', 'React 19', 'TypeScript', 'three.js', 'Lenis', 'Netlify'],
    year: '2026',
    role: 'Designer & developer',
    repo: { href: 'https://github.com/Panat-ZHH/Panat-Ruangsri', label: 'GitHub repo' },
    live: { href: 'https://www.ruangsri.ch/panat', label: 'ruangsri.ch/panat' },
    shot: { src: '/story/projects/panat-website.webp', width: 1600, height: 1000, alt: 'Hero of ruangsri.ch/panat: glass 3D letters P and R in front of a curved LED wall reading Founder, Student, Finance and Developer' },
    phone: { src: '/story/projects/panat-website-m.webp', width: 780, height: 1688, alt: 'The 3D hero of ruangsri.ch/panat on a phone' },
  },
  {
    slug: 'grenadier-trainer',
    overview: {
      nameLines: ['Grenadier', 'Trainer'],
      line: 'A training app for the sports test of the grenadier aptitude exam.',
      facts: [
        { label: 'Disciplines', value: 'Five, up to a 5 km march with 20 kg' },
        { label: 'Test mode', value: 'Countdown, rep counter, metronome and the official grade' },
        { label: 'March', value: 'Tracked by GPS on a swisstopo map' },
      ],
      chips: ['Next.js 16', 'React 19', 'Supabase', 'Leaflet · swisstopo', 'PWA'],
    },
    accent: '#b9d532', // signal lime of the app screens
    stats: [
      { value: 5, label: 'test disciplines' },
      { value: 5, suffix: ' km', label: 'march with 20 kg' },
    ],
    index: '03',
    name: 'Grenadier Trainer',
    kind: 'App · PWA',
    oneLiner: 'A training app for the sports test of the grenadier aptitude exam of the Swiss Special Forces Command.',
    description:
      'Candidates set goals and records for every discipline, from push-ups to the 5 km march with 20 kg. A test mode with countdown, rep counter, metronome and stopwatch returns the grade from the official grading table, the march is tracked by GPS on a swisstopo map, and friends compare results on a leaderboard.',
    stack: ['Next.js 16', 'React 19', 'TypeScript', 'Tailwind CSS 4', 'Supabase', 'Leaflet · swisstopo', 'PWA'],
    year: '2026',
    role: 'Developer',
    repo: { href: 'https://github.com/WENDICO-KLG/grenadier-trainer', label: 'GitHub repo' },
    live: null,
    shot: { src: '/story/projects/grenadier-trainer.webp', width: 1600, height: 1000, alt: 'Grenadier Trainer app screens: countdown to the exam, test mode with the five disciplines, push-up exercise with record and grade, and a friends leaderboard' },
    // No floating phone: the desktop shot already shows four phone screens.
  },
  {
    slug: 'alfred',
    overview: {
      nameLines: ['Alfred', 'AI Tool'],
      line: 'My own AI assistant, running 24/7 on a Mac.',
      facts: [
        { label: 'Voice', value: 'German and English, with local speech-to-text' },
        { label: 'Agents', value: 'Background Claude Code agents working in parallel' },
        { label: 'Dashboard', value: 'An isometric 3D village map, grouped by project' },
      ],
      chips: ['Node.js', 'Claude Code', 'whisper.cpp', 'Kokoro TTS', 'Ollama'],
    },
    accent: '#f2b120', // Alfred's yellow "A" app mark
    stats: [
      { value: 24, suffix: '/7', label: 'running on a Mac' },
      { value: 88, label: 'commits by Panat' },
    ],
    index: '04',
    name: 'Alfred AI Tool',
    kind: 'AI · Agents',
    oneLiner: 'My own AI assistant that runs 24/7 on a Mac, with voice, background agents and a 3D village-map dashboard.',
    description:
      'Alfred understands chat and voice in German and English, with local speech-to-text and text-to-speech. It hands longer jobs to background Claude Code agents that work in parallel and walk around an isometric 3D village map, grouped by project, and it reports back when an agent is done.',
    stack: ['Node.js', 'Claude Code agents', 'Ollama', 'whisper.cpp', 'Kokoro TTS', 'Vanilla JS 3D', 'PWA'],
    year: '2026',
    role: 'Creator & developer',
    repo: null,
    repoNote: 'Private repo',
    live: null,
    shot: { src: '/story/projects/alfred.webp', width: 1600, height: 1000, alt: "Alfred's village-map dashboard: five agents at work by the workshop, Alfred listening for voice, and a chat message that two agents finished" },
    alt: { src: '/story/projects/alfred-list.webp', width: 1600, height: 1000, alt: "Alfred's agent list: five background agents working and two done, grouped by project" },
    phone: { src: '/story/projects/alfred-m.webp', width: 780, height: 1688, alt: "Alfred's village map on a phone in voice mode" },
  },
  {
    slug: 'wendico-buchhaltung',
    overview: {
      nameLines: ['Wendico', 'Buchhaltung'],
      line: 'Wendico’s internal app for customers, invoices, expenses and sales.',
      facts: [
        { label: 'Used by', value: 'The Wendico team, with roles and per-page permissions' },
        { label: 'Covers', value: 'Revenue goals, invoices, expenses, pipeline, reports' },
        { label: 'Commits', value: '693 of 695 by me' },
      ],
      chips: ['Next.js 16', 'TypeScript', 'Supabase', 'Recharts', 'dnd-kit'],
      note: 'Screens show demo data',
    },
    accent: '#3fd14a', // the app's green goal ring and highlights
    stats: [
      { value: 693, label: 'of 695 commits by Panat' },
      { value: 2, label: 'themes, light and dark' },
    ],
    index: '05',
    name: 'Wendico Buchhaltung',
    kind: 'Internal · Business',
    oneLiner: 'Wendico’s internal business app for customers, invoices, expenses and the sales pipeline.',
    description:
      'The team works in a shared company workspace with roles and per-page permissions: revenue and monthly goals, customers, invoices, expenses, to-dos, a prospect pipeline with sales training, a commission calculator and reports. All screenshots show demo data.',
    stack: ['Next.js 16', 'React', 'TypeScript', 'Tailwind CSS', 'Supabase', 'Recharts', 'dnd-kit'],
    year: '2026',
    role: 'Developer',
    repo: null,
    repoNote: 'Internal · private repo',
    live: null,
    shot: { src: '/story/projects/wendico-buchhaltung.webp', width: 1600, height: 1000, alt: 'Wendico Buchhaltung dashboard in dark mode with revenue, monthly goal and profit, shown with demo data' },
    alt: { src: '/story/projects/wendico-buchhaltung-pipeline.webp', width: 1600, height: 1000, alt: 'Prospect pipeline of the Wendico Buchhaltung app with stages from new to won, shown with demo data' },
    phone: { src: '/story/projects/wendico-buchhaltung-m.webp', width: 780, height: 1688, alt: 'Wendico Buchhaltung dashboard on a phone with demo data' },
  },
];
