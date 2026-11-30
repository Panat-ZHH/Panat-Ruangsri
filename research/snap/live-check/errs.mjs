import { chromium, devices } from '/Users/panat.ruangsri/JARVIS/node_modules/playwright/index.mjs';
const base=process.argv[2]; const shots=process.argv[3];
const PAGES=['/','/panat','/panat/software-developer','/panat/founder','/panat/side-jobs','/panat/hobbys','/panat/legal/privacy','/panat/legal/impressum'];
const b=await chromium.launch(); const errs=[];
for (const [m,opt] of [['d',{viewport:{width:1440,height:900}}],['m',{...devices['iPhone 13']}]]) for (const p of PAGES){
  const c=await b.newContext(opt); const pg=await c.newPage();
  pg.on('console',x=>{if(x.type()==='error')errs.push(`${m} ${p}: ${x.text().slice(0,150)}`)}); pg.on('pageerror',e=>errs.push(`${m} ${p} pageerror ${e}`));
  pg.on('response',r=>{if(r.status()>=400)errs.push(`${m} ${p}: ${r.status()} ${r.url().slice(0,120)}`)});
  await pg.goto(base+p,{waitUntil:'networkidle'}); const h=await pg.evaluate(()=>document.documentElement.scrollHeight);
  for(let y=0;y<h;y+=700){await pg.evaluate(y=>scrollTo(0,y),y);await pg.waitForTimeout(120);} await pg.waitForTimeout(800);
  if (shots && (p==='/'||p==='/panat')) { await pg.evaluate(()=>scrollTo(0,0)); await pg.waitForTimeout(1500); await pg.screenshot({path:`${shots}/${m}${p.replace(/\//g,'_')}.png`}); }
  await c.close(); }
console.log(errs.length?errs.join('\n'):'no console errors / failed requests'); await b.close();
