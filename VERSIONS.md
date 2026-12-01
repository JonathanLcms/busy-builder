# Busy Builder — Rounds

- Round 1 — Built V1: dump a task list, AI returns a clean schedule with questions.
- Round 2 — Week support: tasks could carry a day, schedule spans Mon–Sun.
- Round 3 — Today / This Week tabs sharing the same AI.
- Round 4 — Week tab got an input box per weekday plus "Any day".
- Round 5 — Look + feel polish for judging (bigger title, steps, chips, Clear + Copy).
- Round 6 — Custom shortcuts: users create codes like HW = Homework to type less; the AI writes the full name in the schedule.
- Round 7 — Alarms tab: set a date/time + short note; a banner pops up and beeps when the time hits (while the app is open).
- Round 8 — Email tab (optional): enter an email, press the button, and your own mail app opens with the schedule pre-filled — each event listed with its times and name.
- Round 9 — Email tab now sends for real through the server via EmailJS (no mail app opens); added "which schedule(s)" checkboxes. Needs EmailJS keys in .env to activate.
- Round 10 — App moved to docs/ so GitHub Pages serves the real app at jonathanlcms.github.io/busy-builder (AI + email still need the local server).
- Round 11 — Live site can now do AI + email: when no local server is detected, the page asks for your OpenAI key once (saved in your browser only, never in code/GitHub) and calls OpenAI directly.
- Round 12 — Save file export/import: download all your work as a .json file and load it later to resume (AI key excluded for safety).
- Round 13 — AI key now comes through the MindDo key service (getKey) on the server — no key stored in code.
- Round 14 — Ready for Vercel: api/ folder serves /api/ask + /api/email online, vercel.json serves docs/ as the site, and server.js reuses the same functions so localhost still works. Secrets move to Vercel env vars.
- Round 15 — Mark tasks done: a Done button on each schedule slot frees up that time (struck-through + "free now"), saved in the browser and shown as FREE TIME in Copy/Email.
- Round 16 — Fixed times: locked blocks like School and Sleep that never move. The AI is told to plan around them, they render as "fixed" rows in the schedule, and they appear in Copy/Email.
- Round 17 — "Too much? Lighten it" buttons: one tap asks the AI for a gentler version of the day/week — it suggests moving, shortening, or dropping things kindly instead of pushing harder.
- Round 18 — Task length setting: a default minutes value gets appended to any task without its own time before the AI plans, so every task has a length and the AI doesn't need to ask.
