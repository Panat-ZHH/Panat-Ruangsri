# Phase 2 – motion + detail pages (local only)

Base: branch `redesign-alche` (= live main 78a139b). Part branches p2-* in ~/Projects/Panat-Ruangsri-wt/<part>.
NEVER push any branch, never deploy (no Netlify preview either), never touch DNS/production. Read PLAN.md (phase 1 style rules) and styles/base.css first; the alche.studio *feel* only – never copy its text, images, code, logo.
Panat likes the current /panat look and especially the quote section: /Users/panat.ruangsri/JARVIS/workspace/uploads/2026-11-27/4e1a7f1d-image.png – stay in that language (black, hairlines, mono labels, lab grid, sharp frames, one iridescent accent).
Language: /panat section stays English, family home `/` stays German – as now.
Facts: only from ~/Projects/Panat-Ruangsri-wt/research/FACTS.md, the vault, existing site copy. Invent nothing. No keys, customer data, prices, internal figures. Private repo = title + "Private repo", no link.

## Motion contract (owned by p2-motion, used by everyone)
Builders only add these attributes/classes; p2-motion implements them (CSS in styles/motion.css, JS in components/page-motion.tsx / page-transition.tsx). Content must be fully visible without JS and with prefers-reduced-motion.
- `data-reveal` (rise+fade, existing) · `data-reveal="mask"` (clip-path wipe for images/frames) · `data-reveal="lines"` (headline lines slide up from a mask) · `data-reveal="scale"`
- `data-stagger` on a list/grid parent → children reveal one after another
- `data-parallax="0.15"` slow vertical drift for images (desktop only)
- `.media-hover` frame: image zoom inside clipped frame + mono caption slide
- `.row-hover` hairline list row: background wipe + arrow slide (for project lists)
- `data-marquee` horizontal looping strip of text/logos
- `data-counter` number counts up when visible (only for real numbers)
- Route transitions between /panat pages + section-to-section scroll scenes are p2-motion's job.

## Parts and file ownership (touch nothing else)
1. **research** (no worktree, read-only): writes ~/Projects/Panat-Ruangsri-wt/research/FACTS.md + research/shots/*.png.
2. **p2-motion**: app/layout.tsx, app/panat/layout.tsx, app/panat/template.tsx (new), components/page-motion.tsx, components/smooth-scroll.tsx, components/page-transition.tsx (new), components/site-header.tsx (only for transition hooks), styles/motion.css (new), styles/shell.css, styles/home.css (only motion bits). Port 3241.
3. **p2-software**: components/software-details.tsx, components/laptop-preview.tsx, components/project-list.tsx (new), data/projects.ts (new), public/projects/**, styles/software.css (new, imported from the component), styles/software-founder.css (software selectors only). Port 3242.
4. **p2-founder**: components/founder-details.tsx, styles/founder.css (new, imported from the component), public/founder/**; in components/portfolio-content.tsx ONLY the founder entry. Port 3243.
5. **p2-more**: components/side-job-details.tsx, components/hobby-details.tsx, styles/jobs-hobbies.css, public/more/**; in components/portfolio-content.tsx ONLY the side-jobs and hobbys entries. Port 3244.
6. **merge**: merges p2-* into redesign-alche in ~/Projects/Panat-Ruangsri-wt/integrate, build, run on port 3250.
7. **tester**: all /panat pages + `/` desktop 1440 and mobile 390, before (live www.ruangsri.ch) vs after (localhost:3250), screenshots in ~/Projects/Panat-Ruangsri-shots/phase2/{before,after}.

Each builder: `npm ci`, `npm run typecheck && npm run lint && npm run build`, check own page in a browser at desktop+mobile, commit on own branch, then move node_modules and .next of the worktree to ~/.Trash.
