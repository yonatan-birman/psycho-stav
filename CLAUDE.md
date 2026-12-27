# פסיכו עם סתיו

A study web app for Stav (Yonatan's girlfriend), preparing for the Israeli psychometric exam (verbal and quantitative) and for AMIRNET, the separate English exam. Yonatan maintains it; Stav uses it daily, mostly on an iPhone in Safari.

Live site: https://yonatan-birman.github.io/psycho-stav/ (GitHub Pages, deployed from `main`, root folder). Pushing to `main` deploys within about a minute. There is no build step.

## Files

- `index.html` - page shell, all CSS (theme tokens, components, animations), loads the scripts in order: `config.js`, `data.js`, `data2.js`, `data3.js`, `data4.js`, `data5.js`, `data6.js`, `daily.js`, `app.js`.
- `app.js` - the whole app in one block-scoped script: state, sync, speech, question generators, views, session runner, flashcards, routing.
- `data.js`, `data2.js` - content banks. `data2.js` appends to the globals that `data.js` defines (`VOCAB_RAW`, `RESTATE`, `PASSAGES`, `LISTEN`, `ANALOGIES`, `LOGIC`, `HEB_WORDS`). All content was written for this app; nothing is copied from official exams.
- `data3.js` - a second example sentence per word (`EX2_RAW`). `data4.js` - expansion pack: appends more words, second sentences, restatements, passages, listening, analogies, logic and Hebrew words.
- `data5.js` - exam-format pack: a fifth question per passage, and the banks of the experimental AMIRNET chapters (`LECT`, `LCOMP`, `WFORM`, `GRAM`, `WRITE`).
- `data6.js` - the sentence-completion sentences (`SC_RAW`, one per word) and groups of near-synonyms that may not be options together (`SC_CLOSE`).
- `daily.js` - `DAILY`, the dates that have a picture in `img/daily/YYYY-MM-DD.jpg` (see Daily Stav below).
- `config.js` - Supabase URL and publishable key (public by design).
- `supabase.sql` - the table and row-level security, for reference.
- `arcade/` - the break-mode games, generated from the stav_arcade project (see Break mode below). Do not edit by hand.
- `tools/sync-arcade.mjs` - regenerates `arcade/`.
- `img/` - Yonatan's photos (`proud.jpg`, `happy.jpg`, `sad.jpg`) and app icons.

## Language and tone

- All UI text is Hebrew, right to left. English exam content sits inside `.en` (LTR, isolated).
- The app speaks to Stav in the feminine (הקישי, את, תמשיכי). Yonatan's lines are playful ("יונתן מאוכזב", "יונתן גאה בך").
- No em-dashes in UI copy.

## Exam focus (important)

Every practice mode must match a real exam question type, or be a direct study tool for one. Do not add modes that only look like practice (spelling, Hebrew-to-English translation and similar were removed on purpose).

- AMIRNET core (scored): sentence completion, restatement, reading comprehension. Experimental: lecture or conversation, listening completion, word formation (typed), grammar in context, writing task (90 to 120 words). `CH` in `app.js` holds the real question counts and minutes (NITE, checked Dec 2026). NITE says listening and writing chapters will be added gradually from 2027: recheck https://www.nite.org.il/other-tests/amirnet/faq/ and update `CH` and `amirnetSim`.
- The AMIRNET simulation runs chapter by chapter: a clock per chapter, no going back, core order SC SC RC RS RS SC, then two experimental chapters or a writing task. Questions marked `pilot` never enter the score estimate.
- Vocabulary is a study tool (flashcards, an English-to-Hebrew quiz, the word list), not an exam question type.
- Verbal: analogies, logic. Hebrew vocabulary is a study tool for analogies.
- Quantitative: topic generators in `QT` (percentages, ratios, equations, averages, motion and work, powers, areas, triangles, probability, number properties, charts and tables). They generate new questions every time.
- Not built yet: Hebrew reading comprehension (a real verbal question type).

## Practice sentences are never flashcard sentences

Yonatan's rule: practices, tests and simulations must show sentences Stav has not met on the flashcards. Sentence completion draws only from `SC_RAW`. A new vocabulary word needs a line there too, about a different situation from its two flashcard sentences, with one clearly right answer. Questions also do not repeat: `fresh()` serves unseen items first and then the ones seen longest ago, using `S.used` (item ids are bank positions, so only append to banks).

## State and sync

- One state object `S` in localStorage key `stav-psy-v1`. Keep keys and ids stable: existing progress must keep loading. Never delete existing data in a change.
- Word ids are the English word itself (`S.words[word]`, spaced repetition boxes in `IV`).
- Each day: `S.days['YYYY-MM-DD'] = {q, c, g, a}`. `g` is that day's goal; `a` counts per area (`en`, `q`, `v`).
- Sync: Supabase table `progress`, a single row with id `stav`, holding `S` as JSON. Last writer wins by `S.updated`, except settings (`goal`, `exam`, `autoSay`, `rate`), which carry their own change time in `S.setAt` and always keep the newest value (`mergeSettings`).
- Device-only, never synced: Jonathan mode (`stav-psy-jmode`: nothing is recorded), theme (`stav-psy-theme`: auto, light, dark, pink), the speech cache.
- A practice or flashcard round counts toward the day only when it is finished (`PEND` buffer, `flushPend`). Word learning (`grade`) is saved immediately.
- `S.essays` keeps the last 30 writing tasks (`{d,p,x}`: date, prompt, text).
- Exams and simulations record on submit. Sprints are not saved as simulations and don't feed the score estimate.

## Daily Stav (הסתיו היומית)

Yonatan sends Stav an AI picture of her as some object every day. In the app it is a reward: locked (blurred teaser with progress) until the day's goal is met (`met(dkey())`), then a gift card that opens with a shake, 3-2-1 countdown, flash, confetti and an unblur reveal. Seen days are stored in `S.seen['YYYY-MM-DD']` (synced, not recorded in Jonathan mode) and listed in the collection ("האוסף שלי"). Days missed stay locked.
To add a day: save the image as a JPEG (about 1000px wide) to `img/daily/YYYY-MM-DD.jpg` and add the date to `window.DAILY` in `daily.js`. No image for today means no card.

## Break mode (מצב הפסקה)

The `#break` page (`V.break`, opened from a card on the home page) lists three mini games: Stavmelon, Stav Stack and רק ביס. It is a break, not practice: nothing there counts toward goals, streaks or the synced state. Each game is its own page in `arcade/`, and its home button returns to `#break`. Best scores stay on the device in localStorage (`stav.<game>.best`).
The source is the separate stav_arcade project. Change the games there, then run `node tools/sync-arcade.mjs <path to stav_arcade>` here and commit.

## Score estimate

`est()` maps accuracy (corrected for guessing) to the 50-150 scale with a range; `general()` gives 200-800 with equal weight for verbal and quantitative (an assumption, stated in the app). Keep it honest: always a range, with a reliability label. The real anchor is NITE's official practice tests, which Stav can log on the progress page.

## Speech

Built-in `speechSynthesis` only. On iPhone it is muted by the silent switch; that is accepted. Two workarounds were tried and rolled back on Yonatan's request (an audio-session unlock, then dictionary recordings). Auto-speak is off by default.

## Working rules

- Test before pushing. The flow that worked: Playwright on `file://.../index.html`, with `config.js` routed to empty values, a 390x844 viewport, and checks for page errors.
- Commit and push directly to `main`; Yonatan only wants GitHub updated.
- Keep the look: Rubik font, coral and teal on warm white, subtle animations, `prefers-reduced-motion` respected, 44px tap targets, zoom disabled.
