/* Finds the problems that sit in the banks more than once (AMC 10 and 12 share questions, and the topic banks hold
   copies of contest problems) and writes the list to part23_twins.js, so the app can treat every copy as one problem.
   Run it after any change to a math bank:  node tools/twins.js
   node tools/twins.js --show prints the pairs whose wording differs, for reading through by eye. */
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const app = read('part4_app.js'), end = app.indexOf('  // shared problem identity'); if (end < 0) throw new Error('identity marker missing in part4_app.js');
const w = { console, localStorage: { getItem: () => null, setItem() {} } }; w.window = w; vm.createContext(w);
const DATA = ['part2_mathdata.js', 'part3_chessdata.js', 'part5_engine.js', 'part6_gendata.js', 'part7_vault.js', 'part8_mined.js', 'part10_textbank.js', 'part13_lichess.js', 'part14_aops.js'];
vm.runInContext(DATA.map(read).join('\n;\n') + '\n;\n' + app.slice(0, end) + '\n})();\n;window.TOPICS = MATH_TOPICS;', w);

const untag = q => String(q).replace(/^\s*(?:<b>\[[^\]]*\]<\/b>|\[[^\]]*\])\s*/, '');
// the question without its tag, answer choices and styling
const plain = q => {
  let s = untag(q); const m = s.search(/\(\s*(?:\\[a-z]+\{)?\s*A\s*\}?\s*\)/); if (m > 30) s = s.slice(0, m);
  return s.replace(/\u27E6FIG\d+\u27E7|<[^>]+>|\\begin\{[^}]*\}|\\end\{[^}]*\}/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&[a-z]+;/g, ' ').replace(/\\[dt]frac/g, '\\frac')
    .replace(/(\d)(?:,|\{,\})(?=\d{3})/g, '$1').replace(/\\(?:text\w*|math\w*|left|right|displaystyle|q?quad|hspace|emph|[ ,;:!])/g, ' ').toLowerCase().replace(/([a-z])-(?=[a-z])/g, '$1 ');
};
// the value of the right answer: typed answers as they are, lettered ones read out of the question
const answer = p => {
  if (p.type !== 'mc') return String(p.answer);
  const m = String(p.q).match(new RegExp('\\(\\s*' + 'ABCDE'[p.ci] + '\\s*\\)([^]*?)(?:\\(\\s*' + 'BCDEF'[p.ci] + '\\s*\\)|$)')), v = m ? m[1] : (p.choices || [])[p.ci];
  return v === undefined ? '' : String(v).replace(/\\[dt]frac/g, '\\frac').replace(/\\(?:text\w*|math\w*|q?quad|[ ,;:!])/g, '').replace(/<[^>]+>|[\s${},~\\]/g, '');
};
const tally = a => { const o = new Map(); (a || []).forEach(x => o.set(x, (o.get(x) || 0) + 1)); return o; };
const overlap = (a, b) => { let n = 0, x = 0, y = 0; a.forEach((v, k) => { x += v; n += Math.min(v, b.get(k) || 0); }); b.forEach(v => { y += v; }); return Math.max(x, y) ? n / Math.max(x, y) : 1; };
const list = [], seen = new Set();
w.TOPICS.forEach(t => t.problems.forEach((p, i) => {
  if (seen.has(p)) return; seen.add(p); const s = plain(p.q);
  list.push({ p, at: t.id + '#' + i, s, bare: s.replace(/[^a-z0-9+\-=<>\/^]+/g, ''), ans: answer(p), head: String(p.q).replace(/^\s*<b>\[[^\]]*\]<\/b>\s*/, '').slice(0, 140), sums: (s.match(/\d+|[+\-]/g) || []).sort(), words: tally(s.match(/[a-z]+/g)), parent: null });
}));
const NUM = /^-?\d+$/;
// one of these swapped for its partner makes a new question, even when the answer happens to agree (2012 AMC 10B #9 and 12B #5)
const TURN = ['even', 'odd', 'minimum', 'maximum', 'smallest', 'largest', 'least', 'greatest', 'sin', 'cos', 'tan', 'sum', 'product', 'inscribed', 'circumscribed', 'not', 'rows', 'columns', 'red', 'blue', 'area', 'perimeter', 'volume'];
/* Same right answer first, always. Then either the same numbers with 85% of the same words, or, for longer questions,
   nearly the same words and numbers. One story can carry three questions, so an equal opening is not enough. */
const LOOSE = process.argv.includes('--loose') ? [0.6, 0.5] : [0.8, 0.75];   // --show --loose lists pairs just below the line, to check nothing is missed
const same = (a, b) => {
  const mc = a.p.type === 'mc' && b.p.type === 'mc';
  if (mc ? a.p.ci !== b.p.ci || (NUM.test(a.ans) && NUM.test(b.ans) && a.ans !== b.ans) : a.ans !== b.ans && !(a.head === b.head && a.p.type !== b.p.type)) return '';
  if (a.bare === b.bare) return 'exact';
  if (a.head === b.head && a.p.type !== b.p.type) return 'opening';
  const words = overlap(a.words, b.words), sums = overlap(tally(a.sums), tally(b.sums)), n = Math.min((a.s.match(/[a-z]+/g) || []).length, (b.s.match(/[a-z]+/g) || []).length);
  if (TURN.some(t => (a.words.get(t) || 0) !== (b.words.get(t) || 0))) return '';
  if (n >= 4 && sums === 1 && words >= 0.85) return 'numbers';
  // several parts of one long question sit side by side in a bank: there the last numbers must agree as well
  const last = x => (x.s.match(/\d+/g) || []).slice(-2).join(), parts = a.at.split('#')[0] === b.at.split('#')[0] && last(a) !== last(b);
  if (n >= 14 && words >= LOOSE[0] && sums >= LOOSE[1] && !parts) return 'words';
  return '';
};
const root = x => { while (x.parent) x = x.parent; return x; };
const byAnswer = new Map(), pairs = [];
for (const x of list) {
  const keys = new Set(['V' + x.ans, 'H' + x.head]); if (x.p.type === 'mc') keys.add('L' + x.p.ci);
  for (const k of keys) {
    const l = byAnswer.get(k) || byAnswer.set(k, []).get(k);
    for (const o of l) { if (root(o) === root(x)) continue; const why = same(o, x); if (why) { pairs.push([o, x, why]); const a = root(o), b = root(x); if (list.indexOf(a) < list.indexOf(b)) b.parent = a; else a.parent = b; } }
    l.push(x);
  }
}
const label = x => (String(x.p.q).match(/\[([^\]]*#\d+)\]/) || [])[1] || x.at;
// copies reworded too much for the rule above, each read by eye (from --show --loose)
const ALSO = [['2008 AMC 10B · #5', '2008 AMC 12B · #7'], ['2006 AMC 8 · #15', 'prealg#605'], ['2000 AMC 12 · #11', '2000 AMC 10 · #15', 'interalg#124'], ['1992 AIME · #3', 'algebra#1930'],
  ['2007 AMC 12B · #24', '2007 AMC 10B · #25'], ['2002 AMC 10A · #7', '2002 AMC 12A · #7'], ['2004 AMC 12A · #8', '2004 AMC 10A · #9'], ['2007 AMC 12A · #10', 'geometry#876'], ['2015 AMC 12A · #6', '2015 AMC 10A · #8'],
  ['2017 AMC 12A · #10', '2017 AMC 10A · #15'], ['1988 AIME · #15', 'counting#835'], ['2015 AMC 12A · #23', '2015 AMC 10A · #25', 'geometry#1054'], ['2019 AMC 12B · #4', '2019 AMC 10B · #6'], ['2001 AMC 12 · #6', '2001 AMC 10 · #13'],
  ['1984 AIME · #3', '1984 AIME #3'], ['1987 AIME · #2', '1987 AIME #2'], ['1987 AIME · #5', '1987 AIME #5'], ['1988 AIME · #4', '1988 AIME #4'], ['1984 AIME · #8', 'precalc#91'], ['2011 AIME I · #13', 'precalc#271'], ['2002 AMC 12A · #24', 'precalc#321']];
const byName = new Map(); list.forEach(x => { byName.set(x.at, x); byName.set(label(x), x); });
ALSO.forEach(names => { const xs = names.map(n => { const x = byName.get(n); if (!x) throw new Error('no problem called ' + n); return x; }); if (new Set(xs.map(x => x.ans)).size > 1 && !xs.every(x => x.p.type === 'mc')) console.error('check answers', names, xs.map(x => x.ans)); xs.slice(1).forEach(x => { const a = root(xs[0]), b = root(x); if (a !== b) { if (list.indexOf(a) < list.indexOf(b)) b.parent = a; else a.parent = b; } }); });
const groups = new Map(); list.forEach(x => { const r = root(x); if (r !== x) (groups.get(r) || groups.set(r, [r.at]).get(r)).push(x.at); });
const out = [...groups.values()].map(g => g.join(' '));
const only = (a, b) => { const o = []; a.words.forEach((v, k) => { const d = v - (b.words.get(k) || 0); if (d > 0) o.push(k + (d > 1 ? 'x' + d : '')); }); return o.join(' ') || '-'; };
if (process.argv.includes('--show')) pairs.filter(p => p[2] !== 'exact').forEach(([a, b, why]) => console.log(why + '  ' + label(a) + ' (' + a.ans + ')  ' + label(b) + ' (' + b.ans + ')\n   only in the first: ' + only(a, b) + '\n   only in the second: ' + only(b, a) + '\n   numbers: ' + (overlap(tally(a.sums), tally(b.sums)) === 1 ? 'same' : a.sums.join(' ') + ' | ' + b.sums.join(' '))));
else {
  fs.writeFileSync(path.join(ROOT, 'part23_twins.js'), '/* Problems that sit in the banks more than once, as topic#position. Written by tools/twins.js; do not edit by hand. */\nconst TWINS = ' + JSON.stringify(out).replace(/","/g, '",\n"') + ';\n');
  const contest = new Set(list.filter(x => /(AMC|AIME)/.test((String(x.p.q).match(/^\s*(?:<b>)?\[([^\]]*)\]/) || [])[1] || '')).map(root)).size, n = list.filter(x => !x.parent).length;
  console.log(list.length + ' entries, ' + n + ' different problems (' + contest + ' from the AMC and AIME), ' + out.length + ' with copies');
}
const why = {}; pairs.forEach(p => { why[p[2]] = (why[p[2]] || 0) + 1; }); console.error(JSON.stringify(why));
