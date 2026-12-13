Title: Foldnote
Tagline: A teacher's lesson and quiz folded into one link that travels by text, WhatsApp or printed QR, opens offline on a shared phone, and returns a short no-name code the teacher can count.
Built with: react, typescript, vite, vitest, service-worker, github-pages
Links: https://aayush10shah-tech.github.io/foldnote/ , https://github.com/aayush10shah-tech/foldnote
Video: https://youtu.be/lW9qZZyIDb4
---
**Suggested tracks:** App/Software Development · Support and Empower (also Understand and Diagnose)

## The educational problem

When a student misses a school day, the lesson usually stays at school. That gap is widest in low-connectivity homes, where one phone is shared by the whole family and mobile data is scarce or costs money. UNICEF and ITU (2020) estimate that two thirds of the world's school-age children have no internet connection at home. Girls are hit hardest. They are more often kept home to look after siblings, and the GSMA *Mobile Gender Gap Report* finds that women in low- and middle-income countries are less likely than men to own a smartphone or use mobile internet.

There are two problems here. The student cannot keep up with what she missed. And her teacher has no easy way to know whether she did. Most e-learning tools assume a personal device, an account and a steady connection, which is exactly what these students lack.

## Inspiration

A text message needs no data plan, and almost every family phone can receive one. I wanted to know how much of a lesson could fit inside a link small enough to text.

## The solution

Foldnote folds a whole lesson and a short quiz into **one link**:

1. **Write.** The teacher writes the lesson in plain words and adds up to 5 multiple-choice questions. A live meter shows how long the link is, how many text messages it takes and how big the QR code is.
2. **Send.** Copy the link into a text message or WhatsApp, or print a paper copy that has the full lesson, the questions and a QR code.
3. **Read offline.** On the student's phone the link opens **with no internet**. The lesson lives inside the link, and Foldnote saved itself on the phone on its first visit.
4. **Check yourself.** The student answers on big tap targets made for a small shared screen and sees which answers were right.
5. **Send a return code.** She gets a short code such as `VWD-12-BAA-3`, which holds the lesson, her register number, her answers and a check character. **No name is asked for.** She texts it back. A "next person on this phone" button lets siblings share one phone.
6. **Count the replies.** The teacher pastes the whole SMS thread. Foldnote finds every code, flags typos and codes for other lessons, scores each student, and shows which question the class found hardest. That last view tells the teacher what to reteach.

## How I made it

- The lesson is packed as compact JSON, compressed with the browser's built-in `deflate-raw`, and written in base64url after `#` in the link. Browsers never send the part after `#` to a server, so there is no server, database or account.
- A small service worker caches the app, so any lesson link opens offline afterwards.
- The SMS meter follows the GSM-7 rules (160 characters in one message, 153 per part when split, 70/67 for other alphabets).
- Return codes carry a weighted check character that catches most single-letter copying mistakes.
- React, TypeScript and Vite, hosted on GitHub Pages, with a Content-Security-Policy that blocks requests to other sites.

## Evaluation

What I have measured:

- **11 automated tests pass.** They cover link encoding, return codes, reply counting and SMS sizes.
- **Size.** The sample science lesson (about 970 typed characters, with a quiz) becomes a 737-character link, which is **5 text messages**. The whole app is about 64 KB gzipped, using system fonts only.
- **Offline, end to end.** An automated Chrome run against the live site folds a lesson, opens it on a phone-sized screen **with the network switched off**, answers the quiz and counts the reply. It passed.

What I have **not** measured: real use. Foldnote has been tested only with made-up lessons and made-up replies. It has not been tried with real students or teachers.

**Planned learning evaluation.** Pilot it with one class for a month. Compare the share of missed lessons that come back as return codes, before Foldnote and with it, and students' quiz scores when they return to school. The "Count the replies" page already produces both numbers without collecting a single name. I would also ask the teacher how long counting replies takes compared with marking paper.

## Challenges

- **Fitting a lesson in a text message.** It took compression plus a live size meter, so the teacher sees the cost of every sentence as they write.
- **Privacy on a shared phone.** Return codes use register numbers, not names, and a "next person on this phone" button lets siblings take turns.

## Limits

- A phone must open Foldnote once while online before links work offline.
- It is text only, to keep links small. Very long lessons no longer fit in one QR code.
- The answer key travels in the link, so the quiz is for practice and the teacher's count, not for exams.

## Future plans

- Pictures stored as tiny line drawings, and audio for students who cannot yet read well.
- More languages and alphabets (the SMS meter already handles non-Latin text).
- The one-month pilot above, with a partner school.

## Links

- Live: https://aayush10shah-tech.github.io/foldnote/
- Code: https://github.com/aayush10shah-tech/foldnote
- Video: https://youtu.be/lW9qZZyIDb4

**Also entered in unihacks (Girls' Education track, Devpost, December 2026).** ConstructEd welcomes projects made before the submission period. Foldnote was built in December 2026.

## Sources

- UNICEF, Girls' education: https://www.unicef.org/education/girls-education
- UNICEF and ITU (2020), *How many children and young people have internet access at home?*
- GSMA, *The Mobile Gender Gap Report*.

## AI statement

This project was made by Aayush Shah with the assistance of Claude Code. Claude was used to propose the idea, write the code and test features, and draft the write-up, slides and demo video. The app itself uses no AI. The video narration is a synthetic voice (Kokoro text-to-speech).
