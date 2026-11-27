import { chromium } from 'playwright';
const b = await chromium.launch({ channel: 'chromium' });
for (const [w, vp] of Object.entries({ desktop: { width: 1440, height: 900 }, mobile: { width: 390, height: 844 } })) for (const rm of ['reduce','no-preference']) {
  const p = await b.newPage({ viewport: vp, reducedMotion: rm, isMobile: w==='mobile' });
  await p.goto('http://localhost:3270/panat', { waitUntil: 'networkidle' });
  const n = await p.locator('#story img').count(); const out = [];
  for (let i = 0; i < n; i++) {
    const im = p.locator('#story img').nth(i);
    const info0 = await im.evaluate(e => { const r = e.getBoundingClientRect(); let hid = null; for (let x = e; x; x = x.parentElement) { const s = getComputedStyle(x); if (s.display === 'none') { hid = x.className; break; } } return { hid, w: r.width, h: r.height }; });
    if (info0.hid !== null || info0.w === 0) { out.push(`HIDDEN(${String(info0.hid).slice(0,40)}) ${await im.getAttribute('src').then(s=>decodeURIComponent(s).replace(/.*url=|&w.*/g,''))}`); continue; }
    await im.evaluate(e => e.scrollIntoView({ block: 'center', inline: 'center' })); await p.waitForTimeout(400);
    const ok = await im.evaluate(async e => { if (!e.complete) await new Promise(r => { e.onload = e.onerror = r; setTimeout(r, 5000); }); return e.naturalWidth > 0; });
    const cur = await im.evaluate(e => (e.currentSrc||'').replace(/.*url=/,'').replace(/%2F/g,'/') + ` rendered=${Math.round(e.getBoundingClientRect().width)}px`);
    if (!ok) out.push('BROKEN ' + cur); else out.push('ok ' + cur);
  }
  console.log(`== ${w} ${rm}: ${n} imgs`); console.log(out.filter(x=>!x.startsWith('ok')).join('\n')); console.log(out.filter(x=>x.startsWith('ok')).slice(0,40).join('\n'));
  await p.close();
}
await b.close();
