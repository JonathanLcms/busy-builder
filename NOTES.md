# Busy Builder Notes

- OpenAI model with "luna" in its name: `gpt-5.6-luna`
- The AI connects through getKey() (keygen.js — server only; MindDo key service)
- Saves on this computer only for now
- After each save point, push it to GitHub.

## How to run
Open a terminal in this folder and run:

    node server.js

Then open http://localhost:3000 in your browser.

Live site: https://jonathanlcms.github.io/busy-builder/
On the live site it asks you to paste your OpenAI key once — saved in your
browser only (never in code). With the local server running (localhost:3000)
it uses .env instead — the key is never in the page there.

## Put online with Vercel
- `vercel.json` tells Vercel to serve the `docs/` folder as the site.
- `api/ask.js` and `api/email.js` are the small server parts — Vercel runs
  them as functions. `server.js` uses the same functions, so Vercel and
  localhost run the same code.
- How to deploy: on vercel.com, import this GitHub repo, then add two
  Environment Variables — `KEYGEN_URL` and `KEYGEN_TOKEN` (same values as
  the local `.env`). Press Deploy. That's it.
- Optional for the Email tab: `EMAILJS_SERVICE_ID`, `EMAILJS_TEMPLATE_ID`,
  `EMAILJS_PUBLIC_KEY`, `EMAILJS_PRIVATE_KEY`. Without them email still
  works through FormSubmit.
- On Vercel the key service + AI key live in env vars only — never in code
  or on GitHub. `.env` stays in `.gitignore` for local runs.
- Saves stay in the browser (localStorage) — same as now.
- Vercel site address: (fill in after the first deploy)

## What's done (V1)
- Two tabs at the top: "Today" (one-day schedule) and "This Week" (whole week)
- Today tab: one dump box + preferences; Week tab: an input box for each weekday (Mon-Sun) plus an "Any day" box — same AI organizes both
- Week results show in sections per day (Monday, Tuesday, ...); today shows one table
- Buttons send it to the real OpenAI AI through a small local server (key stays on the server, never in the page)
- Follow-up box to answer the AI's question or ask for a change
- Friendly, kind tone only — no pressure or judging (safety plan)
- Quick "sign in" = just a first name, stored locally
- Everything saves in the browser (localStorage) via storage.js, with made-up sample items
- "Thinking..." shown and button disabled while the AI works; friendly error if the key or internet fails

## Where we stopped (Nov 7)
What works now:
- Four tabs — "Today" (one dump box), "This Week" (a box per weekday + "Any day"), "Alarms" (timed reminders), "Email" (optional — sends the schedule through the server via EmailJS; checkboxes pick Today/Week/both; needs EMAILJS_* keys in .env to work)
- Custom shortcuts (like HW = Homework) — type less, AI writes the full name
- "Save your work" card — download everything as a .json file, load it to resume (AI key excluded for safety)
- Real AI organizes tasks into a schedule, asks questions first, stays kind
- Saves in the browser, Clear button resets a tab, Copy button copies the schedule
- Friendly student design with trust chips + the 52% stat in the footer
- Mark a task done: every schedule row has a "Done" button — done slots show
  struck-through as free time (click "Undo" to bring it back). Saved in the
  browser, and Copy/Email shows them as FREE TIME too
- Fixed times card: add blocks that never move (School, Sleep — pick every
  day / weekdays / weekends / one day). They show in the schedule as locked
  "fixed" rows, the AI is told to never schedule over or move them, and
  Copy/Email lists them too. Saved in the browser
- "Too much? Lighten it" buttons on the result cards — one tap asks the AI
  for a gentler version (move, shorten, or drop things). The AI answers in
  the normal result area; it was told to suggest small kind changes only
- Task length card: set a default length (like 30 min). Before the AI plans,
  "- 30 min" gets added to every task line that has no time of its own —
  so the AI always knows how long each task takes and won't have to ask
- My Cycle tab: set a custom cycle length (2-21 days, like a 2-week loop) —
  it builds a box per day ("Day 1".."Day N" + "Any day"), and the AI
  organizes across the whole cycle. Same features as Week: follow-ups,
  lighten button, Done/free slots, copy + email, saves per day

Very next change I want:
- Nothing new requested yet — next step is to try the full flow in the browser and record the 4-minute demo video

## Maybe Later
- Real database instead of localStorage (storage.js is the only file to swap)
- Real accounts/login instead of the name box
- Calendar export / reminders
- Edit or reorder schedule blocks by dragging
- Mobile app version
