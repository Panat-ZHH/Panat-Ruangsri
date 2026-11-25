# Redesign "alche feel" (branch redesign-alche, local only)

NEVER push, deploy or touch main. Only the design changes: keep every text, link, image, aria attribute, schema/metadata and behaviour. Take the *feel* of alche.studio, never its text, images, logo or code. Nothing may use the Alche name or triangle. Invent no new facts; nav/HUD labels may only reuse existing labels (e.g. section numbers, page titles).

## Style analysis (alche.studio)
- **Colour:** pure black base, white type, very dark indigo/green aura on sub pages; pale blue-grey (#dfe7ec) "lab" sections as contrast; acid yellow only as small marker; iridescent spectrum only on one hero element at a time.
- **Type:** neo-grotesque. Page head ~80px/600, section titles ~40px/300, feature titles 40px/500, body 15-16px with line-height ~1.8. Everything small (nav, tags, dates, meta, labels) is monospace 11-13px, sentence case, NO wide-tracked uppercase.
- **Layout:** 12-col feeling, wide gutters; big page head left, content column starting at ~40% on the right; sticky left rail; lists divided by hairlines; sharp image corners (radius 0); lots of empty black.
- **Details:** fine 18px grid + "+" registration marks, ruler-like tick scroll indicator at left edge, HUD read-outs, 1px mono tags, pill "slot" buttons whose label rolls up, text on solid black bars, outlined giant words, huge cropped ghost wordmark behind footer.
- **Motion:** Lenis scrolling, .3s cubic-bezier(.25,.46,.45,.94) hovers, rise/fade reveals, line-drawing loader of the construction lines of the mark, image zoom on hover inside a clipped frame, LED room + glass letters in WebGL (Panat's hero already has this: keep it).

## Foundation (done): styles/base.css (read it), fonts, styles/*.css imported in app/layout.tsx after globals.css.
Override globals.css inside your own stylesheet; do NOT edit globals.css, base.css, layout.tsx or other parts' files. Prefer CSS over markup.

## Parts
1. **shell**: site-header, site-footer, privacy-preferences, card-details (sheet chrome), portfolio-link, app/panat/[slug]/page.tsx, app/panat/legal/**, app/panat/layout.tsx, styles/shell.css. Fixed transparent header: wordmark left, the 4 existing page links in mono centre, "Back to Ruangsri" slot pill right, hamburger + full-screen menu on mobile (focus trap, Esc, inert). mix-blend/contrast must work over pale sections. Black footer with ghost wordmark. Sub pages: lab-aura + lab-grid, big head left, content right. Legal pages dark, same system. Shared section primitives (.details-section*, .details-label, .portfolio-*) belong here.
2. **home**: app/panat/page.tsx, brand-scene.tsx (minimal edits), quote-section.tsx, portfolio-navigation.ts, styles/home.css. Construction-line loader, tick scroll indicator, per-card HUD caption at bottom left (index, title, tags from existing copy) with Details slot pill, pale lab quote section (replace zebra stripes by lab grid + outlined PR with one iridescent bar; quote on black bars, scroll typing kept). Title must stay readable; keep performance and reduced motion.
3. **software-founder**: software-details, founder-details, laptop-preview, styles/software-founder.css.
4. **jobs-hobbies**: side-job-details, hobby-details, page-motion.tsx (IntersectionObserver reveal for [data-reveal], re-scan on route change and for the details sheet, adds .js-motion to html, no hidden content on failure), styles/jobs-hobbies.css.
5. **family**: app/page.tsx, family-globe.tsx, styles/family.css (family home `/`, German): giant head, three portraits as clipped sharp frames with mono captions, lab grid, globe.
Then **Merge & test**.
