/* Rebuilds the pictures on the overview page and the PDFs in docs/ from the current app.
   node tools/pages.js <output folder>   (writes about/img/*.png and docs/*.pdf inside it) */
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..'), OUT = path.resolve(process.argv[2] || 'pages');
const APP = 'file://' + path.join(ROOT, 'MindMasters_Academy.html');
fs.mkdirSync(OUT + '/about/img', { recursive: true }); fs.mkdirSync(OUT + '/docs', { recursive: true });
const seed = () => {   // a made-up student, two months in; no pop-ups over the pictures
  window.showChestAnim = window.toast = window.confetti = window.floatUp = () => {};
  Object.assign(S, { streak: 23, maxStreak: 23, lastActive: todayStr(), xp: 4180, coins: 612, freezes: 1, todayDate: todayStr(), todayCount: 6, mathElo: 1043, mathEloGames: 64, mathEloPeak: 1061,
    chessElo: 887, chessEloGames: 36, chessEloPeak: 902, correctTotal: 412, answeredTotal: 560, tourDone: 1, onboarded: 1 });
  S.season = Object.assign(S.season || {}, { xp: 980 });
  const walk = (a, n, end) => { const o = []; for (let i = 0; i <= n; i++) o.push(Math.round(a + (end - a) * i / n + Math.sin(i * 1.3) * 13 + Math.sin(i * .37) * 16)); o[n] = end; return o; };
  S.mathHist = walk(861, 59, 1043); S.chessHist = walk(790, 36, 887);
  const solve = (tid, n) => { const it = topicItems(tid); for (let i = 0; i < n; i++) { const p = prog(tid); p.correct[i * 3 % it.length] = true; } };
  solve('amc8', 120); solve('prealg', 60); solve('lifork', 90); solve('limate1', 70);
  save(); checkBadges();
};
(async () => {
  const b = await chromium.launch(process.env.MM_CHROMIUM ? { executablePath: process.env.MM_CHROMIUM } : {});
  const open = async (width, height) => {
    const p = await (await b.newContext({ viewport: { width, height }, deviceScaleFactor: 2 })).newPage();
    await p.goto(APP); await p.fill('#nameInput', 'Maya'); await p.click('#startBtn'); await p.waitForTimeout(500);
    await p.evaluate(seed); await p.waitForTimeout(300); await p.waitForTimeout(1500);
    await p.evaluate(() => { document.querySelectorAll('.toast,.confetti,.floatxp,.chestov').forEach(n => n.remove()); S.coins = 612; Q = null; showHome(); }); await p.mouse.move(2, 2); await p.waitForTimeout(500);
    return p;
  };
  let p = await open(1000, 1000); await p.screenshot({ path: OUT + '/about/img/home.png' });
  await p.setViewportSize({ width: 1000, height: 560 });
  await p.evaluate(() => { const gi = topicItems('amc8').findIndex(q => /2008 AMC 8 · #14\]/.test(q.q)); startTrain('math'); Q.i = 3; const e = topicItems('amc8')[gi]; while (Q.entries.length < 4) Q.entries.push({ item: e, gi, tid: 'amc8' }); Q.entries[3] = { item: e, gi, tid: 'amc8' }; renderQuestion(false); document.getElementById('bottomnav').style.display = 'none'; });
  await p.waitForTimeout(400); await p.screenshot({ path: OUT + '/about/img/quiz.png' });
  await p.setViewportSize({ width: 920, height: 900 });
  await p.evaluate(() => { Q = null; document.getElementById('bottomnav').style.display = ''; showProfile(); }); await p.waitForTimeout(400);
  const card = await p.evaluateHandle(() => [...document.querySelectorAll('.card')].find(c => /Rating Journey/.test(c.textContent)));
  await card.asElement().screenshot({ path: OUT + '/about/img/chart.png' });
  p = await open(390, 844); await p.screenshot({ path: OUT + '/about/img/phone.png' });
  p = await open(1200, 630); await p.screenshot({ path: OUT + '/about/img/og.png' });
  // the PDFs show the new pictures
  for (const f of fs.readdirSync(OUT + '/about/img')) fs.copyFileSync(OUT + '/about/img/' + f, ROOT + '/about/img/' + f);
  const font = fs.readFileSync(ROOT + '/fonts_inline.css', 'utf8');
  for (const f of fs.readdirSync(ROOT + '/docs/src').filter(f => f.endsWith('.html'))) {
    p = await b.newPage(); await p.goto('file://' + ROOT + '/docs/src/' + f); await p.addStyleTag({ content: font }); await p.evaluate(() => document.fonts.ready);
    await p.pdf({ path: OUT + '/docs/' + f.replace('.html', '.pdf'), preferCSSPageSize: true, printBackground: true });
  }
  await b.close(); console.log('done');
})();
