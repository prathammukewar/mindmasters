/* Lays out every math problem on a 390 px phone and lists the ones whose text runs off the card,
   and the ones so wide that part of them has to scroll sideways.
   node tools/fit.js   (exits 1 when any run off) */
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch(process.env.MM_CHROMIUM ? { executablePath: process.env.MM_CHROMIUM } : {});
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  await p.goto('file://' + path.resolve(__dirname, '..', 'MindMasters_Academy.html')); await p.waitForTimeout(800);
  const r = await p.evaluate(async () => {
    const seen = {}, bad = [], scroll = [], small = []; let n = 0;
    ROOT.innerHTML = '<div class="screen"><div class="card question-card"><div class="qtext" id="fitQ"></div></div></div>';
    const box = document.getElementById('fitQ'), right = box.getBoundingClientRect().right;
    for (const t of MATH_TOPICS) for (const [gi, q] of t.problems.entries()) {
      if (seen[q.uid]) continue; seen[q.uid] = 1; n++;
      box.innerHTML = fmt(Object.assign({}, q, { figs: null }), q.q);
      fitMath(box);
      const label = q.q.replace(/<[^>]+>/g, '').slice(0, 60);
      if (box.querySelector('.mathscroll') || [...box.querySelectorAll('.katex-display')].some(d => d.scrollWidth > d.clientWidth + 1)) scroll.push(t.id + '#' + gi + '  ' + label);
      else if (box.querySelector('[style*=font-size]')) small.push(gi);
      let over = box.scrollWidth - box.clientWidth;
      if (over <= 0) for (const el of box.querySelectorAll('.katex-base')) { if (!el.closest('.katex-display,.mathscroll')) over = Math.max(over, el.getBoundingClientRect().right - right); }
      if (over > 2) bad.push([t.id + '#' + gi, Math.round(over), label]);
      if (n % 500 === 0) await new Promise(r => setTimeout(r));
    }
    return { n, scroll, small: small.length, bad: bad.sort((a, b) => b[1] - a[1]) };
  });
  console.log(r.n + ' problems laid out, ' + r.bad.length + ' run off the card');
  console.log(r.small + ' had a formula shrunk to fit; ' + r.scroll.length + ' have one that scrolls sideways'); r.scroll.slice(0, 20).forEach(x => console.log('scrolls  ' + x));
  r.bad.slice(0, 40).forEach(x => console.log(x.join('  ')));
  await b.close(); process.exitCode = r.bad.length ? 1 : 0;
})();
