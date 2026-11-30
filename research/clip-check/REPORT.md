# Clip check — 2026-11-30 19:28

Base `http://localhost:3514` · 432 runs (9 pages × widths 360/390/768/1024/1280/1440/1920/2560 × heights 700/900/1200 × motion normal/reduce) in 1388s.

**0 high · 0 medium** · 6 low (decorative, moving/animated or ellipsis) finding groups. Console errors in 0 run(s).

## High + medium

_None._

## Low (review only)

<details><summary>show</summary>

### / — #main-content

- **low** `object-fit-crop` `article.ruangsri-card > a.ruangsri-card__link > span.ruangsri-card__portrait > img` (/_next/image?url=%2Fpawat.png&w=384&q=75)
  - object-fit: cover crops 28% of the image (natural 324x464, box 314x323)
  - sizes: 360x700 (reduced), 360x1200 (reduced), 360x900 (reduced), 390x700 (reduced), 360x700, 390x1200 (reduced), 768x700 (reduced), 390x900 (reduced), 768x1200 (reduced), 768x900 (reduced), 1024x900 (reduced), 1024x1200 (reduced) … (+22)
### /panat — #main-content

- **low** `heading-clipped` `div.story-transition.story-transition--collide > div.story-pin__sticky.story-transition__stage > div.st-collide__type > span.st-collide__index` “02” _(moving: scroll)_
  - cut 11px horizontally / 0px vertically
  - sizes: 360x900, 390x700, 390x900
### /panat — case:wendico

- **low** `text-clipped` `section.wc-beat.wc-beat--facts > dl.wc-facts > div.wc-fact > dd.wc-fact__label` “repositories in the WENDICO-KLG GitHub organisation” _(moving: scroll)_
  - cut 0px horizontally / 3px vertically
  - sizes: 1920x900, 2560x900
### /panat — chapter:restaurant

- **low** `heading-clipped` `section#story-restaurant > div.story-rm-pin > div.story-rm-stage > span.story-rm-word` “RebThai”
  - cut 8px horizontally / 59px vertically
  - sizes: 768x700 (reduced), 768x700, 768x900 (reduced), 768x1200 (reduced), 1024x700 (reduced), 768x900, 1024x900 (reduced), 768x1200, 1024x1200 (reduced), 1024x700, 1024x1200, 1280x700 (reduced) … (+24)
- **low** `text-clipped` `div.story-rm-road > div.story-rm-road__lane > svg.story-rm-truck > text.story-rm-truck__name` “RebThai Wagen” _(moving: scroll)_
  - cut 72px horizontally / 0px vertically
  - sizes: 768x700, 768x1200, 1024x900, 1280x900, 1920x700
### /panat — chapter:software

- **low** `image-clipped` `div.sw-media__set.has-alt > div.sw-shot.sw-shot--main > div.sw-shot__view > img` (/_next/image?url=%2Fstory%2Fprojects%2Fwendapply.webp&w=3840&q=75)
  - 20% of the image box is cut by an overflow ancestor / the viewport edge
  - sizes: 2560x700

</details>
