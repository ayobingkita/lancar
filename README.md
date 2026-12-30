# LANCAR

An English course and progress tracker for Indonesian speakers. *Lancar* means "fluent".

## What it does

- **Placement test:** two questions, then sets of six (grammar, vocabulary, reading, listening). 4 of 6 moves up a level.
- **Your week:** any 1 to 7 days, 20 to 60 minutes per session.
- **Course:** 3 levels of 24 sessions. Each has a warm-up, a video lesson, a quick check, speaking practice, a role-play, a real-life mission and homework.
- **Language:** the interface, explanations and video lessons are in Indonesian. The English being practised (sentences, dialogues, model answers, the placement test) stays in English.
- **Progress:** dashboard, weekly goal, streak, 12-week chart, homework list, backup file.

## Good to know

- No teacher marks writing or speaking. Homework has a checklist and a model answer.
- The test is a quick placement, not an official CEFR, IELTS or TOEFL score.
- Progress is saved in your browser on one device. Use **Progress → Export backup** to move it.
- Read-aloud and recording depend on the phone and browser. Recordings are never saved or sent.
- Videos play from YouTube and need a connection. The rest works offline after the first visit.

## Run it on a computer

Needs Node 20 or newer. No installs.

```
node tools/serve.mjs        # http://127.0.0.1:4174
node --test tests/*.test.js
```

After changing any app file, run `node tools/stamp-sw.mjs` so installed phones pick up the update.
`node tools/check-links.mjs` checks that the videos and library sites still work.

## Files

| Path | What is there |
|---|---|
| `js/data/` | course sessions, test questions, videos, library sites, Indonesian interface text |
| `js/views/` | one file per screen |
| `js/schedule.js`, `store.js`, `homework.js`, `placement.js`, `quiz.js` | rules, covered by tests |
| `css/app.css` | design: colours, layout, motion |

Font: [Atkinson Hyperlegible Next](https://github.com/googlefonts/atkinson-hyperlegible-next), SIL Open Font License (`fonts/OFL-AtkinsonHyperlegibleNext.txt`).
