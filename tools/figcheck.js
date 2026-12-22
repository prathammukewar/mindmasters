/* Draws every packed diagram next to its original and reports any that differ. Figures that were drawn
   again at a readable size (another viewBox) are counted, not compared; test_v27 checks those. Both are softened a
   little first: rounding moves a thin line by a hundredth of a point, which is not a difference anyone can see.
   node tools/figcheck.js <original part14_aops.js> */
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const bank = f => new Function(fs.readFileSync(f, 'utf8') + ';return { b: AOPS_BANK, g: typeof AOPS_GLYPHS === "undefined" ? [] : AOPS_GLYPHS };')();
(async () => {
  const a = bank(process.argv[2]), z = bank(path.resolve(__dirname, '..', 'part14_aops.js')), pairs = []; let all = 0, redrawn = 0;
  const box = s => (s.match(/viewBox=['"]([^'"]*)/) || [])[1];
  const raised = ['amc8#22', 'amc8#466'];   // letters that were hidden under a filled shape, now on top of it
  // the originals point at their letters with a doubled prefix, so no letter ever showed
  const mend = s => s.replace(/#(af\d+_)\1/g, '#$1');
  for (const k of Object.keys(a.b)) a.b[k].forEach((q, i) => (q.figs || []).forEach((f, j) => { all++; if (!/^\s*<svg/.test(f)) return; if (box(f) !== box(z.b[k][i].figs[j]) || raised.includes(k + '#' + i)) { redrawn++; return; } pairs.push([k + '#' + i + '/' + j, mend(f.trim()), z.b[k][i].figs[j].trim().replace(/ d='@(\d+)'/g, (m, n) => " d='" + z.g[+n] + "'")]); }));
  // ten copies with one letter taken out: the comparison has to notice every one of them
  const control = pairs.filter(x => /<use [^>]*\/>/.test(x[1])).slice(0, 10).map(x => ['control ' + x[0], x[1], x[1].replace(/<use [^>]*\/>/, '')]);
  pairs.push(...control);
  const b = await chromium.launch(process.env.MM_CHROMIUM ? { executablePath: process.env.MM_CHROMIUM } : {}); const p = await b.newPage(); await p.setContent('<body></body>');
  const out = [];
  for (let i = 0; i < pairs.length; i += 40) out.push(...await p.evaluate(async list => {
    const draw = s => new Promise((res, rej) => { const im = new Image(); im.onload = () => { const w = Math.min(900, Math.max(60, im.width * 2)), h = Math.max(1, Math.round(w * im.height / im.width)); const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.drawImage(im, 0, 0, w, h); res(soft(x.getImageData(0, 0, w, h))); }; im.onerror = () => rej(new Error('bad svg')); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s); });
    // each pixel becomes the average of the 3 by 3 around it
    const soft = ({ data, width: w, height: h }) => { const o = new Uint8Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let t = 0, n = 0; for (let v = Math.max(0, y - 1); v <= Math.min(h - 1, y + 1); v++) for (let u = Math.max(0, x - 1); u <= Math.min(w - 1, x + 1); u++) { const k = (v * w + u) * 4; t += data[k] + data[k + 1] + data[k + 2]; n += 3; } o[y * w + x] = t / n; } return o; };
    const r = [];
    for (const [id, s, t] of list) { try { const u = await draw(s), v = await draw(t); let big = u.length === v.length ? 0 : -1, max = 0; if (!big) for (let k = 0; k < u.length; k++) { const d = Math.abs(u[k] - v[k]); if (d > max) max = d; if (d > 45) big++; } r.push([id, big, max]); } catch (e) { r.push([id, -1, 0]); } }
    return r;
  }, pairs.slice(i, i + 40)));
  const ctl = out.splice(-control.length), seen = ctl.filter(x => x[1] > 6).length;
  console.log(seen + ' of ' + control.length + ' control copies with a missing letter were caught (pixels changed: ' + ctl.map(x => x[1]).join(', ') + ')');
  const bad = out.filter(([, big, ink]) => big < 0 || big > 6).sort((x, y) => y[1] - x[1]);
  console.log(out.length + ' drawn diagrams compared (' + redrawn + ' drawn again, ' + (all - out.length - redrawn) + ' of ' + all + ' are photos), ' + bad.length + ' differ; largest difference elsewhere ' + Math.max(...out.filter(o => !bad.includes(o)).map(o => o[1])) + ' pixels over the line, strongest ' + Math.max(...out.map(o => o[2])) + ' of 255');
  bad.slice(0, 30).forEach(x => console.log(x.join('  ')));
  await b.close(); process.exitCode = bad.length || out.length < 390 || redrawn > 145 || seen < control.length || !control.length ? 1 : 0;
})();
