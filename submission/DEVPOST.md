Track: **Girls' Education**: stay connected to school when internet access is limited.

## The problem

In many homes there is one phone for the whole family, and mobile data is scarce or costs money. When a girl has to miss school, for example to look after a younger sibling or because school is far away, the day's lesson usually stays at school. Her teacher also has no easy way to know whether she kept up.

**Who it's for:** girls in low-connectivity communities who miss school days, and their teachers.

## What Foldnote does

Foldnote folds a whole lesson and a short quiz into **one link**.

1. **Write.** The teacher writes the lesson in plain words and adds up to 5 multiple-choice questions. A meter shows, as they type, how long the link is, how many text messages it takes and how big the QR code is. The sample science lesson (about 970 typed characters) becomes a 737-character link: **5 text messages**.
2. **Send.** Copy the link into a text message or WhatsApp, or print a **paper copy** that has the full lesson, the questions and a QR code.
3. **Read offline.** On the student's phone the link opens **with no internet**. The lesson is inside the link itself, and Foldnote saved itself on the phone on its first visit (a service worker).
4. **Check yourself.** The student answers on big tap targets made for a small shared screen and sees which answers were right.
5. **Send a return code.** She gets a short code such as `VWD-12-BAA-3`: lesson id, register number, her answers and a check character. **No name is asked for.** She texts it back, and a text message needs no data plan. A "next person on this phone" button lets siblings share one phone.
6. **Count the replies.** The teacher pastes the whole SMS thread. Foldnote finds every code, flags typos and codes for other lessons, scores each student, and shows which question the class found hardest.

## How it works

- The lesson is packed as compact JSON, compressed with the browser's built-in `deflate-raw`, and written in base64url after `#l=` in the link. **Everything after `#` stays on the device**: browsers never send it to a website, so there is no server, no database and no account.
- A small service worker caches the app (about 64 KB gzipped, with system fonts only), so any lesson link opens offline afterwards.
- The SMS meter follows the GSM-7 rules: 160 characters in one message, 153 per part when split, and 70/67 for other alphabets.
- Return codes carry a weighted check character, which catches most single-letter typos made when copying a code from a text message.
- A Content-Security-Policy blocks every network request to other sites. Drafts and progress stay in localStorage.
- Built with React, TypeScript and Vite and hosted on GitHub Pages. 11 unit tests cover link encoding, return codes, counting and SMS sizes. An automated Chrome run against the live site folds a lesson, opens it on a phone-sized screen **with the network switched off**, answers the quiz and counts the reply.

## How I would tell whether it helps

Pilot it with one class for a month. Measure the share of lessons returned on days a girl is absent, before Foldnote and with it, and her quiz scores when she comes back. The "Count the replies" page already produces both numbers without collecting names.

## Limits

- It is a prototype, tested only with made-up lessons and made-up replies in automated browser runs. It has not been tried with real students or teachers yet.
- A phone must open Foldnote once while online before links work offline.
- Text only, to keep links small. Very long lessons no longer fit in one QR code.
- The answer key travels in the link, so the quiz is for practice and for the teacher's count, not for exams.

## Sources

- UNICEF, Girls' education: https://www.unicef.org/education/girls-education
- UNICEF and ITU (2020), *How many children and young people have internet access at home?* Two thirds of the world's school-age children have no internet connection at home.
- GSMA, *The Mobile Gender Gap Report*: women in low- and middle-income countries are less likely than men to own a smartphone or use mobile internet.

## Credits

- Code libraries: React, Vite, Vitest (MIT); qrcode-generator by Kazuhiko Arase (MIT).
- Demo video: narration by Kokoro-82M text-to-speech (Apache-2.0) run locally, screen capture with Playwright, editing with FFmpeg.
- The two sample lessons were written for this project. Every reply, register number and phone number in the demo is made up. No real student data is used.
- Reused from my earlier project: only the GitHub Pages workflow file, the LICENSE text and the build config pattern. All app code was written during unihacks.

## AI statement

This project was made by Aayush Shah with the assistance of Claude Code. Claude was used to propose the idea, write the code and test features, and draft the write-up, slides and demo video. The app itself uses no AI. The video narration is a synthetic voice (Kokoro text-to-speech).
