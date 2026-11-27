import { chromium } from 'playwright';
const CSS = `
.story .sw-frame__img--alt { clip-path: polygon(0 0, 1px 0, 1px 100%, 0 100%) !important; opacity: 0; transition: clip-path .8s cubic-bezier(.77,0,.18,1), opacity 0s linear .8s; }
@media (hover: hover) and (pointer: fine) { .story .sw-card__media.has-alt:hover .sw-frame__img--alt { clip-path: polygon(0 0, 120% 0, 100% 100%, -20% 100%) !important; opacity: 1; transition: clip-path .8s cubic-bezier(.77,0,.18,1), opacity 0s; } }
@media not ((hover: hover) and (pointer: fine)) { .story .sw-frame__img--alt { display: none; } }`;
const b = await chromium.launch({ channel: 'chromium' });
for (const mobile of [false, true]) {
  const p = await b.newPage(mobile ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } : { viewport: { width: 1440, height: 900 } });
  const req = []; p.on('request', r => /alt|app\.webp|list\.webp|pipeline/.test(r.url()) && req.push(r.url().replace(/.*url=/,'')));
  await p.goto('http://localhost:3270/panat', { waitUntil: 'networkidle' }); await p.addStyleTag({ content: CSS });
  const media = p.locator('#story-software .sw-card__media.has-alt').first();
  await media.evaluate(e => e.scrollIntoView({ block: 'center' })); await p.waitForTimeout(1500);
  const alt = media.locator('.sw-frame__img--alt');
  console.log(mobile ? 'mobile' : 'desktop', 'loaded before hover', await alt.evaluate(e => e.naturalWidth), 'reqs', req);
  if (!mobile) { await p.mouse.move(5,5); await media.screenshot({ path: '/tmp/p2b-tools/h-rest.png' }); await media.hover(); await p.waitForTimeout(1200); await media.screenshot({ path: '/tmp/p2b-tools/h-hover.png' }); }
  await p.close();
}
await b.close();
