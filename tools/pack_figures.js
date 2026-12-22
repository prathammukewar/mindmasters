/* Shrinks the diagrams inside part14_aops.js. Safe to run again after adding problems.
     node tools/pack_figures.js
   - drops decimals no screen can show (0.05 pt on wide diagrams, 0.005 pt on small ones)
   - stores each letter shape once in AOPS_GLYPHS; a figure points at it with d='@12'
     and figSvg() in part4_app.js puts the shape back when the problem is drawn
   Problem text, answers and order are never touched: progress is saved by position. */
const fs = require('fs'), path = require('path'), vm = require('vm'), zlib = require('zlib');
const FILE = path.join(__dirname, '..', 'part14_aops.js');
const src = fs.readFileSync(FILE, 'utf8');
const ctx = vm.createContext({});
vm.runInContext(src + '\n;globalThis.B = AOPS_BANK; globalThis.T = AOPS_TOPICS; globalThis.G = typeof AOPS_GLYPHS === "undefined" ? [] : AOPS_GLYPHS;', ctx);
const bank = JSON.parse(JSON.stringify(ctx.B)), shapes = ctx.G.slice(), at = new Map(shapes.map((d, i) => [d, i]));
const short = (n, k) => {
  let s = (+n).toFixed(k);
  if (s.includes('.')) s = s.replace(/0+$/, '').replace(/\.$/, '');
  s = s.replace(/^(-?)0\./, '$1.');
  return s === '-0' || s === '-' || s === '' ? '0' : s;
};
const NUM = /-?(?:\d+\.\d*|\.\d+|\d+)(?:e-?\d+)?/g;
const seen = new Map();
function pack(f) {
  if (!f.includes('<svg')) return f;
  if (seen.has(f)) return seen.get(f);
  const wide = +(f.match(/<svg[^>]*?width='([\d.]+)pt'/) || [])[1] >= 200;
  const out = f
    .replace(/(<path[^>]*?) d='([^'@]*)'/g, (m, head, d) => {
      const letter = / id='/.test(head);
      const v = d.replace(NUM, n => short(n, letter || !wide ? 2 : 1));
      if (!letter) return head + " d='" + v + "'";
      if (!at.has(v)) { at.set(v, shapes.length); shapes.push(v); }
      return head + " d='@" + at.get(v) + "'";
    })
    .replace(/ (x|y|cx|cy|r|stroke-width)='([^']*)'/g, (m, a, v) => ' ' + a + "='" + v.replace(NUM, n => short(n, 3)) + "'")
    .replace(/transform='([^']*)'/g, (m, v) => "transform='" + v.replace(NUM, n => short(n, 5)) + "'")
    .replace(/>\s+</g, '><');
  seen.set(f, out);
  return out;
}
let figures = 0;
for (const list of Object.values(bank)) for (const p of list) if (p.figs) p.figs = p.figs.map(f => { figures++; return pack(f); });
// everything except the figures must be exactly what it was
const bare = b => JSON.stringify(b, (k, v) => k === 'figs' ? v.length : v);
if (bare(bank) !== bare(ctx.B)) throw new Error('something other than a figure changed');
const start = src.indexOf('const AOPS_BANK = '), topics = src.indexOf('const AOPS_TOPICS = ');
let head = src.slice(0, start).replace(/const AOPS_GLYPHS = .*?;\n/s, '');
const out = head + 'const AOPS_GLYPHS = ' + JSON.stringify(shapes) + ';\nconst AOPS_BANK = ' + JSON.stringify(bank) + ';\n' + src.slice(topics);
if (/<\/script|<!--/i.test(out)) throw new Error('would break the page');
fs.writeFileSync(FILE, out);
const kb = s => Math.round(zlib.gzipSync(s, { level: 6 }).length / 1024);
console.log(figures + ' figures, ' + shapes.length + ' letter shapes. ' + (src.length / 1e6).toFixed(1) + ' MB to ' + (out.length / 1e6).toFixed(1) + ' MB, compressed ' + kb(src) + ' KB to ' + kb(out) + ' KB');
