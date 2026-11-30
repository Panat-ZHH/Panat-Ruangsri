import { chromium, devices } from '/Users/panat.ruangsri/JARVIS/node_modules/playwright/index.mjs';
const b = await chromium.launch();
for (const base of process.argv.slice(2)) {
  const ctx = await b.newContext({viewport:{width:1440,height:900}}); const page = await ctx.newPage();
  const bad=[]; page.on('response',r=>{if(r.status()>=400)bad.push(r.status()+' '+r.url().slice(0,140))});
  await page.goto(base+'/panat',{waitUntil:'networkidle'}); await page.waitForTimeout(1200);
  await page.mouse.move(720,450);
  const log=[];
  for (let g=0; g<3; g++){ for(let k=0;k<5;k++){await page.mouse.wheel(0,100);await page.waitForTimeout(16);}
    const ys=[]; for(let t=0;t<12;t++){await page.waitForTimeout(200); ys.push(await page.evaluate(()=>Math.round(scrollY)));} log.push(ys.join(','));}
  const info = await page.evaluate(()=>({lenis:document.documentElement.className, max:document.documentElement.scrollHeight-innerHeight, snaps:[...document.querySelectorAll('[data-snap],[data-snap-pin]')].slice(0,4).map(e=>e.tagName+'.'+String(e.className).split(' ')[0]+' '+(e.getBoundingClientRect().top+scrollY|0)+' h'+e.offsetHeight+' pin='+e.dataset.snapPin)}));
  console.log(base, JSON.stringify(info)); console.log(log.join('\n'));
  const c2 = await b.newContext({...devices['iPhone 13']}); const p2=await c2.newPage(); p2.on('response',r=>{if(r.status()>=400)bad.push('m '+r.status()+' '+r.url().slice(0,160))});
  await p2.goto(base+'/panat/hobbys',{waitUntil:'networkidle'}); for(let y=0;y<12000;y+=600){await p2.evaluate(y=>scrollTo(0,y),y);await p2.waitForTimeout(150);} await p2.waitForTimeout(1500);
  console.log('bad responses:', bad.join('\n'));
  await ctx.close(); await c2.close();
}
await b.close();
