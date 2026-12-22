/* Photographs every main screen at phone and laptop width, plus two contact sheets.
   node tools/shots.js <output folder> */
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const OUT = path.resolve(process.argv[2] || 'shots'), FILE = 'file://' + path.resolve(__dirname, '..', 'MindMasters_Academy.html');
fs.mkdirSync(OUT, { recursive: true });
const seed = () => { window.showChestAnim = window.toast = window.confetti = window.floatUp = () => {}; S.lastActive = todayStr(); S.streak = 6; S.maxStreak = 9; S.xp = 1240; S.coins = 312; S.freezes = 1; S.todayDate = todayStr(); S.todayCount = 4; S.mathElo = 1043; S.mathEloGames = 64; S.mathEloPeak = 1061; S.chessElo = 887; S.chessEloGames = 36; S.chessEloPeak = 902; S.correctTotal = 141; S.answeredTotal = 198; S.tryFirst = 117; S.trySecond = 24; S.tryFailed = 41; S.tryQuit = 16; S.tourDone = 1; S.onboarded = 1; const w = (a, n) => { const o = [a]; for (let i = 0; i < n; i++) o.push(Math.round(o[o.length - 1] + 3 + Math.sin(i * 1.3) * 14)); return o; }; S.mathHist = w(861, 50); S.chessHist = w(804, 34); save(); checkBadges(); };
(async () => {
  const b = await chromium.launch(process.env.MM_CHROMIUM ? { executablePath: process.env.MM_CHROMIUM } : {});
  const shots = { m: [], d: [] };
  const clean = p => p.evaluate(() => document.querySelectorAll('.toast,.confetti,.floatxp,#chestOv,#tipfloat.show').forEach(n => n.remove()));
  for (const [k, vp] of [['m', { width: 390, height: 844 }], ['d', { width: 1100, height: 900 }]]) {
    const p = await (await b.newContext({ viewport: vp, deviceScaleFactor: 1 })).newPage(); p.on('pageerror', e => console.log('PAGEERROR', String(e).slice(0, 200)));
    await p.goto(FILE); await p.waitForSelector('#nameInput'); await p.waitForTimeout(400);
    const snap = async (n, y) => { await clean(p); await p.evaluate(v => scrollTo(0, v || 0), y || 0); await p.waitForTimeout(260); shots[k].push([n, (await p.screenshot({ type: 'jpeg', quality: 72 })).toString('base64')]); };
    await snap('welcome'); await p.fill('#nameInput', 'Maya'); await p.click('#startBtn'); await p.waitForTimeout(500); await p.evaluate(seed);
    await p.evaluate(() => { Q = null; showHome(); }); await snap('home'); await snap('home 2', 620);
    await p.evaluate(() => showTrack('math')); await snap('math arena');
    await p.evaluate(() => { startTrain('math'); let g = 0; while (Q.entries[Q.i].item.type !== 'mc' && g++ < 40) { Q.entries.pop(); pickNextProblem(); } renderQuestion(true); }); await snap('question'); await p.evaluate(() => grade(false, Q.entries[Q.i].item)); await snap('answered', 300);
    await p.evaluate(() => { startQuiz('lifork'); }); await snap('chess puzzle');
    await p.evaluate(() => { showTestPicker('amc8'); }); await snap('test picker'); await p.evaluate(() => startTest('amc8', CONTESTS.amc8[1])); await snap('practice test'); await p.evaluate(() => { stopTestTimer(); T = null; });
    await p.evaluate(() => showProfile()); await snap('profile'); await snap('settings', 99999); await p.evaluate(() => showBadges()); await snap('badges'); await p.evaluate(() => showBattle()); await snap('battle'); await p.evaluate(() => showStudio()); await snap('studio'); await p.evaluate(() => { startChessMatch(); tapMatch(sqIdx('e2')); }); await snap('chess match');
    if (k === 'd') { await p.evaluate(() => { loadTS(); TS.name = 'Coach P'; TS.classes = [{ id: 'c1', name: 'NSF Level 2', cloud: { url: '', cls: '' }, assignments: [], subs: {} }]; const cls = TS.classes[0]; const a = { id: 'w3', title: 'Week 3', due: '2027-01-08', probs: Array.from({ length: 10 }, (_, i) => ['amc8', i * 9]), created: todayStr() }; cls.assignments.push(a); cls.subs.w3 = {}; ['Ava', 'Ben', 'Cy'].forEach((n, i) => { const m = Array.from({ length: 10 }, (_, j) => ((i + j) % 3 ? 1 : 0)); cls.subs.w3[n.toLowerCase()] = { name: n, score: m.filter(Boolean).length, total: 10, mask: m.join(''), ts: todayStr() }; }); saveTS(); showClass('c1'); }); await snap('teacher class'); await p.evaluate(() => { showBuilder('c1'); BLD.topicId = 'amc8'; showBuilder('c1'); }); await snap('builder', 200); await p.click('[data-view] >> nth=0'); await p.click('.viewq summary'); await snap('view a problem', 200); await p.click('[data-close]'); await p.evaluate(() => showAssignment('c1', 'w3')); await snap('assignment'); }
    await p.close();
  }
  const sheet = await (await b.newContext({ viewport: { width: 1500, height: 900 } })).newPage();
  for (const [k, w, cols] of [['m', 240, 6], ['d', 490, 3]]) { await sheet.setContent('<body style="margin:0;background:#555;display:grid;grid-template-columns:repeat(' + cols + ',' + w + 'px);gap:8px;padding:8px;font:12px sans-serif;color:#fff">' + shots[k].map(([n, s]) => '<div>' + n + '<img style="width:' + w + 'px;display:block" src="data:image/jpeg;base64,' + s + '"></div>').join('') + '</body>'); await sheet.waitForTimeout(400); await sheet.screenshot({ path: OUT + '/sheet-' + k + '.jpg', type: 'jpeg', quality: 78, fullPage: true }); }
  for (const k of ['m', 'd']) for (const [n, s] of shots[k]) fs.writeFileSync(OUT + '/' + k + '-' + n.replace(/\s+/g, '-') + '.jpg', Buffer.from(s, 'base64'));
  await b.close(); console.log('done');
})();
