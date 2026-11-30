# Clip check — 2026-11-30 16:56

Base `http://localhost:3514` · 432 runs (9 pages × widths 360/390/768/1024/1280/1440/1920/2560 × heights 700/900/1200 × motion normal/reduce) in 1421s.

**0 high · 1 medium** · 10 low (decorative, moving/animated or ellipsis) finding groups. Console errors in 0 run(s).

## High + medium

### /panat — chapter:restaurant

- **medium** `image-clipped` `div.story-rm-pin > div.story-rm-stage > figure.story-rm-figure > img.story-rm-figure__img` (/_next/image?url=%2Fstory%2Frestaurant%2Frebthai-panat.webp&w=384&q=75)
  - 9% of the image box is cut by an overflow ancestor / the viewport edge
  - sizes: 768x700, 768x900, 768x1200, 1024x700, 1024x900, 1024x1200, 1280x700, 1280x900, 1440x900, 1280x1200, 1440x700, 1440x1200 … (+6)
  - shots: [panat-768x700-normal.jpg](shots/panat-768x700-normal.jpg), [panat-768x900-normal.jpg](shots/panat-768x900-normal.jpg), [panat-768x1200-normal.jpg](shots/panat-768x1200-normal.jpg)

## Low (review only)

<details><summary>show</summary>

### / — #main-content

- **low** `object-fit-crop` `article.ruangsri-card > a.ruangsri-card__link > span.ruangsri-card__portrait > img` (/_next/image?url=%2Fpawat.png&w=384&q=75)
  - object-fit: cover crops 28% of the image (natural 324x464, box 314x323)
  - sizes: 360x700 (reduced), 360x900 (reduced), 360x1200 (reduced), 390x700 (reduced), 390x900 (reduced), 390x1200 (reduced), 768x700 (reduced), 768x900 (reduced), 768x1200 (reduced), 1024x700 (reduced), 1024x900 (reduced), 1024x1200 (reduced) … (+13)
### /panat — #main-content

- **low** `heading-clipped` `div.story-transition.story-transition--blinds > div.story-pin__sticky.story-transition__stage > div.st-blinds__void > span.st-blinds__ghost` “01”
  - cut 43px horizontally / 0px vertically
  - sizes: 360x700 (reduced), 360x900, 360x900 (reduced), 360x1200 (reduced), 390x700 (reduced), 390x900 (reduced), 390x1200 (reduced), 768x700 (reduced), 768x900 (reduced), 768x1200 (reduced), 1024x700 (reduced), 1024x900 (reduced) … (+15)
- **low** `heading-clipped` `div.story-transition.story-transition--collide > div.story-pin__sticky.story-transition__stage > div.st-collide__type > span.st-collide__index` “02”
  - cut 68px horizontally / 0px vertically
  - sizes: 768x700
- **low** `heading-clipped` `div.story-transition.story-transition--stamp > div.story-pin__sticky.story-transition__stage > div.st-stamp__stage > span.st-stamp__label` “Restaurant” _(moving: scroll)_
  - cut 9px horizontally / 0px vertically
  - sizes: 2560x1200
### /panat — chapter:restaurant

- **low** `heading-clipped` `section#story-restaurant > div.story-rm-pin > div.story-rm-stage > span.story-rm-word` “RebThai”
  - cut 8px horizontally / 67px vertically
  - sizes: 768x700 (reduced), 768x900 (reduced), 768x1200 (reduced), 1024x700 (reduced), 768x700, 1024x900 (reduced), 768x900, 1024x1200 (reduced), 768x1200, 1024x700, 1280x700 (reduced), 1280x900 (reduced) … (+24)
- **low** `text-clipped` `div.story-rm-road > div.story-rm-road__lane > svg.story-rm-truck > text.story-rm-truck__name` “RebThai Wagen” _(moving: scroll)_
  - cut 66px horizontally / 0px vertically
  - sizes: 768x900, 768x1200, 2560x900
### /panat — chapter:software

- **low** `heading-clipped` `section#story-software > div.sw-intro > span.sw-intro__ghost` “05”
  - cut 12px horizontally / 0px vertically
  - sizes: 360x700 (reduced), 360x900, 360x900 (reduced), 360x1200 (reduced), 390x700 (reduced), 360x700, 360x1200, 390x700, 390x900 (reduced), 390x900, 390x1200 (reduced), 390x1200 … (+36)
- **low** `object-fit-crop` `figure.sw-media > div.sw-media__set.has-alt > div.sw-shot.sw-shot--back > img` (/_next/image?url=%2Fstory%2Fprojects%2Fwendapply-app.webp&w=384&q=75)
  - object-fit: cover crops 23% of the screenshot (natural 273x222, box 165x103)
  - sizes: 390x700 (reduced), 390x700, 390x900 (reduced), 390x900, 390x1200 (reduced), 390x1200, 768x700 (reduced), 768x900 (reduced), 768x1200 (reduced), 1024x700 (reduced), 1024x900 (reduced), 1024x1200 (reduced) … (+18)
- **low** `image-clipped` `div.sw-media__set.has-alt > div.sw-shot.sw-shot--main > div.sw-shot__view > img` (/_next/image?url=%2Fstory%2Fprojects%2Fwendapply.webp&w=3840&q=75)
  - 20% of the image box is cut by an overflow ancestor / the viewport edge
  - sizes: 2560x700
### /panat/hobbys — #hobby-tiktok

- **low** `text-clipped` `div.hb-row__visual > div.hb-tiktok > ul > li` “Rubik’s-Cube-Tutorials”
  - 1 line(s) fully hidden by overflow
  - sizes: 390x700 (reduced)

</details>
