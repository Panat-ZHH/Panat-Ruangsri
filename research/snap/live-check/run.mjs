import { chromium, devices } from '/Users/panat.ruangsri/JARVIS/node_modules/playwright/index.mjs';
const BASE = process.argv[2] || 'http://localhost:3640';
const PAGES = ['/', '/panat', '/panat/software-developer', '/panat/founder', '/panat/side-jobs', '/panat/hobbys', '/panat/legal/privacy'];
const sampler = `window.__sample=(ms)=>new Promise(r=>{const s=[],t0=performance.now();const f=t=>{s.push([t-t0,scrollY]);if(t-t0<ms)requestAnimationFrame(f);else r(s)};requestAnimationFrame(f)});`;
function analyse(s){const ys=s.map(x=>x[1]);let rev=0,ls=0;for(let i=1;i<ys.length;i++){const d=ys[i]-ys[i-1];if(Math.abs(d)<0.5)continue;const g=Math.sign(d);if(ls&&g!==ls)rev++;ls=g}
 const end=s.at(-1)[0];const tail=s.filter(x=>x[0]>end-700).map(x=>x[1]);const fin=ys.at(-1);return{fin,rev,settled:Math.max(...tail.map(y=>Math.abs(y-fin)))<=1}}
const b = await chromium.launch();
const out=[]; const errs=[];
for (const mode of ['desktop','mobile']) {
  for (const p of PAGES) {
    const ctx = await b.newContext(mode==='desktop'?{viewport:{width:1440,height:900}}:{...devices['iPhone 13']});
    const page = await ctx.newPage();
    page.on('console',m=>{if(m.type()==='error')errs.push(`${mode} ${p}: ${m.text().slice(0,160)}`)});
    page.on('pageerror',e=>errs.push(`${mode} ${p} pageerror: ${String(e).slice(0,160)}`));
    await page.addInitScript(sampler);
    await page.goto(BASE+p,{waitUntil:'networkidle'}); await page.waitForTimeout(1200);
    const vh = await page.evaluate(()=>innerHeight);
    const max = await page.evaluate(()=>document.documentElement.scrollHeight-innerHeight);
    const cdp = mode==='mobile'? await ctx.newCDPSession(page):null;
    let snaps=0, stops=0, bad=[];
    const steps = Math.min(14, Math.max(3, Math.floor(max/(vh*0.55))));
    if (mode==='desktop') await page.mouse.move(720,450);
    for (let i=0;i<steps;i++){
      const before = await page.evaluate(()=>scrollY);
      if (before >= max-5) break;
      const amt = Math.round(vh*(0.35+((i*37)%30)/100));
      if (mode==='desktop'){ for(let k=0;k<Math.round(amt/100);k++){await page.mouse.wheel(0,100);await page.waitForTimeout(16);} }
      else { await cdp.send('Input.synthesizeScrollGesture',{x:190,y:600,yDistance:-amt,gestureSourceType:'touch',speed:1200}); }
      const s = await page.evaluate(()=>__sample(2600));
      const r = analyse(s);
      // position when user input ended ≈ value ~120ms after input stop; snap amount = final - pre-snap value at 140ms
      const pre = s.find(x=>x[0]>=140)?.[1] ?? s[0][1];
      const snapMove = Math.round(r.fin - pre);
      stops++; if (Math.abs(snapMove)>4) snaps++;
      const flags=[]; if(!r.settled)flags.push('not settled'); if(r.rev>1)flags.push('reversals '+r.rev); if(Math.abs(snapMove)>0.3*vh)flags.push('big snap '+snapMove);
      const later = await page.evaluate(()=>__sample(800)); const drift=Math.max(...later.map(x=>Math.abs(x[1]-r.fin))); if(drift>1)flags.push('drift '+Math.round(drift));
      if (Math.round(r.fin) - before < 5 && before < max-10) flags.push('stuck? moved '+Math.round(r.fin-before));
      if (flags.length) bad.push(`@${Math.round(before)}→${Math.round(r.fin)} (${flags.join(', ')})`);
    }
    // header visible check
    const header = await page.evaluate(()=>{const h=document.querySelector('header');if(!h)return 'no header';const r=h.getBoundingClientRect();return `${getComputedStyle(h).position} top=${Math.round(r.top)} h=${Math.round(r.height)}`});
    out.push(`${mode.padEnd(7)} ${p.padEnd(28)} stops=${stops} snapped=${snaps} header=[${header}] ${bad.length?'ISSUES: '+bad.join(' | '):'OK'}`);
    if (p==='/panat'||p==='/') await page.screenshot({path:`/tmp/p6test/${mode}${p.replace(/\//g,'_')}.png`});
    await ctx.close();
  }
}
console.log(out.join('\n')); console.log('ERRORS:', errs.length? errs.join('\n'):'none');
await b.close();
