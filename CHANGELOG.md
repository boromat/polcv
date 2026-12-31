# Changelog

All notable changes to PolCV are recorded here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project follows
[semantic versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.6.0] - 2026-12-31

### Added

- **`CV_FULL_CHROMIUM=1` prints PDFs with the full Chromium instead of its headless shell.** On
  some Windows machines every start of a headless shell process takes about 1.5 s, most likely
  because an antivirus scans its 207 MB executable each time, and every new tab is a new process:
  a PDF took 1.8 s on such a machine and takes 0.45 s with the full browser, which the install
  already downloads. The PDF keeps its text, page count, layout and tags. The full browser is
  started without the GPU and with `Chromium` as its own user agent, so a resized photo stays the
  same byte for byte and the PDF's Creator field stays `Chromium` instead of naming the operating
  system; pages still see `PolCV/<version>`. It is opt-in because the full browser contacts Google
  servers by itself on every start (an update check that reports the OS version, the amount of
  memory and the language, a request for the list of Google accounts, a connection to
  google.com), which the headless shell never does, and it holds about twice the memory.

### Changed

- **A line in a Polish CV or cover letter no longer ends with a short word.** In Polish
  typography a line should not end with a one-letter word such as "z", "w" or "i", and the preview
  and the PDF broke lines wherever the words happened to fall: "Miałam tam kontakt z" on one line,
  "klientami" on the next. A short word now stays with the word after it: one-letter conjunctions
  and prepositions, two-letter ones ("we", "ze", "na", "do", "po", "od", "za", "ku", "bo", "że",
  "by", "co", "to", "ni", "aż"), short pronouns ("go", "mu", "im", "ją", "je", "mi", "ci"), "nr",
  a number with the word after it ("5 lat", and a phone number stays whole) and the first word of
  a sentence with the second. The words are held together by a no-wrap span, not by non-breaking
  spaces, so the text read from the PDF, by an ATS or by copy and paste, is the same as before. A
  paragraph can take a line more than it did; the fit to one page works as before, smaller text
  first and narrower margins after. English CVs and letters are unchanged.
- **Offers for a junior role now include mid-level postings.** Mid postings often ask for the same
  as junior ones, and the automated search asked nofluffjobs for trainee and junior offers only.
  For a junior role the app now sends nofluffjobs a second request for mid offers, apart from the
  junior one, so that the more numerous mid offers cannot push junior ones off the result pages
  the app reads; this doubles the nofluffjobs requests for such a role. If the second request
  fails, the junior offers are kept. When more offers pass your preferences than the AI rates, a
  mid-only offer goes after the others with an equally relevant title, and the AI is told that
  the mid level alone is no reason for a low rating. Smart Jobs has no level filter and gave mid
  offers already. The search links for a junior role on pracuj.pl, nofluffjobs and theprotocol.it
  ask for the mid level too; the justjoin.it link still asks for junior only, because the way its
  address takes two levels has not been checked. Roles at internship level are searched as before.

### Fixed

- **`npm install` no longer rewrites `package-lock.json`.** typescript-eslint accepts
  `@typescript/native` (TypeScript 7, used only by `npm run typecheck`) from 7.1 on, and the lockfile
  held 7.0.2, so every `npm install`, also the one behind *Update PolCV* and the first `start.bat`,
  moved it to the newest version and left the file changed. `git pull --ff-only` then refuses a
  release that changes the lockfile, and every release does. The lockfile now holds 7.1.2, which both
  accept. If the update stops with "Your local changes to the following files would be overwritten by
  merge: package-lock.json", run `git checkout -- package-lock.json` in the PolCV folder once and
  update again.

### Security

- **A posting page is parsed with parse5 8.1.1.** cheerio 1.2.0, the newest release, asks for
  parse5 7, and 7.3.0 has an advisory of high severity: two low surrogates in a row make the
  parser throw, so a posting with such a description in its JSON-LD ended with an error instead of
  its text. The fix exists only in 8.1.1, which the next cheerio already uses, so an
  `overrides` entry in `package.json` holds parse5 there until that release. css-what, which reads
  the selectors written in PolCV's own code, is held at 8.1.0 the same way (three advisories of
  medium severity), and linkedom's copy of domutils moves to 4.1.2 within its range. The text read
  from a posting is unchanged. domutils 3.2.2 stays under cheerio and htmlparser2 with six
  advisories about very deeply nested pages: its fix is in 4.1, which cheerio's selector engine
  cannot use until cheerio itself is released on it.
- **The build and development tools are updated past known flaws.** Vite 8.3.5 had an advisory of
  critical severity: its development server, when opened to the network with `--host`, ran code
  sent to it in a request. PolCV builds its interface with Vite and starts that server only for
  `npm run dev`, on this computer alone, so `start.bat` was never affected, but GitHub flagged it.
  minimatch 11.0.10, which ESLint brings, had three advisories of low and medium severity. Vite
  8.4.6 and minimatch 11.0.31 fix them.

## [1.5.1] - 2026-12-14

### Fixed

- **Mock interview grading works with polanon 0.5.0's surname token.** polanon 0.5.0 masks a
  surname written without the first name with its person's token and the word "nazwisko", and
  adds the surname's case when it has one: `<OSOBA_1:nazwisko>`, `<OSOBA_1:nazwisko:narzędnik>`.
  polanon's note about tokens tells the model about them, so the model may write one. The check
  that the stronger answer invents nothing reads the masked text, and it removed only tokens with
  at most one word after the colon, so "Razem z <OSOBA_1:nazwisko:narzędnik> prowadziłam…" was
  rejected for naming something outside the profile, and after three such answers the grade came
  without a stronger answer. Tokens with two words after the colon are now taken for data from
  the input too, and the warning about tokens left after restoring counts them as well.

## [1.5.0] - 2026-12-07

### Added

- **The best matching offers from all roles at the top of Offers.** Above the roles, a card lists
  the five offers the AI rated highest across every role, among those that meet your preferences
  and are not weak matches (below 30%). Each shows the role it was found for. An offer found for
  more than one role, or on two portals, is listed once, with its highest rating.

### Fixed

- **A nofluffjobs offer with a choice of contracts is no longer dropped for the one the search
  results show.** nofluffjobs search results give one contract and pay range per offer, so an
  offer for "umowa zlecenie or umowa o dzieło" came in as umowa o dzieło alone and was filtered out
  for someone who wants umowa zlecenie (and as 55 PLN a month, when the hourly rate sat under the
  other contract). When a nofluffjobs offer is filtered out by contract or pay, the app now reads
  the offer's own page, which lists every contract and pay range, and checks it again: up to 10
  offers per role, one page at a time. An offer whose page cannot be read stays filtered out as
  before. Pay ranges per day or per year are now labelled as such instead of "/ mies.", and
  umowa o dzieło is named in full instead of "uod".

### Security

- **The development tools no longer pull in packages with known flaws.** ESLint and
  typescript-eslint brought minimatch 11.0.9, whose shared cache of patterns a `__proto__` key in
  the options could poison, so that one call changed whether later calls with the same pattern
  ignore case, an advisory of low severity. ESLint also brought cross-spawn 7.0.6, open to command
  and argument injection on Windows, advisories of critical and high severity. Both were
  development tools only, never part of the app, but GitHub flagged them. minimatch 11.0.10 and
  cross-spawn 7.1.2, within the ranges ESLint allows, fix them, and `npm audit` finds nothing.

## [1.4.3] - 2026-11-22

### Changed

- **Masking needs polanon 0.4.3 or newer.** PolCV now takes the note about tokens and the last
  check before sending from polanon itself (`token_instructions`, `leaked_tokens`), and 0.4.3 is
  the first release whose last check reads a word after a token's colon and a value written in
  angle brackets. With an older polanon masking refuses, as it does without polanon, and Settings
  marks the version as too old and offers the update, the same `pip install --upgrade polanon`,
  also when PyPI cannot be reached.

### Fixed

- **A name in a Polish cover letter comes back in the right case.** The note about tokens asked
  the model to copy `<OSOBA_1>` without inflecting it, so "dla <OSOBA_1>" was restored as "dla Jan
  Kowalski". The system prompt now carries polanon's own note, which asks for the case after a
  colon, "dla <OSOBA_1:dopełniacz>", and polanon's restore declines the name: "dla Jana
  Kowalskiego". The note follows the language the model writes in: a cover letter and a CV their
  own, everything else the language of the interface. In English the model copies the token
  unchanged.

### Security

- **Nothing leaves when polanon's last check finds a hidden value in the masked text.** After
  masking, the bridge runs `polanon.leaked_tokens` on the text about to be sent. If a value of the
  mapping is still in it, the call is refused like a masking failure (503, nothing sent to the AI),
  and the message names only the tokens, never the values.
- **A masking error no longer quotes the CV.** The bridge replied with the exception and its
  message, such as `KeyError: 'Kowalski'`, which reached the 503 message in the interface and the
  log, and a bridge that stopped added the last line of its error output. Both now name only the
  exception's type, as polanon's own `MaskedTurn` does. A missing package or model is still named
  when the bridge starts.
- **A posting with a long run of dots no longer stalls the app.** `normalize` trimmed dots and
  slashes at the edges of words with a lookahead that, on a long run of dots with no space after
  it, started again at every dot and took quadratic time: 50,000 dots took 3.5 seconds, and the
  text of a posting comes from the internet. The edges are now trimmed with a loop, with the same
  result. Found by CodeQL (js/polynomial-redos).
- **A CV date with a long run of spaces no longer stalls the app.** `parseCvDates` split a date
  range on a dash with `\s*` on both sides, which on a long run of spaces with no dash after it
  took quadratic time: 50,000 spaces took 1.4 seconds. The range is now split on the dash alone and
  each part trimmed, with the same result. Found by CodeQL (js/polynomial-redos).

## [1.4.2] - 2026-11-20

### Security

- **A posting is fetched only from an address on the internet.** A link to this computer or the
  local network, or a redirect from a posting page to one, was fetched like any other, and with
  `CV_HOST` set another machine on the network could use it to read a service listening only on
  this computer. The app now looks the name up and refuses 127.0.0.0/8, private and link-local
  ranges (169.254.169.254 included) and their IPv6 counterparts, follows redirects itself and
  checks each one, and drops a page the browser fallback ended on outside the internet. Found
  by CodeQL (js/request-forgery).
- **A saved PDF is served and replaced only under a name the app gives it.** The download and the
  replacing of an older PDF joined the file name kept in `application.json` to the folder as it
  was, so a name such as `../../profile.json` written into that file would have served or deleted
  a file outside the application. Only a name of letters, digits and underscores ending in `.pdf`
  is used now. Found by CodeQL (js/path-injection).

## [1.4.1] - 2026-11-19

### Fixed

- **A person named again in another case no longer fails the mock interview's stronger answer.**
  polanon 0.4 masks such a mention as `<OSOBA_1:narzędnik>`, and the check that the stronger
  answer invents nothing reads the masked text. It removed only tokens without a case, so
  "Razem z <OSOBA_1:narzędnik> prowadziłam…" was sent back to the model for naming something
  outside the profile. Tokens with a case are now taken for data from the input, and the warning
  about tokens left after restoring counts them too.

## [1.4.0] - 2026-11-18

### Added

- **Smart Jobs as a second job search portal.** The automated search, when switched on in
  Settings, now also searches Smart Jobs (thesmartjobs.com), whose `robots.txt` allows it, next to
  nofluffjobs, and every proposed role gets a Smart Jobs search link. The portal puts only the
  first 20 results of a search in the page, so the app takes those 20; it has a city filter but no
  radius, so for on-site work the app asks for offers in your city and measures the distance
  itself. The city's OpenStreetMap number comes from Nominatim with the coordinates PolCV already
  looks up; a city looked up before this version is looked up once more. The level, given in the
  role name ("Senior Accountant" for an offer titled "Accountant"), and the required years of
  experience count for the junior filter and the AI ranking. Pay in a day or hour rate counts as
  monthly pay, and a contract the portal only calls "other" is not used to drop an offer. A posting
  link from Smart Jobs already worked through its `JobPosting` data.
- The messages about the automated search name the portals it searches instead of only
  nofluffjobs.
- **A theprotocol.it search link** for every proposed role, with the phrase, level, work mode and
  city (the portal has no radius filter). You open it in your browser: the portal shows automated
  clients a bot check, so the app does not search it itself.

### Security

- **ESLint no longer pulls in a minimatch with a known flaw.** ESLint 10.14 and typescript-eslint
  8.72 brought minimatch 10.2.6, open to a denial of service through crafted glob patterns, an
  advisory of medium severity. It was a development tool only, never part of the app, but GitHub
  flagged it. ESLint 10.15 and typescript-eslint 8.73, within the ranges `package.json` allows,
  use minimatch 11.0.9, and `npm audit` finds nothing.

## [1.3.1] - 2026-11-13

### Added

- **Your studies count as a source of knowledge.** When the posting asks for knowledge your field
  of study may have covered (for example warehouse management for a logistics degree) and your profile
  does not say so yet, the gap questions ask which courses you had, with typical course names as
  a hint and a reminder to list only the ones you really had. Your answer goes to your profile, and
  the CV can then say you know the topic both in practice (work, projects) and in theory (courses).
  The name of the degree alone is not enough, because programmes with the same name differ: without
  your answer the AI may only offer this as a yellow suggestion.
- **Importing from GitHub also checks the projects you already have.** The button, now *Add and
  refresh projects from GitHub*, used to skip every repository already in your profile. Now a
  project with a link to its repository is checked whenever the repository has changed since the
  last import, and right away the first time: the AI compares the README with what your profile
  says about the project, and new points and technologies are added to it, marked *updated from
  GitHub*. Nothing is removed or rewritten: the name, description, dates and existing points stay,
  and a number that is not in the repository is dropped, as for new projects. A project that only
  has the same name, without a link, is left alone. Repositories without changes cost no AI call.

### Fixed

- **The AI recruiter no longer treats recent dates as the future.** Its prompt did not say what day
  it is, so the model judged dates by its own training date: a project from two months ago was a
  red flag, and it suggested "fixing" a real date into a wrong one. The prompt now gives today's
  date, and a suggested fix that only changes dates is dropped, because the dates in the CV come
  from your profile. The date alone did not stop the model from calling September 2026 "the future"
  in November 2026, so the program now checks it: a review that says dates are in the future while
  no date in the CV is later than today goes back to the model. A suggested fix that changes
  nothing is dropped too. A report made before this fix keeps its old comment until you score the
  CV again.
- The gap questions also know today's date, so experience marked *present* or from recent months
  counts up to today when compared with a requirement such as "2 years of experience".
- **A keyword phrase with one word inserted counts in the CV score.** "wdrażaniem systemów ERP" in
  the summary left "wdrażanie ERP" on the list of missing keywords, because only a short word like
  "w" or "i" could stand between the words of a phrase. In the CV score any one word may now stand
  there, as in a recruiter's search for both words, but not a list or sentence break and not a
  negation ("wdrażanie bez ERP"). Checks against your profile stay strict: "zarządzanie dużymi
  projektami" in the profile still does not confirm "zarządzanie projektami" for a new CV line.

## [1.3.0] - 2026-11-11

### Added

- **Mock interview.** In the *Rozmowa* tab an AI recruiter asks 6-8 questions for the posting one
  at a time: introduction and motivation, the experience closest to the role, a situational task
  from the duties, knowledge from the required skills, tools, a question about a gap, and one
  question in English when the posting requires English. It also probes what the program finds in
  your CV itself: a skill no experience point or project shows, a point without a number, project
  dates that differ from your profile (for example from GitHub). After a vague answer it asks at
  most one follow-up; you can skip a question, finish at any time, resume later or start again.
  Every answer gets a 1-5 score on five fixed criteria (the length one counted by the program from
  the number of words, 45-180 being best), what was good, what was missing, factual
  errors (only when the model is sure, without invented article numbers or links) and a stronger
  version that may use only facts from your profile, your CV and your own answers: missing details
  stay as placeholders in brackets, and a number or a name from anywhere else goes back to the
  model; if it keeps adding one, the answer gets feedback without a stronger version instead of
  stopping the interview. New facts from your answers reach your profile only when you click *Add to profile*. The
  summary adds your average, strengths, what to improve, the placeholders to prepare, topics to
  review, feedback on your questions for the company and the cost of the interview, and summaries
  of every attempt are kept. About the company the recruiter knows only what the posting says. The
  whole conversation goes through polanon masking when it is on.

### Fixed

- **The CV title no longer claims what your profile does not confirm.** The title is still copied
  from the posting, but when it names a tool, certificate or named skill from the posting, or a
  driving licence category, that your profile (with your *I have this* answers) does not confirm,
  it becomes a yellow suggestion like a number from outside the profile. The CV keeps a safe title
  without that name ("Junior Developer" instead of "Junior Java Developer", "Kierowca zawodowy"
  instead of "Kierowca zawodowy kat. C+E"), or the title from your profile, until you choose *It's
  true, keep it* or *Use the safe version*. Words that only describe the job ("Kierowca
  zawodowy", "Logistics Coordinator") are not checked. A title you accepted or typed yourself is
  not questioned again when the CV is improved or shortened.

## [1.2.0] - 2026-11-10

### Added

- **Quality evaluation of CV generation** (for developers). `npm run eval -- --model <id>` runs 18
  fictional profile and posting pairs, including traps, through the same CV generation as the app
  and reports which attempt passed the checks, what they caught, keyword coverage, whether the CV
  fits one page, forbidden facts that got through, and cost and time per CV. CI runs it on a mock
  model only. The first run, on Claude Haiku 5.5, is described in `evals/README.md`.
- In *Szukaj pracy*, an offer you already made a CV for shows *CV already made*, linking to that
  application, so it is easy to spot after the offers are refreshed and rearranged.
- **Add entries in the CV editor.** Experience, Projects and Education have *+ experience*,
  *+ project* and *+ school* buttons, for example for the company you work at now. As soon as the
  entry has a role or company (a project its name, a school its name or field), it is also added
  to your profile, so the next CVs include it.
- **Sync with profile.** Each CV version remembers what your profile held when it was made. In
  *History* and next to the version picker, *Sync with profile (n)* shows how many things have been
  added or changed since (from the career advisor chat, gap answers, profile edits or GitHub) and
  brings them into a new version without touching your own edits in the CV. A changed role,
  company, school, place or date of an entry the CV already has is copied straight from the
  profile, without the AI. The AI writes only what is new (entries, points from new achievements
  or facts, skills, certificates, languages), and only those new parts are taken from its answer:
  your summary, points and order stay word for word, and points you removed do not come back.
  A CV that grows past one page is not shortened on its own; you get a note and can remove
  something or use *Shorten to 1 page*. When nothing new fits the posting, no version is added and
  the counter goes back to zero. The previous version stays in the list. Corrections made in the
  CV editor itself do not come back as changes. When there is nothing to sync, *History* offers
  *Generate again* instead, after a confirmation that says your own edits do not carry over.
- **Instruction for the AI.** At the bottom of the CV editor you can tell the AI what to change, for
  example "add my vocational placement and scouting from my profile". It does only that, using only
  facts from your profile, does not bring back what you removed on purpose, keeps the CV to one page
  and saves the result as a new version.
- **How you refer to yourself.** Creating a profile asks for *on*, *ona* or *ono* (it can be changed
  in *Mój profil*). The gap questions and the career advisor address you in the matching Polish
  forms ("wykonywałeś", "wykonywałaś", "wykonywałoś"), and interview answers and cover letters use
  them in the first person. Profiles without a choice keep the neutral wording. Before, gap questions
  often needed several AI calls because the model kept writing gendered forms.
- **Updates from Settings.** When a newer PolCV release is on GitHub, Settings show it with an
  *Update PolCV* button for copies made with `git clone` (it runs `git pull`, `npm install` and the
  build, then asks you to start PolCV again) and a link to the releases page otherwise. The release
  is checked through GitHub's public API at most once an hour.
- **Install the spaCy model** for polanon with one button in Settings (`polanon[ner]` and the Polish
  `pl_core_news_md` model, about 50 MB), after a confirmation that shows the commands.

### Changed

- **You choose what *Improve automatically* changes.** The button now opens a list in the report:
  the recruiter's fixes (current text and proposal), keywords your profile backs up, weak criteria,
  repeated words and mixed date formats. Nothing is ticked in advance, and the AI changes only what
  you tick. It answers with changes to specific places (replace, add or remove a point, the
  summary, the headline, skills) instead of a whole new CV, and anything outside your choice is
  sent back, so the rest of the CV, including your own wording, stays word for word. Mixed date
  formats are fixed by the app without the AI. A CV that grows past one page is not shortened on
  its own, and the message lists what changed. The list needs a current score; after editing the
  CV, *Score again* comes first.
- **One place for OpenRouter keys, and an environment variable that wins.** All keys now live in
  `data/settings.json`: the key from Settings and the keys of profiles that pay from their own
  account, which used to be stored in each `profile.json` and are moved over on the first start.
  `OPENROUTER_API_KEY` now takes precedence over both instead of being the last fallback, and it
  is never written to disk. Settings and both READMEs say plainly where the key is kept.
- **Commands from Settings run only after you confirm them.** Updating PolCV (`git pull --ff-only`,
  `npm install`, `npm run build`) and installing polanon or its spaCy model (`pip install`) first
  show the exact commands the server is about to run, and the server runs them only when the
  request carries exactly those confirmed commands. Before, the PolCV update dialog only
  described the steps. The README has a new security section about this and the Host and Origin
  checks.
- **Posting links are fetched as PolCV.** The app now identifies itself as `PolCV/<version>` with a
  link to the repository when it fetches a posting, also in the Chromium fallback, instead of
  posing as a Chrome browser. When a site blocks automated requests (403, 429, 503 or a "verify you
  are human" page), the app asks you to paste the posting text right away instead of trying again
  with a browser.
- **No en dashes either.** Besides the long dash (—), the CV, cover letters and everything the AI
  writes now use a plain hyphen instead of the en dash (–): dates read "07.2025 - 09.2025", ranges
  "2-3", and the template separates role and company with " - ". Older versions are shown and
  exported the same way without being written again. Text copied word for word from a posting,
  such as its GDPR clause, stays as it is.

### Fixed

- A CV that still runs over one page after the AI shortened it is shortened once more, starting
  from the shorter version, when a CV is written, after the instruction for the AI and with
  *Shorten to 1 page*. In the quality evaluation a very long profile took 2 pages after a single
  pass. If it still does not fit after the second pass, it is saved as it is: the page count in the
  editor shows it, and *Shorten to 1 page* still works.
- The skills list is now checked against your profile in a new CV, after *Improve automatically* and
  after the changes you pick from the report. A specific skill the profile does not confirm (a
  technical name such as "TypeScript" or "Google Ads", or a skill the posting asks for, such as
  "Java") goes back to the model, also with a note such as "(w nauce)", and missing skills show
  up in the report instead. Before, only the editor warned about it, and in the quality evaluation
  Claude Haiku 5.5 added such skills to 3 of 18 CVs. A skill in other words passes when the names in
  it are in the profile: "CMR documentation" in a CV in English for "dokumenty CMR", or "Obsługa
  systemu TMS" for "system TMS" (this one still gets the editor warning). Skills the CV already had,
  such as ones you added yourself, are kept when it is improved.
- The CV summary may use the past tense in the candidate's own form when the profile says how they
  refer to themselves, for example "Ukończyłam technikum" for *ona*. The check used to reject every
  gendered past form, which in the quality evaluation made Claude Haiku 5.5 give up on 2 of 18 CVs
  after three attempts. Forms of another gender and the second person still go back to the model,
  and profiles without a choice keep the present tense only.
- The career advisor now writes a job, internship or volunteering you describe in the chat into the
  *Experience* section of your profile (role, company, dates, achievements). Before, it was saved
  only as loose facts, so the profile's *Experience* stayed empty. The same company under another
  legal form (for example "Sp. z o.o." and "SPÓŁKA Z OGRANICZONĄ ODPOWIEDZIALNOŚCIĄ") gets new
  achievements instead of a copy.
- The pracuj.pl link under *Otwórz wyszukiwanie* showed no offers for manual trades (mechanic,
  welder, painter and the like): its level filter allowed only trainee, assistant and junior, while
  the portal marks these offers as *manual worker*. That level is now included for every seniority.
- The career advisor no longer leaves remote work on for someone looking for local or manual work,
  which filled the results with unrelated remote offers.
- An entry added with *+ experience*, *+ project* or *+ school* and left empty no longer leaves an
  empty block in the preview, the PDF or the score.
- The CV summary is now in the first person from its first sentence ("Jestem studentem…",
  "Studiuję…") instead of opening like a description of someone else ("Student kierunku X,
  pracujący z…"). A summary that opens with a role noun or a participle after a comma goes back to
  the model for a fix.
- Shortening a CV to one page could silently drop a school (for example a technical secondary school
  with a vocational title). Every school in the profile now stays in the CV, with fewer details if
  space is short, and a CV that misses one goes back to the model for a fix.
- *Improve automatically*, *Shorten to 1 page* and the instruction for the AI no longer make the AI
  rewrite text you wrote yourself: the style checks (first person in the summary, noun forms in
  points) apply only to what the AI writes anew, so your own wording passes as it is.
- An answer to a long gap question that lists several tools ("Selenium, Cypress or Playwright")
  no longer confirms all of them: *Improve automatically* and the skill check count only what the
  answer itself says. A short topic, such as a keyword confirmed with *I have this*, still counts.

## [1.1.0] - 2026-11-08

### Added

- **Courses and certificates.** Once the CV is ready, a new tab suggests the courses and
  certificates that would help most for that posting, starting with those that cover required
  skills the profile does not confirm. Each one shows the provider, whether it is free, how long it
  takes, which requirements it covers and a search link; the AI gives no links of its own, so it
  cannot make one up.
- **Projects from GitHub.** On *Mój profil*, enter a GitHub username or profile link and the app
  reads your public repositories (the 10 most recently updated, forks skipped) and adds them as
  projects with a short description, technologies, dates and a link. The AI writes only what the
  repository descriptions and READMEs say, and a number that is not in them is dropped. Projects
  already in the profile stay untouched, missing technologies are added as skills, and the GitHub
  link goes into your contact links.
- **Reviews on GoWork.** Under every company name (career advisor offers, History and the
  application page) there is a link that opens a search for employer reviews on GoWork.pl. The
  company's legal form ("sp. z o.o.", "S.A." and the like) is left out of the search, and the app
  fetches nothing from GoWork.
- **"I have this" in the ATS report.** Click a missing keyword (required or nice to have), write
  briefly where you use it, and the answer is saved to your profile like a gap question answer.
  *Improve automatically* then works it into the CV.
- **Fill in data for fixes.** Fixes marked "needs your input" have a *Fill in* button. The answer
  goes to your profile, and the next *Improve automatically* applies that fix with your data.
- **CV edits update the profile.** Facts you correct in the editor are saved to your profile too:
  roles, companies, dates, project names and links, points (as achievements), new skills,
  technologies, languages, certificates and interests. The title and summary stay in the CV, since
  they are written for one posting, and an English CV made from a Polish profile changes nothing.
  The editor says what it updated.
- **polanon updates.** Settings show the installed polanon version next to the newest one on PyPI
  and, when a newer one is out, an *Update to …* button that runs the same `pip install --upgrade
  polanon` as the install button. The version check asks PyPI's public API only, at most once an
  hour.

### Fixed

- Gap questions no longer fail with "wrong format" for large profiles: the answer limit is higher, the
  list of covered requirements is shorter, and when the model keeps writing gendered forms such as
  "używałeś" after its retries, the questions are accepted instead of stopping the CV.
- Writing a CV with Claude Haiku 5.5 no longer fails with "the model looped or cut its answer off".
  The model spent its whole answer limit on thinking before writing anything; reasoning is now turned
  off for JSON answers (models that must reason think briefly instead). The app also checks which
  parameters a model supports and stops sending a temperature to models that ignore it, so providers
  that enforce the answer format are found again.
- CVs fit on one A4 page again. When the text runs a little over, the template shrinks the font and
  spacing (never below 8.6 pt), then the margins (never below 10 mm), in the preview, the PDF and
  the score alike. When even that is not enough, the AI shortens the new CV once by as much as it
  runs over, keeping the posting's keywords. An older version that still spills over has a
  *Shorten to 1 page* button next to its page count. The prompt also asks for a shorter CV from the
  start (about 300-420 words, one-line points).
- The Polish CV summary is written in the first person, as the candidate writes it ("Znam…",
  "Tworzę…"), instead of the third person ("Zna…", "Tworzy…"). Present tense keeps it free of
  gendered past forms, and a summary in the third person goes back to the model for a fix. Points
  keep the usual noun form ("Tworzenie…").
- With *Mask personal data* on, more of your own data is masked before it reaches the AI: the
  GitHub or LinkedIn login from your profile and project links wherever it appears, also without
  the link (the GitHub import sends it as a JSON field and in repository names), your surname on
  its own, also in lowercase, and a street with a house number in the location field, while the
  city stays readable. The GitHub account you import projects from is masked too, even when it is
  not the one in your profile.

## [1.0.1] - 2026-11-03

### Added

- **English interface.** A PL | EN switch in the header changes the whole app, including the
  messages from the server and everything the AI writes for you (gap questions, notes, the report,
  the career advisor, interview prep). The CV itself still follows the language of the posting.
- The version number at the bottom of Settings, with a link to this changelog.
- Demo animations in both READMEs, and CI that runs the types, tests and build on Ubuntu and
  Windows, plus the masking tests against the real polanon package.

### Changed

- **An honest ATS score.** Keywords count from the CV content by section: full credit in the
  summary, experience, projects and education, half credit when a keyword appears only in the
  skills list or the headline. The GDPR clause no longer counts as keywords, soft skills count only
  when a bullet shows them, and Polish inflection is understood (bazy/baz, praca/pracy).
- Pending suggestions are scored as their safe version, and a missing AI review gives no total
  ("ocena niepełna") instead of an inflated one.
- **"Popraw automatycznie" works from a plan.** The app first works out what can honestly be
  improved: keywords the profile supports, keywords to move from the skills list into a bullet,
  the recruiter's fixes that need no new information. When there is nothing to do, it does not
  call the AI and lists what you could add to your profile instead. A new version becomes current
  only when it does not score lower.
- CV bullets always use noun forms in Polish and start with a verb in English; company names and
  dates come from the profile, and a number that is not in the profile becomes a yellow suggestion.
- The AI recruiter scores all five criteria against an anchored rubric and asks you direct
  questions when it needs more information.
- Gap questions avoid gendered forms such as "miałeś(-aś)".
- The AI no longer writes long dashes in CVs and letters.
- Automated job search covers nofluffjobs only and is off by default; every proposed role has
  search links for pracuj.pl, justjoin.it and nofluffjobs that you open yourself.
- The profile saves itself a second after each change.

### Fixed

- Saving two things at once could corrupt the data files; slow operations could overwrite each
  other's results (job searches, advisor chat, notes).
- A rejected yellow suggestion came back after editing the same bullet.
- Unsaved profile edits, including an imported CV, were lost when leaving the page.
- Gap answers piled up in the profile on every retry.
- PDF downloads and AI actions could miss the last edit.
- A failed Chromium launch crashed the server; `start.bat` did not retry an unfinished install and
  closed the window on errors.
- A posting link to a PDF sent raw bytes to the AI; large profile photos made huge CV PDFs; a
  temporary map service error was remembered as an unknown city.
- Errors after long actions appeared outside the visible area, and the chat lost the cursor after
  every message.

### Security

- The API answers only on `localhost` and refuses changes requested by other websites.
- The custom Python path for polanon must point to a local Python.

## [1.0.0] - 2026-11-03

First public release: a CV tailored to one job posting, scored the way an ATS and an AI recruiter
would, with a career advisor, interview prep, cover letters and optional masking with polanon.

[Unreleased]: https://github.com/boromat/polcv/compare/v1.6.0...HEAD
[1.6.0]: https://github.com/boromat/polcv/compare/v1.5.1...v1.6.0
[1.5.1]: https://github.com/boromat/polcv/compare/v1.5.0...v1.5.1
[1.5.0]: https://github.com/boromat/polcv/compare/v1.4.3...v1.5.0
[1.4.3]: https://github.com/boromat/polcv/compare/v1.4.2...v1.4.3
[1.4.2]: https://github.com/boromat/polcv/compare/v1.4.1...v1.4.2
[1.4.1]: https://github.com/boromat/polcv/compare/v1.4.0...v1.4.1
[1.4.0]: https://github.com/boromat/polcv/compare/v1.3.1...v1.4.0
[1.3.1]: https://github.com/boromat/polcv/compare/v1.3.0...v1.3.1
[1.3.0]: https://github.com/boromat/polcv/compare/v1.2.0...v1.3.0
[1.2.0]: https://github.com/boromat/polcv/compare/v1.1.0...v1.2.0
[1.1.0]: https://github.com/boromat/polcv/compare/v1.0.1...v1.1.0
[1.0.1]: https://github.com/boromat/polcv/compare/v1.0.0...v1.0.1
[1.0.0]: https://github.com/boromat/polcv/releases/tag/v1.0.0
