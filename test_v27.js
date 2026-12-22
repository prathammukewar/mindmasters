/* v27 E2E: signing up while the page downloads, honest problem counts, typed answers,
   practice tests you can move around in, one Daily Challenge a day, streaks that need
   practice, promotions to a knight, problem previews and result links for teachers,
   packed figures, and drawn chess pieces */
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'), http = require('http');
(async () => {
  const FILE = 'file://' + path.resolve('MindMasters_Academy.html');
  const ok = m => console.log('ok:', m);
  const fail = m => { console.log('FAIL:', m); process.exitCode = 1; };
  const check = (good, m, extra) => good ? ok(m) : fail(m + (extra === undefined ? '' : ' :: ' + JSON.stringify(extra).slice(0, 300)));
  const errors = [];
  const watch = p => { p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); }); p.on('pageerror', e => errors.push(String(e))); return p; };
  const browser = await chromium.launch(process.env.MM_CHROMIUM ? { executablePath: process.env.MM_CHROMIUM } : {});
  const fresh = async (w, h) => watch(await (await browser.newContext({ viewport: { width: w || 1000, height: h || 950 } })).newPage());

  // ---- sign up while the rest of the page is still on its way ----
  const html = fs.readFileSync('MindMasters_Academy.html');
  const cut = html.indexOf('</script>', html.indexOf('id="early"')) + 9;
  check(cut < 160 * 1024, 'the sign-up screen needs only the first ' + Math.round(cut / 1024) + ' KB of the page');
  let release;
  const srv = http.createServer((q, r) => {
    if (q.url !== '/') { r.writeHead(404); r.end(); return; }
    r.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    r.write(html.slice(0, cut + 2000)); release = () => r.end(html.slice(cut + 2000));
  }).listen(0);
  const url = 'http://localhost:' + srv.address().port + '/';
  const slow = async () => { const p = await (await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' })).newPage(); p.on('pageerror', e => errors.push(String(e))); p.goto(url, { waitUntil: 'commit' }).catch(() => {}); await p.waitForSelector('#nameInput', { timeout: 15000 }); return p; };
  let p = await slow();
  await p.fill('#nameInput', 'Zoe'); await p.click('.avatar-pick >> nth=1'); await p.click('#startBtn');
  check(/Almost ready, Zoe/.test(await p.textContent('#screen-root')), 'Start works before the app has arrived');
  release(); await p.waitForFunction(() => typeof S !== 'undefined' && S.name, null, { timeout: 30000 }); await p.waitForTimeout(500);
  let r = await p.evaluate(() => ({ n: S.name, a: S.avatar, quest: !!(Q && Q.isOnboard), users: Object.keys(authUsers()).length }));
  check(r.n === 'Zoe' && r.a === '🦊' && r.quest && r.users === 1, 'the name and face carry into the app, which opens on the first problems', r);
  await p.close();
  p = await slow();
  await p.fill('#nameInput', 'Mid'); await p.evaluate(() => { document.getElementById('nameInput').dataset.mark = '1'; });
  release(); await p.waitForSelector('#pwToggle', { timeout: 30000 });
  r = await p.evaluate(() => ({ v: document.getElementById('nameInput').value, same: document.getElementById('nameInput').dataset.mark, about: !!document.getElementById('aboutLink') }));
  check(r.v === 'Mid' && r.same === '1' && r.about, 'a half-typed name survives the app loading underneath it', r);
  await p.click('#startBtn'); await p.waitForTimeout(500);
  check((await p.evaluate(() => S.name)) === 'Mid', 'and Start then works as usual');
  await p.close(); srv.close();

  // ---- one problem counts once ----
  p = await fresh(); await p.goto(FILE); await p.fill('#nameInput', 'Ira'); await p.click('#startBtn'); await p.waitForTimeout(400);
  await p.evaluate(() => { S.onboarded = 1; S.tourDone = 1; Q = null; save(); showHome(); });
  r = await p.evaluate(() => {
    const total = trackStats('math').total, listed = MATH_TOPICS.reduce((a, t) => a + t.problems.length, 0), uniq = new Set(MATH_TOPICS.flatMap(t => t.problems.map(q => q.uid))).size;
    const uid = Object.keys(UID_INDEX).find(u => UID_INDEX[u].length > 1 && refItem(UID_INDEX[u][0]).type === 'mc'), [tid, gi] = UID_INDEX[uid][0];
    Q = { topicId: tid, entries: [{ item: refItem([tid, gi]), gi }], i: 0, target: 1, correctThisRun: 0, xpThisRun: 0, eloStart: 800, name: 'x', track: 'math' };
    renderQuestion(false); grade(true, Q.entries[0].item);
    return { total, listed, uniq, done: trackStats('math').done, places: UID_INDEX[uid].length };
  });
  check(r.total === r.uniq && r.total < r.listed && r.total > 8400 && r.total < 8600 && r.done === 1 && r.places > 1, 'the math total counts different problems (' + r.total + '), and solving one shared by ' + r.places + ' arenas counts once', r);
  r = await p.evaluate(() => { const f = n => topicItems('amc8').find(q => q.q.includes('[2006 AMC 8 · #' + n + ']')).uid; return [f(14), f(15), f(16)]; });
  check(new Set(r).size === 3, 'three problems about one story are three problems', r);
  r = await p.evaluate(() => { const it = topicItems('amc8')[7]; S.reviewQueue = { 999999: { t: 'amc8', gi: 7, track: 'math', due: '2020-01-01' } }; const d = reviewDue(); return { n: d.length, uid: d[0] && d[0].uid === it.uid, key: !!S.reviewQueue[it.uid], old: !!S.reviewQueue[999999] }; });
  check(r.n === 1 && r.uid && r.key && !r.old, 'a review saved by an older version still comes back', r);

  // ---- typed answers ----
  r = await p.evaluate(() => [['.5', '1/2'], ['1 1/2', '3/2'], ['-1 1/2', '-3/2'], ['\u22127', '-7'], ['1,200', '1200'], ['$36', '36'], ['25%', '25'], ['x = 4', '4'], ['540 degrees', '540'], ['3⁄8', '3/8'], ['0.75', '3/4'], ['6/8', '3/4']].filter(([a, b]) => !answersMatch(a, b)));
  check(!r.length, 'typed answers are read the way a student writes them', r);
  r = await p.evaluate(() => [['11/2', '3/2'], ['12', '1200'], ['abc', '4'], ['1/0', '0'], ['', '0'], ['3 4', '34/1000']].filter(([a, b]) => answersMatch(a, b)));
  check(!r.length, 'and wrong ones stay wrong', r);
  r = await p.evaluate(() => {
    let tid, gi; for (const t of MATH_TOPICS) { gi = t.problems.findIndex(q => q.type === 'num' && q.answer === '1/3'); if (gi >= 0) { tid = t.id; break; } }
    Q = { topicId: tid, entries: [{ item: refItem([tid, gi]), gi }], i: 0, target: 1, correctThisRun: 0, xpThisRun: 0, eloStart: 800, name: 'x', track: 'math' }; renderQuestion(false); return tid + '#' + gi; });
  await p.fill('#numAns', 'one third'); await p.click('#numGo');
  let note = await p.textContent('#numNote'); check(/Type a number/.test(note) && !(await p.$('.feedback.show')), 'words get a nudge and do not use a try', note);
  await p.fill('#numAns', '0.33'); await p.click('#numGo');
  note = await p.textContent('#numNote'); check(/fraction/.test(note) && !(await p.$('.feedback.show')), 'a rounded 0.33 for 1/3 is asked for as a fraction', note);
  await p.fill('#numAns', '1/3'); await p.click('#numGo'); await p.waitForTimeout(200);
  check(!!(await p.$('.feedback.good')), 'and 1/3 is then right the first time');

  // ---- practice tests ----
  await p.evaluate(() => { Q = null; showTestPicker('amc8'); }); await p.click('.contestbtn'); await p.waitForTimeout(200);
  const ans = () => p.evaluate(() => T.entries.slice(0, 6).map(e => (e.ans || '-') + (e.mark ? '*' : '')).join(' ') + ' @' + T.i);
  await p.click('.choice >> nth=1'); await p.click('.choice >> nth=2');
  check(await ans() === 'C - - - - - @0', 'an answer can be changed on the spot', await ans());
  await p.click('#testNext'); await p.click('.choice >> nth=0'); await p.click('.choice >> nth=0');
  check(await ans() === 'C - - - - - @1', 'tapping an answer again clears it', await ans());
  await p.click('#testMark'); await p.keyboard.press('ArrowRight'); await p.keyboard.press('d'); await p.keyboard.press('ArrowLeft');
  check(await ans() === 'C -* D - - - @1', 'mark for later, letters to answer, arrows to move', await ans());
  await p.click('.testcell >> nth=0'); check((await p.$eval('.choice.picked', b => b.dataset.ci)) === '2' && /2 of 25 answered/.test(await p.textContent('#testCount')), 'the grid jumps to a question with its answer still showing');
  await p.click('#quitBtn'); await p.click('#mmYes'); await p.evaluate(() => showHome());
  check(/in progress/.test(await p.textContent('.draftcard')) && /2 of 25 answered/.test(await p.textContent('.draftcard')), 'leaving keeps the test, and the home screen offers it back');
  await p.reload(); await p.waitForSelector('#draftGo'); await p.click('#draftGo'); await p.waitForTimeout(200);
  check(await ans() === 'C -* D - - - @0', 'it survives closing the app', await ans());
  await p.click('.testcell >> nth=24'); await p.click('#testFinish');
  const dlg = await p.evaluate(() => ({ t: document.querySelector('.mbox').textContent, role: document.querySelector('.mbox').getAttribute('role'), f: document.activeElement.id }));
  check(/23 questions are blank/.test(dlg.t) && /1 is still marked/.test(dlg.t) && dlg.role === 'alertdialog' && dlg.f === 'mmNo', 'Finish says what is still blank or marked before it scores', dlg);
  await p.keyboard.press('Escape'); check(!(await p.$('.mmodal')) && await p.evaluate(() => !T.done), 'Escape goes back to the test');
  await p.click('#testFinish'); await p.click('#mmYes'); await p.waitForTimeout(300);
  check(/Score:/.test(await p.textContent('#screen-root')) && await p.evaluate(() => S.testDraft === null), 'then it is scored and the draft is gone');
  await p.evaluate(() => { startTest('aime', CONTESTS.aime[3]); }); await p.fill('#numAns', '12'); await p.evaluate(() => { T.endsAt = Date.now() - 1; }); await p.waitForTimeout(900);
  check(await p.evaluate(() => T.done && T.entries[0].ans === '12') && /Time ran out/.test(await p.textContent('#screen-root')), 'when time runs out, a half-typed answer still counts');
  check(await p.evaluate(() => { const c = CONTESTS.amc10[0]; T = { topicId: 'amc10', contest: c, i: 0, done: false, entries: c.probs.map(x => ({ item: topicItems('amc10')[x.gi], gi: x.gi, n: x.n, ans: null })) }; T.entries.forEach((e, k) => { if (k < 17) e.ans = 'ABCDE'[e.item.ci]; }); finishTest(false); return !/qualified for the AIME/.test(document.getElementById('screen-root').textContent); }), 'an AMC 10 score of 114 is not told it would have qualified');

  // ---- the Daily Challenge is one go; streaks need an answer ----
  r = await p.evaluate(() => { S.dailyDoneOn = ''; const c = S.dailyCount; startDaily(); grade(false, Q.entries[0].item); const first = S.dailyDoneOn === todayStr() && S.dailyCount === c; Q = null; showHome(); startDaily(); return { first, again: Q === null }; });
  check(r.first && r.again, 'a missed Daily Challenge is used up for the day and not counted as won', r);
  r = await p.evaluate(() => { S.freezes = 0; S.repairOffer = null; S.lastGift = todayStr(); S.streak = 4; S.lastActive = daysAgoStr(1); openDay(); const held = [S.streak, S.lastActive === todayStr()]; touchStreak(); const extended = S.streak; S.streak = 4; S.lastActive = daysAgoStr(3); const shown = streakNow(); openDay(); return { held, extended, shown, now: S.streak, offer: S.repairOffer && S.repairOffer.prev }; });
  check(r.held[0] === 4 && r.held[1] === false && r.extended === 5, 'opening the app keeps a streak as it is, and an answer extends it', r);
  check(r.shown === 0 && r.now === 0 && r.offer === 4, 'a broken streak reads 0 and can be repaired that day', r);

  // ---- a puzzle that needs a knight, not a queen ----
  r = await p.evaluate(() => { for (const m of CHESS_MODULES) { const gi = m.items.findIndex(x => x.line && x.line.some((mv, i) => i % 2 === 0 && /n/i.test(mv[2] || ''))); if (gi >= 0) { Q = { topicId: m.id, entries: [{ item: m.items[gi], gi }], i: 0, target: 1, correctThisRun: 0, xpThisRun: 0, eloStart: 800, name: 'x', track: 'chess' }; renderQuestion(false); return { id: m.id + '#' + gi, line: m.items[gi].line }; } } return null; });
  if (!r) fail('no underpromotion puzzle found'); else {
    for (let k = 0; k < r.line.length; k += 2) { const [a, b] = r.line[k]; await p.evaluate(([a, b]) => { tapPuzzle(sqIdx(a)); tapPuzzle(sqIdx(b)); }, [a, b]); await p.waitForTimeout(1700); }
    check(!!(await p.$('.feedback.good')), 'a pawn becomes a knight when the winning line needs one (' + r.id + ')', r.line);
  }
  check(await p.$$eval('#board .pc svg', a => a.length > 4) && !/[♔-♟]/.test(await p.textContent('#board')), 'chess pieces are drawn, not font symbols');
  // ---- a game in progress waits ----
  r = await p.evaluate(() => { startChessMatch(); tapMatch(sqIdx('e2')); tapMatch(sqIdx('e4')); return true; }); await p.waitForTimeout(700);
  await p.click('#backBtn'); await p.click('#goMatch'); await p.waitForTimeout(200);
  check(await p.evaluate(() => CM.moves === 1), 'leaving a chess match and coming back finds the same position');

  // ---- figures ----
  r = await p.evaluate(() => { let n = 0, bad = 0; MATH_TOPICS.forEach(t => t.problems.forEach(q => (q.figs || []).forEach(f => { n++; const s = figSvg(f); if (/='@/.test(s) || / d=''/.test(s) || !/^<(svg|img)/.test(s.trim())) bad++; }))); return { n, bad, nofig: MATH_TOPICS.flatMap(t => t.problems).filter(q => q.nofig).length }; });
  check(r.n > 1000 && !r.bad && r.nofig === 4, 'all ' + r.n + ' diagrams unpack', r);

  // ---- phones: long choices wrap, wide formulas shrink ----
  { const ph = await fresh(390, 844); await ph.goto(FILE); await ph.fill('#nameInput', 'Lu'); await ph.click('#startBtn'); await ph.waitForTimeout(400);
    r = await ph.evaluate(() => { S.onboarded = 1; S.tourDone = 1; const at = (tid, re) => { const gi = topicItems(tid).findIndex(q => re.test(q.q)); Q = { topicId: tid, entries: [{ item: topicItems(tid)[gi], gi }], i: 0, target: 1, correctThisRun: 0, xpThisRun: 0, eloStart: 800, name: 'x', track: 'math' }; renderQuestion(false); const box = document.querySelector('.qtext'), edge = box.getBoundingClientRect().right; return { over: Math.round(Math.max(...[...box.querySelectorAll('.katex-base')].map(b => b.getBoundingClientRect().right)) - edge), page: document.documentElement.scrollWidth - innerWidth }; }; const out = [at('amc12', /2016 AMC 12A · #5\]/), at('amc8', /2024 AMC 8 · #1\]/)]; Q = null; showHome(); const bar = document.getElementById('topbar'); const td = document.querySelector('.todaycard'); out.push({ over: Math.round(Math.max(...[...td.querySelectorAll('*')].map(c => c.getBoundingClientRect().right)) - td.getBoundingClientRect().right + 10), page: 0 }); out.push({ over: Math.round(Math.max(...[...bar.querySelectorAll('.chip')].map(c => c.getBoundingClientRect().right)) - bar.getBoundingClientRect().right + 10), page: document.documentElement.scrollWidth - innerWidth }); return out; });
    check(r.every(x => x.over <= 2 && x.page <= 0), 'on a phone, long answer choices wrap, a wide formula shrinks, and the top bar and Today card fit', r);
    await ph.evaluate(() => { const gi = topicItems('amc8').findIndex(q => /2023 AMC 8 · #12\]/.test(q.q)); Q = { topicId: 'amc8', entries: [{ item: topicItems('amc8')[gi], gi }], i: 0, target: 1, correctThisRun: 0, xpThisRun: 0, eloStart: 800, name: 'x', track: 'math' }; renderQuestion(false); grade(false, Q.entries[0].item); }); await ph.waitForTimeout(1200);
    r = await ph.evaluate(() => ({ next: Math.round(document.getElementById('nextBtn').getBoundingClientRect().bottom), nav: Math.round(document.getElementById('bottomnav').getBoundingClientRect().top) }));
    check(r.next <= r.nav, 'after an answer on a phone, the solution and the Next button scroll into view above the menu', r); await ph.close(); }

  // ---- diagrams: every letter is there, and none is so small that its letters cover it ----
  r = await p.evaluate(() => { let n = 0; const lost = [], small = []; Object.values(AOPS_BANK).forEach(l => l.forEach(q => (q.figs || []).forEach(f => { if (!/^\s*<svg/.test(f)) return; n++;
      const s = figSvg(f), at = (q.q.match(/\[[^\]]*#\d+\]/) || ['?'])[0], ids = new Set([...s.matchAll(/ id=['"]([^'"]+)/g)].map(m => m[1]));
      if ([...s.matchAll(/(?:href=['"]#|url\(#)([^'")]+)/g)].some(m => !ids.has(m[1]))) lost.push(at);
      const [, w, h] = s.match(/<svg[^>]*?width=['"]([\d.]+)[^>]*?height=['"]([\d.]+)/) || [0, 0, 0]; if (Math.max(w, h) < (/<use/.test(s) ? 50 : 30)) small.push(at + ' ' + w); }))); return { n, lost: lost.slice(0, 5), small: small.slice(0, 5) }; });
  check(r.n > 500 && !r.lost.length && !r.small.length, 'every drawn diagram has all its letters and is drawn big enough to read', r);
  r = await p.evaluate(async () => { const gi = topicItems('amc8').findIndex(q => /2015 AMC 8 · #12\]/.test(q.q)); Q = { topicId: 'amc8', entries: [{ item: topicItems('amc8')[gi], gi }], i: 0, target: 1, correctThisRun: 0, xpThisRun: 0, eloStart: 800, lesson: '', name: 'Fig', icon: '', track: 'math', isDaily: false }; renderQuestion(false); await new Promise(z => setTimeout(z, 200));
    const f = document.querySelector('.asyfig-zoom'); f.focus(); const press = key => (document.activeElement || document.body).dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })); const w = f.getBoundingClientRect().width;
    press('Enter'); const open = !!document.getElementById('figZoom'); press('Enter'); return { w: Math.round(w), open, shut: !document.getElementById('figZoom'), still: !!document.querySelector('.choice:not([disabled])') }; });
  check(r.w >= 250 && r.w <= 470 && r.open && r.shut && r.still, 'the cube in 2015 AMC 8 #12 shows at a sensible size, and Enter opens and closes the large view', r);

  r = await p.evaluate(() => { setNav('chess'); startTest('amc8', CONTESTS.amc8[1]); const on = document.querySelector('#bottomnav .on, #bottomnav .active, #bottomnav [aria-current]'); const t = on && on.textContent.trim(); stopTestTimer(); T = null; delete S.testDraft; save(); showHome(); return t; });
  check(r === 'Math', 'a practice test lights up Math in the menu', r);

  r = await p.evaluate(() => { const all = Object.values(CONTESTS).flat(); const t = MATH_TOPICS.find(x => x.id === 'aime').problems; return { n: all.length, short: all.filter(c => c.probs.length !== c.expected).map(c => c.name), len: t.length, y24: t.slice(29, 56).map(q => q.answer).join(), vague: t.filter(q => /AIME 2024/.test(q.q)).length }; });
  check(r.n === 193 && !r.short.length, 'all 193 practice tests have every problem', JSON.stringify([r.n, r.short]));
  check(r.len === 1020 && !r.vague && r.y24 === '204,113,371,385,110,104,721,25,809,116,104,294,540,197,480,73,468,23,321,211,236,45,33,80,55,699,902', 'the 2024 AIME problems kept their places, so old progress still points at the right ones', JSON.stringify(r));

  r = await p.evaluate(() => { const at = (id, l) => { const t = MATH_TOPICS.find(x => x.id === id); const i = t.problems.findIndex(q => q.q.includes('[' + l + ']')); return [t.problems[i], i]; };
    const same = (a, b) => at(...a)[0].uid === at(...b)[0].uid;
    return { yes: [same(['amc10', '2015 AMC 10B · #1'], ['amc12', '2015 AMC 12B · #1']), same(['amc10', '2011 AMC 10A · #22'], ['amc12', '2011 AMC 12A · #16']), same(['amc10', '2004 AMC 10A · #9'], ['amc12', '2004 AMC 12A · #8'])],
      no: [same(['amc10', '2012 AMC 10B · #9'], ['amc12', '2012 AMC 12B · #5']), same(['amc8', '2006 AMC 8 · #14'], ['amc8', '2006 AMC 8 · #16']), MATH_TOPICS.find(x => x.id === 'olymp').problems[439].uid === MATH_TOPICS.find(x => x.id === 'olymp').problems[440].uid],
      clash: TWINS.filter(g => { const v = new Set(g.split(' ').map(r => { const [t, i] = r.split('#'); const q = MATH_TOPICS.find(x => x.id === t).problems[+i]; return q.type === 'mc' ? 'L' + q.ci : 'N' + q.answer; })); return [...v].filter(x => x[0] === 'L').length > 1; }).slice(0, 5) }; });
  check(r.yes.every(Boolean) && !r.no.some(Boolean) && !r.clash.length, 'copies of a problem are recognised, and look-alikes with a different question are not', JSON.stringify(r));
  { const q = await fresh(); await q.goto(FILE); await q.fill('#nameInput', 'Old'); await q.click('#startBtn'); await q.waitForTimeout(400);
    const pos = await q.evaluate(() => { const t = MATH_TOPICS.find(x => x.id === 'amc10'), i = t.problems.findIndex(z => z.q.includes('[2015 AMC 10B · #1]')); S.onboarded = 1; S.progress = { amc10: { correct: { [i]: true }, attempted: { [i]: true } } }; delete S.copies; save(); return i; });
    await q.reload(); await q.waitForFunction(() => window.CONTESTS && typeof S !== 'undefined' && S.name === 'Old');
    r = await q.evaluate(i => { const u = MATH_TOPICS.find(x => x.id === 'amc10').problems[i].uid; return { ok: UID_INDEX[u].length > 1 && UID_INDEX[u].every(([t, g]) => prog(t).correct[g]), again: trainPool('math', false).some(e => e.item.uid === u), stamp: S.copies === DIFFERENT_MATH }; }, pos);
    check(r.ok && !r.again && r.stamp, 'a problem solved in an older save counts for its copies and is not served again', JSON.stringify(r)); await q.context().close(); }

  // ---- no emoji in the interface (faces are the exception) ----
  r = await p.evaluate(() => { const bad = {}; const look = n => { const c = document.body.cloneNode(true); c.querySelectorAll('script,style,.av,.avatar-pick,.shopitem,.loginav,#heroAv,.confetti').forEach(x => x.remove()); const m = c.textContent.match(/[\u{1F000}-\u{1FAFF}\u2600-\u2604\u2606-\u26FF\u2702\u2728\u2744\u2B50]/gu); if (m) bad[n] = m.join(''); }; Q = null; showHome(); look('home'); showTrack('math'); look('math'); showTrack('chess'); look('chess'); showProfile(); look('profile'); showBadges(); look('badges'); showBattle(); look('battle'); showDuelSetup(); look('duel'); showAssignmentsHome(); look('assignments'); return bad; });
  check(!Object.keys(r).length, 'no emoji left in the interface', r);

  // ---- teacher: read before assigning, results by link ----
  const T1 = await fresh(); await T1.goto(FILE); await T1.click('.rolebtn[data-role="teacher"]'); await T1.fill('#nameInput', 'Coach'); await T1.fill('#pwInput', 'chessboard77'); await T1.fill('#pwConfirm', 'chessboard77'); await T1.click('#startBtn'); await T1.waitForSelector('#newClassBtn', { timeout: 20000 });
  await T1.evaluate(() => { TS.classes = [{ id: 'c1', name: 'Tuesday', cloud: { url: '', cls: '' }, assignments: [], subs: {} }]; saveTS(); showBuilder('c1'); BLD.topicId = 'amc8'; showBuilder('c1'); });
  await T1.click('[data-view] >> nth=0'); await T1.waitForTimeout(150); await T1.click('.viewq summary');
  r = await T1.evaluate(() => ({ q: document.querySelector('.viewq .qtext').textContent.length, a: /Answer: [A-E]/.test(document.querySelector('.viewsol').textContent), role: document.querySelector('.panel').getAttribute('role') }));
  check(r.q > 20 && r.a && r.role === 'dialog', 'a teacher can read a problem and its answer before adding it', r);
  await T1.click('[data-close]');
  r = await T1.evaluate(() => { const nm = 'The "A" team\' <b>x</b>'; TS.classes[0].name = nm; showClass('c1'); const h = document.querySelector('h1.title').textContent; BLD = null; showBuilder('c1'); BLD.title = nm; BLD.topicId = 'amc8'; showBuilder('c1'); const v = document.getElementById('asgTitle').value; BLD.title = ''; TS.classes[0].name = 'Tuesday'; showBuilder('c1'); return { h, v, ok: h === nm && v === nm }; });
  check(r.ok, 'quotes and angle brackets in a name are kept as text', r);
  r = await T1.evaluate(() => { const names = ['अनन्या', 'అద్వైత్', '李明', 'José', 'Jos', 'Ana B']; const keys = names.map(lbKeyOf); return { keys, n: new Set(keys).size, plain: lbKeyOf('Ana B') === 'ana_b', same: lbKeyOf(' José ') === lbKeyOf('Jos\u0065\u0301') }; });
  check(r.n === 6 && r.plain && r.same, 'students whose names are not in A to Z do not overwrite each other', r);
  await T1.click('#autoPick'); await T1.fill('#asgTitle', 'Week 1'); await T1.click('#createAsg'); await T1.waitForTimeout(300);
  const aLink = await T1.evaluate(() => { const c = TS.classes[0]; return deepLinkFor('a', assignmentCode(c, c.assignments[0])); });
  const St = await fresh(); await St.goto(FILE + aLink.slice(aLink.indexOf('#'))); await St.fill('#nameInput', 'Ana'); await St.click('#startBtn'); await St.waitForTimeout(500);
  await St.evaluate(() => { while (Q.isAssignment && Q.i < Q.entries.length) { grade(Q.i % 2 === 0, Q.entries[Q.i].item); nextQuestion(); if (!document.querySelector('.quizhead')) break; } }); await St.waitForTimeout(300);
  await St.evaluate(() => { window.__sent = ''; Object.defineProperty(navigator, 'share', { configurable: true, value: o => { window.__sent = o.text; return Promise.resolve(); } }); });
  await St.click('#sendSub'); const sent = await St.evaluate(() => window.__sent);
  check(/Ana finished Week 1: 5 of 10/.test(sent) && sent.includes('#s='), 'a finished assignment is sent as a link', sent);
  await T1.evaluate(h => { location.hash = h; }, sent.slice(sent.indexOf('#s='))); await T1.waitForTimeout(500);
  r = await T1.evaluate(() => ({ subs: Object.values(TS.classes[0].subs[TS.classes[0].assignments[0].id] || {}).map(x => x.name + x.score), on: /Week 1/.test(document.getElementById('screen-root').textContent), hash: location.hash }));
  check(r.subs[0] === 'Ana5' && r.on && r.hash === '', 'the teacher taps it and the result is filed', r);
  r = await T1.evaluate(s => { const c = TS.classes[0]; c.subs = {}; saveTS(); showAssignment('c1', c.assignments[0].id); document.getElementById('subInput').value = s; document.getElementById('parseSubs').click(); return Object.values(c.subs[c.assignments[0].id] || {}).length; }, sent);
  check(r === 1, 'pasting the whole message works too', r);

  check(!errors.length, 'zero console errors', errors);
  await browser.close();
  console.log(process.exitCode ? 'SUITE FAILED' : 'ALL v27 CHECKS PASSED');
})();
