# Motion notes – phase 2b story (look & feel only, nothing copied)

1. alche.studio: every section has a paired in/out stage – the story bands get an enter → hold → exit timeline (0–.4 / .4–.6 / .6–1 of the pin).
2. alche.studio: pale lab paper, plus marks, mono micro labels; motion stays calm, type does the shouting – keep one iridescent accent per scene.
3. Unseen Studio (Awwwards SOTD 02/2023): gallery and page transitions are full-bleed, masked, never fades – use clip-path wipes, not opacity, between chapters.
4. Dennis Snellenberg (SOTD 04/2022): magnetic buttons that spring back (~.4s), marquee driven by scroll direction, curved page wipes.
5. Locomotive (SOTM): lerped smooth scroll + parallax blocks; parallax factors stay small (.05–.2) so text stays readable.
6. Lenis showcase (SOTD 02/2023): oversized type with parallax and pinned stages where cards move in while the stage stays fixed.
7. Igloo Inc (SOTY 2024): one scroll timeline drives everything – here one rAF loop writes --progress vars, CSS does the rest.
8. Timing: reveals .9–1.2s expo-out, line stagger 60–100ms, children 60–80ms, hovers .3–.5s, wipes inOut .8–1.1s.
9. Masks over movement: lines rise inside their own clip (translate + clip-path inset in sync), images open with diagonal/circle clip-path and settle from 1.2× scale.
10. Mobile: native touch scroll, no magnetic/tilt, half parallax, pins capped at 200lvh, no blur filters; reduced motion = final state, no pins.
