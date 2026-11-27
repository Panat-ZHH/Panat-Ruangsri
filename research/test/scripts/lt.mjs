import { chromium } from 'playwright';
const b = await chromium.launch({ channel: 'chromium', args: ['--ignore-gpu-blocklist'] });
const run = async (label, url, vp, mobile, fromStory) => {
  const p = await b.newPage({ viewport: vp, isMobile: mobile, hasTouch: mobile });
  await p.goto(url, { waitUntil: 'networkidle' });
  if (fromStory) { const top = await p.evaluate(() => document.querySelector('#story').getBoundingClientRect().top + scrollY); await p.evaluate(y => scrollTo(0, y), top); await p.waitForTimeout(1500); }
  const cdp = await p.context().newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await cdp.send('Performance.enable'); const m0 = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m => [m.name, m.value]));
  const r = await p.evaluate(async () => {
    const lts = []; const po = new PerformanceObserver(l => l.getEntries().forEach(e => lts.push(e.duration))); po.observe({ type: 'longtask', buffered: false });
    const start = scrollY, end = document.documentElement.scrollHeight - innerHeight, T = 15000, t0 = performance.now();
    await new Promise(res => { const step = () => { const k = Math.min(1, (performance.now() - t0) / T); scrollTo(0, start + (end - start) * k); k < 1 ? setTimeout(step, 16) : res(); }; step(); });
    await new Promise(r => setTimeout(r, 300)); po.disconnect();
    return { distancePx: end - start, longTasks: lts.length, maxLongTaskMs: Math.round(Math.max(0, ...lts)), blockingMs: Math.round(lts.reduce((s, d) => s + d - 50, 0)) };
  });
  const m1 = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m => [m.name, m.value]));
  r.scriptS = +(m1.ScriptDuration - m0.ScriptDuration).toFixed(2); r.layoutS = +(m1.LayoutDuration - m0.LayoutDuration).toFixed(2); r.styleS = +(m1.RecalcStyleDuration - m0.RecalcStyleDuration).toFixed(2); r.taskS = +(m1.TaskDuration - m0.TaskDuration).toFixed(2);
  console.log(label, JSON.stringify(r)); await p.close();
};
const D = { width: 1440, height: 900 }, M = { width: 390, height: 844 };
await run('after story desktop', 'http://localhost:3270/panat', D, false, true);
await run('after story mobile', 'http://localhost:3270/panat', M, true, true);
await run('baseline founder desktop (before)', 'http://localhost:3271/panat/founder', D, false, false);
await run('baseline founder mobile (before)', 'http://localhost:3271/panat/founder', M, true, false);
await b.close();
