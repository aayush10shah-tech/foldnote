# Foldnote

**A whole lesson, folded into one link.** A teacher writes a short lesson and a few questions. Foldnote packs all of it into a single link that travels by text message, WhatsApp or a printed QR code. On the student's phone the lesson opens even with no internet. After the quiz the student gets a short code and texts it back, so the teacher knows who did the lesson without anyone needing a data plan.

Live: https://aayush10shah-tech.github.io/foldnote/ · Demo video: https://youtu.be/lW9qZZyIDb4 · Built for **unihacks** (Girls' Education track) by Aayush Shah.

## Who it is for

Girls who miss school days, for example to care for younger siblings or because school is far away, in homes where one shared phone is the only device and mobile data is scarce or expensive. Also their teachers, who need to know whether the lesson actually reached home.

## How it works

- **The link is the lesson.** The title, text and questions are packed as compact JSON, compressed with the browser's built-in `deflate-raw` and written in base64url after `#l=` in the link. Everything after `#` stays on the device: browsers never send it to a web server, so no lesson is stored anywhere and no server is needed. The sample Moon lesson (about 970 typed characters) becomes a link of about 740 characters on the live site, which is 5 text messages.
- **Works offline.** On the first visit a small service worker (`public/sw.js`) saves the app on the phone. After that, any Foldnote link opens with no signal, because the lesson travels inside the link.
- **Text-message meter.** As the teacher types, Foldnote counts how many SMS parts the link needs (160/153 GSM-7 characters per part, or 70/67 for other alphabets) and shows the size of the QR code.
- **Paper copy.** "Print a paper copy" prints the lesson, the questions and a QR code for students with no phone at all.
- **Return codes.** For example `VWD-12-BAA-3`: lesson id, register number, answers and a check character that catches most single-letter typos. The student's name is never asked for.
- **Count the replies.** The teacher pastes whole SMS threads. Foldnote finds the codes, rejects typos and codes for other lessons, keeps the latest code per student, and shows the score per student and the number right per question.
- **Private by design.** No accounts, no analytics, no network requests. A Content-Security-Policy stops the page from contacting any other site. Drafts and progress stay in the browser's localStorage.
- **Light.** About 64 KB of gzipped JavaScript and CSS, with system fonts only, so the first visit is cheap on a slow connection.

## How I would tell whether it helps

Pilot it with one class for a month. Compare the share of lessons returned on days a girl is absent, before Foldnote and with it, and the quiz scores of those girls when they come back. The "Count the replies" page already produces both numbers without collecting names.

## Limits (honest)

- A prototype. It has been tested only with made-up lessons and made-up replies, in automated browser runs; it has not been tried with real students or teachers.
- The phone must open Foldnote once while online before links work offline.
- Text only: no pictures or audio, so the link stays small. A long lesson (about 4,000 characters) no longer fits in one QR code.
- The answer key is inside the link, so a determined student could find it. The quiz is for practice and for the teacher's count, not for exams.
- Some messaging apps cut very long links or warn about them. Copying the whole link matters.

## Run it

```
npm install
npm test        # vitest: link encoding, return codes, counting, SMS sizes
npm run build   # static site in dist/
```

`submission/build/shots.mjs` drives the production build in Chrome. It folds a lesson, opens it on a phone-sized screen **with the network off**, answers the quiz, and counts the reply. It also captures the screenshots in `submission/screenshots/`.

## Credits

- [React](https://react.dev) (MIT), [Vite](https://vitejs.dev) (MIT), [Vitest](https://vitest.dev) (MIT), [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) by Kazuhiko Arase (MIT).
- Demo video narration: [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) (Apache-2.0) run locally through kokoro-onnx; assembled with FFmpeg; screen capture with Playwright.
- The two sample lessons were written for this project. All replies, register numbers and phone numbers in the demo are made up.
- Background reading: UNICEF's work on girls' education (https://www.unicef.org/education/girls-education); UNICEF and ITU, *How many children and young people have internet access at home?* (2020), which estimates that two thirds of the world's school-age children have no internet at home; GSMA's *Mobile Gender Gap Report*, which finds that women in low- and middle-income countries are less likely than men to own a smartphone or use mobile internet.
- What was reused: the GitHub Pages workflow, the LICENSE text and the build config pattern come from my earlier project. All app code was written during unihacks (Dec 2026).

## AI statement

This project was made by Aayush Shah with the assistance of Claude Code. Claude was used to propose the idea, write the code and test features, and draft the write-up, slides and demo video. The app itself uses no AI. The video narration is a synthetic voice (Kokoro text-to-speech).

## License

MIT
