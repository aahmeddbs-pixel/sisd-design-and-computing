# Design and Computing

One sign-in page for the Computer Science (Python Pathways), Design and IT courses.

**Student link:** https://aahmeddbs-pixel.github.io/sisd-design-and-computing/
**Admin:** https://aahmeddbs-pixel.github.io/sisd-design-and-computing/admin.html

- Students choose Computer Science, Design or IT (Grade 10 only) and only see that course.
- Sign-up asks for course and grade; only the admin can change a student's course, grade, level or teacher.
- Every sign-in is logged to the teacher with the course chosen; wrong-course attempts are stopped and logged.
- The top 5 House Points of every lesson are emailed automatically to the teacher by the email script (`verify-script.gs`, a 10-minute timer), about 15 minutes after the class goes quiet, even when nobody has the admin page open. The admin page switches the timer on by itself once the script has been redeployed (or run `setupHousePoints` once in Apps Script).
- Dark mode: `sdc.js` checks every page and switches any text that is too close in colour to its box to dark or light ink, so everything stays readable.

## Sync sheet (26 Nov 2026)
- Students' saved work, accounts and keys go to a Google Form whose linked sheet is read back by the site. A sheet stops taking rows once it is full: **SDC Sync 1** filled on 16 Nov, **SDC Sync 2** on 24 Nov at 11:54 (no work was saved online after that).
- New rows now go to **SDC Sync 3** (form and sheet owned by the platform's Gmail; the sheet is "anyone with the link can view", and everything in it is scrambled). Sync 1 and Sync 2 are still read, so nothing saved before is lost.
- **New sheets are made automatically** by `sync-rotator.gs`, an Apps Script project ("SDC Sync Rotator") in the platform's Gmail with a 30-minute timer. It moves to a new form + sheet ("SDC Sync 4", 5, …) when the current one reaches 35,000 rows or about 80 MB of text, or straight away if two test rows in a row fail to arrive. It emails the teacher each time.
- Every sync spreadsheet from Sync 3 on has a **Directory** tab listing all the sync sheets (newest last, the one in use marked "current"); a full sheet's Directory points on to the next. `sdc.js` follows it from the newest sheet it knows, remembers it on the computer (`sdc_syncdir_v1`) and checks again every 10 minutes; Python Pathways (`pp-sync.js`) and the Design course use the same list. Rows queued for an older form are sent to the current one. Until the Directory tab exists, the sheets written in the code are used.
- The sheets written in the code (`SYNC`/`SYNC_OLD` in `sdc.js`, `CFG` in `python-pathways/pp-sync.js`, `syncForm`/`syncSheet`/`syncOld` in the Design course's `index.html`) are only the starting point and never need changing again.
- Study Plus (28 Dec 2026) saves online only what changed (changed topics and new reports, rows starting `d1.`), with a full copy (`s1.`) after every 15 changes or once a day; a save with nothing new writes nothing. Loading puts every copy and change together.
- Design and IT now send a full copy of a student's work at most once a minute while they type (it was every 10 seconds plus every time they left a box), and always straight away when they leave or switch away from the page. This keeps the sheet from filling up so fast.

## Private sections
- Some private, locked sections exist for named users only. They are visible to the super admin only; details are not kept in this public file.

## Grade 7 Game Development unit (Scratch or MakeCode Arcade, at least 5 levels)
- A 9-week Computer Science unit (+ optional showcase week) in `/python-pathways/game-dev.html`, with its content in `/python-pathways/game-dev-data.js` and the Scratch lessons in `/python-pathways/scratch-academy.js` (block pictures drawn by `scratchblocks.min.js`, MIT licence).
- Off by default. Super admin → 🔀 Switches → **Computer Science units**: switch on **Unit** (Grade 7 CS students then see a card above their Python lessons) and open each of the four stages when the class is ready. Stored in the signed switches state as `unlocks.cs7gd = { on, s1, s2, s3, s4 }`.
- Students choose Scratch or MakeCode Arcade in Stage 1. Every game must have **at least 5 levels** (up to 8).
- Stages: 1 Game Idea (game research, audience survey of 3 people, research summary, proposal, pixel sprite, success criteria), 2 Level Design (a map and full write-up for every level, game flow, code plan of 8+ rules, test plan of 6+ tests), 3 Build & Test (share link, milestones with ★ must-haves, diary, test log of 8+ tests), 4 Playtest & Evaluate.
- Every section has a **📋 How to do this section, step by step** guide.
- **🐱 Scratch Academy** tab: 26 lessons, Beginner → Intermediate → Advanced (sequence, variables, selection, operators, count- and condition-controlled loops, problem-solving, broadcasts, controls, animation, collisions, lives, timers, sound, gravity, clones, My Blocks, lists, a 5-level engine, enemy AI, power-ups and keys, bosses, game states, debugging, sharing, scrolling). Each has the blocks, a step-by-step task, a challenge and a 3-question check; a lesson is ticked when all 3 are right. The course map shows each week's lessons.
- **🧰 Toolkit** switches between Scratch recipes (blocks) and MakeCode recipes (JavaScript).
- **🤔 Why can't I submit?** on every task, every level and next to Submit: lists exactly what is blocking it (too few words, empty rows, random keys, filler, the same words repeated, copied from the example, the same answer pasted into two boxes or two levels, missing map start/goal, wrong share link, unticked ★ milestones). Spelling and grammar never block: they are shown as advice only (spelling checked against `words-en.txt`, loaded only when a 🤔 button is pressed).
- Share links accepted: Scratch projects, MakeCode, or a OneDrive link to a saved .sb3. Scratch games play inside the page.
- Work saves on the computer and, locked with the student's Computer Science key, online ("W" rows). Submissions go to the teacher log (`gamedev`, now with platform and completed Scratch lessons) and appear in the dashboard's **🎮 G7 Game Dev** tab with feedback and PDF.

## Download my work (Word), every course (Nov 2026)
- **Design and IT:** each unit on the student's home page (and last year's units under History) has **⬇ Download my work (Word)**, also on the "Download and hand in" step. One .docx with every strand of Criteria A to D: the task wording, then the student's own answers, tables, sketches and screenshots. Criteria with nothing answered are left out.
- **Computer Science (Python Pathways):** **📄 Download my work (Word)** on the lessons page and the Submit step. Every level the student has worked in, each lesson's Exercise 1–3 with the task and the student's code, and whether it was solved.
- **G7 Game Development:** **📄 Download all my work (Word)** under each stage. Every stage with answers, tables, the pixel sprite and level maps as pictures.
- Never included: worked examples, example answers/levels, hints, practice questions. Built in the browser by `python-pathways/work-docx.js` (CS and Game Dev) and the Design course's own report builder.
- **Practice is not assessed:** practice questions no longer appear in strengths, improvements or next steps (student feedback, staff auto-notes, the Design criterion PDF and the text sent to the teacher log). The Python skill level now comes from the three lesson exercises only (Mastered = all three solved without advice). Practice still counts for House Points, weekly rankings and unlocking Submit.

## Grade 10: one login for Design and IT (Nov 2026)
- A Grade 10 student uses the **same username and password** for Design and IT. Choosing either course at the front page and signing in works; the account is no longer blocked as "registered for the other course".
- Once signed in, **Change course ▾** shows **Switch to IT** / **Switch to Design**. Switching saves and sends the current work first and does not ask for a new sign-in.
- Each course keeps its own units and work; the unit last open in each course is remembered. Every switch is logged to the teacher log (`switchcourse`), and the staff dashboard shows "also IT" / "also Design".
- Applies to Grade 10 only (`g10Pair` in `sdc.js`, `g10Both` / `g10Switch` in the Design course). Other grades are unchanged.

## Students see only their own grade and course (Nov 2026)
- Grade 10 Design/IT students: **Change course** offers only Design ⇄ IT (never Computer Science, Study Plus or anything else).
- Computer Science is only for Grades 6–8 and 11–12: a Grade 9 or 10 account is stopped at sign-in and logged (`wronggrade`), both in `SDC.confirm` and straight away in Python Pathways.
- Design/IT: "See what other grades are learning" is gone for students (test student only); a student can't open a unit outside their own grade and course, and the year group is never shown as a fallback.
- Voice Studio opens only for 12 hours after a staff sign-in on the Staff dashboard (cleared by **Lock**).

## 📍 Class progress, Design and IT (Nov 2026)
- On the dashboard's **Students & progress** tab, **📍 Class progress** opens one view per grade (G6, G7, G8, G10 DES, G10 IT, with a class picker where a grade has more than one class).
- It shows where every student is working (criterion and strand), a count of students at each place, and a grid of Criteria A–D, strands i–iv: ✓ complete, ● started, 📍 the strand they are on.
- 🟢 means the student has that strand open right now (from live view); otherwise the place comes from their latest saved work. It refreshes by itself every 30 seconds.
- The super admin sees every class; a teacher sees only the students who chose them.

## Criterion feedback and the integrity check, Design and IT (Nov 2026)
- **Send feedback** is for Computer Science only. Design and IT (all grades) use the criterion feedback PDF instead.
- Strengths, Improvements and Student developments are written **strand by strand**: each line names the strand and the exact part of the task, says what the student did or still needs to do, and quotes their own words where it helps. Practice ("Exercise") questions are never assessed.
- **Grades 10–11:** in depth, with MYP command terms (justify, evaluate, judgement, the level 7–8 descriptor). **Grades 6–9:** detailed, in easy words.
- **Before every criterion feedback PDF** (one student or a whole class) an **academic integrity check** runs on the assessed work and its brief is printed at the bottom, marked teacher only. It is also in the student's feedback window (🔎).
- Methods: typed vs pasted characters per answer (the Design course records this from 27 Nov 2026), typing volume vs saved work, AI-typical wording, formatting from other tools (markdown, em dashes, smart quotes, US spellings), sentence rhythm, vocabulary for the grade, style shift, similarity with classmates' answers to the same task (names the student and quotes the shared words), and copied task wording. Indicators, not proof.

## Grade 6 Computer Science paused (19 Dec 2026)
- Python Pathways is paused for Grade 6: `CS_PAUSED_GRADES = ["6"]` in `python-pathways/index.html`. Grade 6 students are stopped at sign-in (and new Grade 6 sign-ups) with a friendly "paused, your work is saved" message, logged as `cspaused`.
- Nothing is deleted: accounts, progress, saved code and the sync sheets are untouched. Test accounts still get in.
- To resume: remove "6" from that list (one-line change). Grades 7–8 and 11–12 are unchanged.

## Esports electives, Grades 6–8 (2027–28)
- Staff-only page: `esports.html` (opens for 12 hours after a staff sign-in, like Voice Studio). Content in `esports-data.js`.
- Grade 6 Rookie Arena → Grade 7 Contender League → Grade 8 Pro League. 3 units a year (one a term), 10 sessions a unit, 50-minute lessons, 3 lessons a fortnight (sessions 1, 3, 5, 7, 9 add an Arena Lab).
- Each session: hook, key ideas, timed lesson flow, solo quest, squad mission, Arena Lab, platforms, career spotlight, future-of-gaming link and a progress check. ▶ Present mode with timers; print/PDF per session or whole course.
- Calendar tab: dates from the UAE MOE 2027–28 calendar (the school's own 2027–28 calendar not yet published; Eid/Ramadan are expected dates).
- Elective, not graded: the Interest & Progress tracker saves on the teacher's computer as they type, with Download backup / Restore.
- Super admin → 🔀 Switches → **Esports electives**: `unlocks.esp6/esp7/esp8 = { on, u1, u2, u3 }`. All off by default; closed units show only their title (the super admin can preview).

## Staff passwords (31 Dec 2026)
- Teachers need at least 8 characters with letters, a capital, a number and a symbol, and choose a new one every 60 days (reminder in the last 7 days). The super admin is exempt and keeps the separate 14-character rule and email approval.
- Code: `staff-pw.js`, used by `admin.html` and the Design course's teacher sign-in. A change is signed with the teacher's own key and saved as a `TP` row in the sync sheet; only a slow one-way check of the password is stored.
- Forgotten password: Super admin → Teachers → **Reset password** gives a temporary one that must be replaced at the next sign-in.
- Teachers stay signed in to the Design teacher tools for 12 hours at most.


## Hosting (31 Dec 2026)
- Live address: https://design-and-computing.vercel.app (Vercel project `sisd-design-and-computing`). It is a copy built from the `main` branch of the three course repositories. **After any push here, the Vercel project has to be deployed again** or users won't see the change.
- The old GitHub Pages address sends everyone there (`move.js`, `moving.html`, `arrive.html`). To go back to the old site: set `MODE` to `"off"` in `move.js` and publish.
- Fallback copy from before the move: branch `backup-before-vercel-2026-12-31` in each repository.
- Study Plus loads `islam-gate.js` and `famail.js` from the `mental-maths` site, and the family planner pages there load `planner-session.js` from here: both stay public until that is changed.

## Old sign-in stops: 00:00, Sunday 10 January 2027 (Dubai time)

- The date is `OLD_OFF` in `sdc.js`. It is checked against the website's own clock, so changing a computer's clock does not get round it. To postpone, change that one line, push, and redeploy.
- Before the date: students see a reminder when they open the app, after signing in, and when they return to the tab (at most every 5 minutes).
- After the date: students need their avatar name and avatar password. Staff, the test student and Study Plus UK are not affected.
- A student with no avatar asks their teacher from the sign-in page. Approve lets them sign in once with the old details (one hour) and they must make an avatar.
- A student who forgot the avatar password: the teacher resets the PIN or password as usual. It opens once, and the student chooses a new avatar password.
- The first avatar sign-in after the date also switches the old PIN or password off in the online records (`retireOld` in `avatar.js`). Turning the date back does not bring those old ones back: the teacher resets the account instead.
