# MindMasters Academy

Two kids tap the same Train button. The one rated 800 gets a counting problem off an old AMC 8, the one rated 1400 gets algebra out of an AIME, and neither of them chose a difficulty or saw a problem they'd already solved. That's the whole trick, and it's the thing I wanted for my own students: I coach North South Foundation math and CheckMates chess, and a room of kids is never one difficulty level.

It's free and it's at [prathammukewar.github.io/mindmasters](https://prathammukewar.github.io/mindmasters/). Parents and coaches usually want [the longer explanation](https://prathammukewar.github.io/mindmasters/about/) first.

## The problems are real ones

Every AMC 8 from 1999 to 2025, every AMC 10 and 12 from 2000 to 2024, and every AIME from 1983 to 2023, with the official answers, the diagrams and a link to the AoPS solution on each one. That's 191 complete contests and a little over 3,800 different problems. I didn't write any "AMC-style" questions and pass them off as the real thing, because those teach a kid to expect the wrong test.

Contest problems start too hard for a lot of nine-year-olds, so there are about 5,000 more around them: school word problems from GSM8K, competition problems by topic from the MATH dataset, a set of olympiad problems from OlympiadBench, and roughly 150 warm-ups written for the app. Some problems sit in more than one arena, and the counts in the app only count each one once.

Chess is 13,531 rated puzzles, plus a board that knows every rule so two people can play a full game on one device. There's no computer opponent yet.

## What a session is

Ten problems, chosen against your rating, pulled from every topic at once instead of one chapter at a time. Get one wrong and it comes back tomorrow. Math and chess each carry their own rating, the profile draws a line of every rated game you've played, and there's a streak, a daily challenge, monthly seasons, an avatar shop and a chest that only opens once the day's checklist is done. A streak counts days you practiced, so opening the app isn't enough. None of that is subtle. It isn't supposed to be, it's aimed at nine-year-olds.

<img src="about/img/phone.png" alt="The home screen, day 23 of a streak" width="300">

## Handing it to a class

Build an assignment and drop the link in the class group chat. A kid who taps it lands on problem one, even if they've never opened the app. When they finish, they send back a link, and opening it files their score, flags whoever skipped it, and shows which problem tripped the most kids. You can read any problem and its solution before you assign it. Nobody makes an account on a server. If you'd rather have a live leaderboard there's an optional free Firebase setup, explained inside the app. `docs/` has a quick start and a one-pager you can hand to a coordinator.

## Editing it

`index.html`, `MindMasters_Academy.html` and `sw.js` are generated, so edit the part files and rebuild:

```
python3 assemble.py
```

The whole app is one 17 MB HTML file with every problem, diagram and font inlined, so it runs with the wifi down, or off a USB stick.

Every push runs the browser tests on GitHub and photographs each screen. To run them yourself:

```
npm i playwright && npx playwright install chromium
for t in test_v*.js; do node $t; done
```

If Playwright's own browser isn't installed, point the suites at Chrome: `MM_CHROMIUM="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"`.

## What isn't done

Progress lives in one browser on one device. There's a backup code that carries an account somewhere else, but that's a workaround for the real fix, which is accounts that sync, and I haven't built that yet.

The bigger gap is that nobody has used this for a whole season. The rating picks problems near a student's level, and I can check that. What I don't know is whether a rating is enough to bring a kid back on a Thursday when nothing is due, and my own students are about to be the ones who tell me.

---

AMC and AIME problems are copyright the Mathematical Association of America and appear here for practice. [MATH](https://github.com/hendrycks/math) and [GSM8K](https://github.com/openai/grade-school-math) are MIT licensed; the olympiad set is from [OlympiadBench](https://github.com/OpenBMB/OlympiadBench). Chess positions come from public game records, and the pieces were drawn by Colin M.L. Burnett (BSD license).
