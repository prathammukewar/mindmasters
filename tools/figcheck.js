/* Draws every packed diagram next to its original and reports any that differ. Both are blurred a
   little first: rounding moves a thin line by a hundredth of a point, which is not a difference anyone can see.
   node tools/figcheck.js <original part14_aops.js> */
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const bank = f => new Function(fs.readFileSync(f, 'utf8') + ';return { b: AOPS_BANK, g: typeof AOPS_GLYPHS === "undefined" ? [] : AOPS_GLYPHS };')();
(async () => {
  const a = bank(process.argv[2]), z = bank(path.resolve(__dirname, '..', 'part14_aops.js')), pairs = []; let all = 0, same = 0;
  for (const k of Object.keys(a.b)) a.b[k].forEach((q, i) => (q.figs || []).forEach((f, j) => { all++; if (/^\s*<svg/.test(f)) pairs.push([k + '#' + i + '/' + j, f.trim(), z.b[k][i].figs[j].trim().replace(/ d='@(\d+)'/g, (m, n) => " d='" + z.g[+n] + "'")]); }));
  // ten copies with one letter taken out: the comparison has to notice every one of them
  const control = pairs.filter(x => /<use [^>]*\/>/.test(x[1])).slice(0, 10).map(x => ['control ' + x[0], x[1], x[1].replace(/<use [^>]*\/>/, '')]);
  pairs.push(...control);
  const b = await chromium.launch(process.env.MM_CHROMIUM ? { executablePath: process.env.MM_CHROMIUM } : {}); const p = await b.newPage(); await p.setContent('<body></body>');
  const out = [];
  for (let i = 0; i < pairs.length; i += 40) out.push(...await p.evaluate(async list => {
    const draw = s => new Promise((res, rej) => { const im = new Image(); im.onload = () => { const w = Math.min(900, Math.max(60, im.width * 2)), h = Math.max(1, Math.round(w * im.height / im.width)); const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.filter = 'blur(1.2px)'; x.drawImage(im, 0, 0, w, h); res(x.getImageData(0, 0, w, h)); }; im.onerror = () => rej(new Error('bad svg')); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s); });
    const r = [];
    for (const [id, s, t] of list) { try { const u = await draw(s), v = await draw(t); let big = 0, ink = 0; for (let k = 0; k < u.data.length; k += 4) { const d = Math.max(Math.abs(u.data[k] - v.data[k]), Math.abs(u.data[k + 1] - v.data[k + 1]), Math.abs(u.data[k + 2] - v.data[k + 2])); if (d > 60) big++; if (u.data[k] < 200) ink++; } r.push([id, big, ink]); } catch (e) { r.push([id, -1, 0]); } }
    return r;
  }, pairs.slice(i, i + 40)));
  const seen = out.splice(-control.length).filter(x => x[1] > 6).length;
  console.log(seen + ' of ' + control.length + ' control copies with a missing letter were caught');
  const bad = out.filter(([, big, ink]) => big < 0 || big > 6).sort((x, y) => y[1] - x[1]);
  console.log(out.length + ' drawn diagrams compared (' + (all - out.length) + ' of ' + all + ' figures are photos), ' + bad.length + ' differ; largest difference elsewhere ' + Math.max(...out.filter(o => !bad.includes(o)).map(o => o[1])) + ' pixels');
  bad.slice(0, 30).forEach(x => console.log(x.join('  ')));
  await b.close(); process.exitCode = bad.length || out.length < 500 || seen < control.length || !control.length ? 1 : 0;
})();
