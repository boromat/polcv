# PolCV

[Polski](README.md) · **English**

[![CI](https://github.com/boromat/polcv/actions/workflows/ci.yml/badge.svg)](https://github.com/boromat/polcv/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

**A CV tailored to one job posting - built for the Polish job market.** A local web app for
students and juniors that writes the CV and scores it the way an ATS and an AI recruiter would.
Everything runs on your computer; only the text the AI needs goes out, through
[OpenRouter](https://openrouter.ai).

![PolCV in English: pasting an English job posting, answering the gap questions, the English CV with a live preview and the ATS report](docs/demo-en.gif)

<sub>Demo on made-up data with the interface switched to English: the candidate Kacper Nowicki and the Acme Media posting do not exist. The [Polish README](README.md) shows the same flow in Polish.</sub>

What general-purpose tools (Jobscan, Teal, Rezi) do not do for a Polish application:

- **Polish job boards** - reads postings from pracuj.pl, justjoin.it, nofluffjobs and Smart Jobs.
- **The GDPR (RODO) consent clause** Polish employers expect, added automatically or copied word
  for word from the posting; the **photo** follows Polish custom and the posting's wishes.
- **Keywords matched across Polish inflection** - when PolCV scores a CV, "marketingu",
  "marketingiem" and "marketing" are one word. Not every ATS understands inflection, so the AI
  writes keywords in the posting's own wording wherever that is true.
- **A Polish or English CV**, following the language of the posting. The app itself switches between
  Polish and English (PL | EN), so it also works for people applying in Poland who are still
  learning Polish.
- **A career advisor that knows the local terms:** employment contract (UoP), mandate contract,
  B2B, gross monthly salary, a radius around your city or remote from anywhere in Poland.
- **Polish personal data kept private** - optionally with [polanon](https://github.com/boromat/polanon),
  which masks Polish names in every grammatical case, PESEL, NIP and more before anything reaches
  the model.

## What it does

1. **Reads the posting** from a link (pracuj.pl, justjoin.it, nofluffjobs, Smart Jobs and most
   other sites, via schema.org `JobPosting` data or the page text) or from pasted text, and turns it into
   requirements, keywords with synonyms and weights, the GDPR clause and photo expectations.
2. **Asks about the gaps** between the posting and your profile, including the courses from your
   studies when your field may have covered what the posting asks for, and remembers your answers
   for the next CV.
3. **Writes the CV without inventing anything.** Every line points at a fact in your profile;
   bolder wording is marked yellow and needs your approval before the PDF can be exported. So does a
   title copied from the posting that names something your profile does not confirm ("Junior Java
   Developer" without Java).
4. **Scores it 0-100:** keywords (40 pts, computed locally with Polish inflection and synonyms),
   ATS readability (20 pts, checked on text extracted back from the generated PDF) and an AI
   recruiter review (40 pts) with concrete fixes - plus an *Improve automatically* button. Click a
   missing keyword you know, or *Fill in* on a fix that needs your input, and the answer goes to
   your profile; facts you correct in the editor are saved to the profile too.
5. **Exports a one-page PDF** with selectable text from three ATS-safe templates, keeps a history
   of applications with statuses, and on request prepares you for the interview, drafts a cover
   letter or suggests the courses and certificates that would help most for that posting.
6. **Mock interview (in the *Rozmowa* tab):** an AI recruiter asks 6-8 questions for the posting
   one at a time (introduction, experience, a situational task, knowledge from the requirements,
   tools, a question about a gap; one in English when the posting requires English) and probes what
   the program found in your CV itself: a skill no experience shows, a point without a number,
   project dates that differ from your profile. After a vague answer it asks at most one follow-up;
   you can skip a question, finish at any time and resume later. Every answer gets a 1-5 score
   (specifics and numbers, fit with the posting, structure, correctness, length), comments and a
   stronger version that uses facts only from your profile, your CV and your answers: missing
   details stay as placeholders in brackets, such as "[how many documents a week]", and the program
   rejects a number or a name from anywhere else. New facts from your answers reach your profile
   only when you click *Add to profile*. The summary has your average, strengths, what to improve,
   the placeholders to prepare, topics to review, feedback on your questions for the company and the
   cost; summaries of every attempt are kept so you can see progress. Limits: about the company the
   recruiter knows only what the posting says (the rest becomes "check before the interview", which
   the program cannot verify in code); it points out factual errors only when the model is sure, so
   it can miss some; it sometimes asks a follow-up after a specific answer too (after half of the
   prepared good answers in the evaluation on Claude Haiku 5.5, see evals/README.md); the interview
   is written, not spoken. One interview costs about $0.03 and about 1.5 minutes of waiting for the
   AI on Claude Haiku 5.5 (measured on 6 interviews), and an estimated $0.50 on the default Claude
   Sonnet 5.5.
7. **Career advisor (optional):** a chat that learns what you are looking for, proposes roles you
   have a real chance at, and gives you ready-made search links for job portals.
8. **Projects from GitHub (optional):** enter your GitHub username on the profile page and the AI
   adds your public repositories as projects, using only facts from their descriptions and READMEs.
   In projects already in your profile it checks what changed in the repository and adds new points
   and technologies; nothing is removed or rewritten.

## Quick start

Requires [Node.js](https://nodejs.org) 24 LTS (Node.js 26 or newer works too).

**Windows:** double-click `start.bat`. The first run installs dependencies and Chromium (~150 MB),
then opens <http://localhost:3000>.

**Anywhere else:**

```bash
npm run setup   # npm install + Chromium for PDFs + build
npm start       # http://localhost:3000
```

Then open **Ustawienia** (Settings) and paste an OpenRouter API key. It is stored **in plain text in
`data/settings.json`**. To keep it off the disk, set the `OPENROUTER_API_KEY` environment variable
instead: it takes precedence over the key from Settings and over per-profile keys, and the app never
writes it anywhere. The defaults are Claude
Sonnet for writing and Claude Haiku for parsing; one CV with its report costs roughly
$0.05-0.15. The Settings page lists the models and shows what you have spent.

## Privacy

- Profiles, CVs and postings live in the `data/` folder next to the app, never in this repository.
  The OpenRouter key is in plain text in `data/settings.json`, together with any per-profile keys
  (profile files do not hold keys, and the browser only gets them masked).
- The profile and posting text are sent to OpenRouter and the model you pick, and nothing else
  leaves your machine (apart from fetching the postings you link, and reading your public GitHub
  repositories when you import projects from them).
- A posting link is fetched as `PolCV/<version>`, not as a disguised browser. When a site blocks
  automated requests, the app does not try to get around it and asks you to paste the posting text.
  Links, and redirects, to this computer or the local network are not fetched.
- PDFs are printed by Chromium in its "headless shell" build, which makes no connections of its
  own. If every PDF takes a second or two too long (on some Windows machines each start of that
  build is slow, for example when an antivirus scans it every time), set `CV_FULL_CHROMIUM=1` to use
  the full Chromium that the setup already downloaded: the PDF's text and look stay the same. It is
  off by default because the full browser contacts Google servers by itself on every start (among
  them an update check that reports the OS version, the amount of memory and the language), which
  the headless shell never does, and it uses about twice the memory.
- **Optional: [polanon](https://github.com/boromat/polanon).** If Python 3.11+ and
  `pip install polanon` are available, *Ustawienia → Ochrona danych osobowych* can mask your name,
  e-mail, phone, address, company names and profile links as tokens such as `<OSOBA_1>` before
  any text reaches the model, and put the originals back into its answer. The Settings page can
  install it for you, shows when a newer version is on PyPI so you can update it with one
  click, and installs the spaCy model with another. It also offers to update PolCV itself when a
  newer release is out (for copies made with `git clone`). PolCV masks with polanon 0.4.3 or newer;
  with an older one masking refuses and Settings asks you to update it with the same button. In
  Polish text the model adds a case to a person's token (`<OSOBA_1:dopełniacz>`), so a cover letter
  gets the name declined ("dla Jana Kowalskiego", not "dla Jan Kowalski"). PolCV works the same
  without it; when masking is on but polanon is not working, or polanon's last check before
  sending finds a hidden value left in the masked text, nothing is sent at all, and the message
  names only the tokens, or only the type of polanon's error, never a piece of the CV. Masking is
  pseudonymisation, not anonymisation - see polanon's threat model.

## Generation quality

On 18 fictional profile and posting pairs in [`evals/`](evals/README.md) (11 Nov 2026, one run per model), all three
models tested wrote 18 CVs that passed the checks, and none had an entry, a number or a skill that is not in the
profile:

| Model | On the first attempt | Keyword coverage | Cost per CV | Time per CV |
|---|---|---|---|---|
| `anthropic/claude-sonnet-5.5` | 18 of 18 | 59% | $0.031 | 9.6 s |
| `openai/gpt-6.1-sol` | 18 of 18 | 56% | $0.018 | 12.6 s |
| `anthropic/claude-haiku-5.5` | 16 of 18 | 58% | $0.002 | 8.3 s |

**I recommend the default `anthropic/claude-sonnet-5.5`:** every CV passes the checks straight away, it has the best
keyword coverage and takes about 10 s, and 100 CVs cost about $3. When cost matters, `anthropic/claude-haiku-5.5` is
about 17 times cheaper with similar coverage, but more often adds skills the profile does not have (React, for
example), which the check has to reject. `openai/gpt-6.1-sol` was the most cautious, but the slowest, and used fewer of
the posting's words in the trap pairs. A title from the posting that the profile does not confirm ("Junior Java
Developer" without Java) goes to a yellow suggestion. The second shortening of an overlong CV did not run in any of
these runs, so it is not yet tested on a real model. It is a small set prepared by the author of the tool:
[evals/README.md](evals/README.md) (in Polish) describes the method, the results for each pair and the limitations.

## Security

- The server listens on `127.0.0.1` only. The API answers only requests sent to `localhost`,
  `127.0.0.1` or `[::1]`, and requests that change data from other websites are refused (the app
  checks the Host and Origin headers), so a page open in the same browser cannot read your profile
  or run anything.
- The OpenRouter key is stored in plain text in `data/settings.json`; the `OPENROUTER_API_KEY`
  environment variable takes precedence and is never written to disk.
- Settings can run programs on your computer: `git pull --ff-only`, `npm install` and
  `npm run build` to update PolCV, and `pip install` for polanon and its spaCy model. The app shows
  the exact commands first and waits for your confirmation, and the server runs only the commands
  that were confirmed.
- To use PolCV from your home network, set `CV_HOST=0.0.0.0`. The app has no login, so everyone on
  that network can then use it as you do: see and change your data, spend your OpenRouter credit and
  run the update and install commands. The API then also answers this computer's IP addresses and
  name. If you open PolCV under another name, add it to `CV_ALLOWED_HOSTS`, comma-separated, e.g.
  `CV_ALLOWED_HOSTS=polcv.lan`.

## Job portals

The career advisor gives every proposed role search links for pracuj.pl, justjoin.it,
nofluffjobs, Smart Jobs and theprotocol.it (the Smart Jobs one with the phrase and work mode only,
the theprotocol.it one without a radius, which the portal does not have; for a junior role the
pracuj.pl, nofluffjobs and theprotocol.it ones ask for mid-level offers too, which often ask for
the same, and the justjoin.it one stays junior only): you open them in your
own browser, and the app fetches nothing. The same goes for the **reviews on GoWork** link under
every company name (offers, History and the application page): it opens a search for
employer reviews on GoWork.pl.

An **automated search** that fetches, filters and AI-ranks offers is available for nofluffjobs
and Smart Jobs, the portals whose `robots.txt` allows it. It is **off by default**; switching it
on in Settings means you accept responsibility for using it in line with the portals' terms, for
personal use and at a modest pace. The app identifies itself as `PolCV/<version>` with a link to this repository
and makes only a handful of requests per role. For a junior role it also asks nofluffjobs for
mid-level offers, in a separate request so that the more numerous mid offers do not crowd out the
junior ones (Smart Jobs has no level filter and returns them anyway). City coordinates for the radius filter come from
[OpenStreetMap Nominatim](https://nominatim.org) (© OpenStreetMap contributors, cached locally).

Smart Jobs puts only the first 20 results of a search in the page itself (it loads the rest
through `/api/`, which its `robots.txt` disallows), so the app takes those 20. The portal has a city
filter but no radius: for on-site work the app asks for offers in your city (the city's
OpenStreetMap number also comes from Nominatim) and measures the distance itself. Smart Jobs gives
the level (for example "Senior") in the role name rather than the title, and the app reads it there.

## Disclaimer

- PolCV is not affiliated with pracuj.pl, justjoin.it, nofluffjobs, Smart Jobs, theprotocol.it, GoWork,
  OpenRouter or any model provider; their names are used only to say what the app works with.
- You are responsible for what you send to employers: the app marks AI suggestions, but it is your
  CV. The score is a simulation of typical ATS rules and an AI opinion, not a promise.
- Only import other people's CVs with their consent.
- Provided "as is", without warranty - see [LICENSE](LICENSE).

## Development

```bash
npm install
npx playwright install chromium
npm run dev        # API on :3000 + Vite with hot reload on :5173
npm test           # vitest: keywords, GDPR logic, PDF round trip, AI client, search, polanon bridge, UI components
npm run typecheck  # TypeScript 7 (the @typescript/native package)
npm run lint       # ESLint with typescript-eslint; the typescript 6.0 package is only for its parser
npm run eval -- --mock   # quality evaluation on a mock model; with --model <id> on the real API (evals/README.md)
npm run eval -- --interview --mock   # mock interview evaluation on a mock model
```

- `server/` - Express API: posting fetchers and job search (`jobs/`), prompts (`llm/prompts/`),
  templates and PDF (`cv/`), ATS scoring (`ats/`), polanon bridge (`privacy/`), JSON storage
  (`storage/`).
- `client/` - React interface.
- `shared/schemas.ts` - zod schemas shared by both sides; the JSON schemas sent to the model are
  generated from them.

Tests that need polanon are skipped when it is not installed.

## License

[MIT](LICENSE) © 2026 BoroMat
