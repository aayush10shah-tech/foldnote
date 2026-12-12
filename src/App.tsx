import { useEffect, useMemo, useState } from 'react';
import { checkLesson, decodeLesson, lessonId, linkFor, LIMITS, packLesson, type Lesson } from './codec';
import { EXAMPLES } from './examples';
import { Qr, qrInfo } from './Qr';
import { findReturns, makeReturn, tally } from './returns';
import { smsCount } from './sms';
import { loadProgress, myLessons, saveLesson, saveProgress, type Progress } from './store';

type Route = { view: 'write' } | { view: 'tally' } | { view: 'read'; code: string };
const parse = (): Route => {
  const h = location.hash;
  if (h.startsWith('#l=')) return { view: 'read', code: h.slice(3) };
  if (h.startsWith('#/tally')) return { view: 'tally' };
  return { view: 'write' };
};
const base = () => location.origin + location.pathname;

function useOffline(): string {
  const sw = import.meta.env.PROD && 'serviceWorker' in navigator;
  const [saved, setSaved] = useState(false);
  const [online, setOnline] = useState(navigator.onLine);
  useEffect(() => {
    if (sw) navigator.serviceWorker.ready.then(() => setSaved(true));
    const on = () => setOnline(navigator.onLine);
    addEventListener('online', on);
    addEventListener('offline', on);
    return () => (removeEventListener('online', on), removeEventListener('offline', on));
  }, [sw]);
  if (!online) return 'No internet: using the copy saved on this phone';
  return sw ? (saved ? 'Works offline on this device' : 'Saving for offline use…') : '';
}

async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

export function App() {
  const [route, setRoute] = useState(parse);
  const offline = useOffline();
  useEffect(() => {
    const on = () => {
      setRoute(parse());
      scrollTo(0, 0);
    };
    addEventListener('hashchange', on);
    return () => removeEventListener('hashchange', on);
  }, []);
  return (
    <>
      <header className="top">
        <a className="mark" href="#/">
          <span className="fold" aria-hidden="true" />
          Foldnote
        </a>
        {route.view !== 'read' && (
          <nav>
            <a href="#/" aria-current={route.view === 'write' ? 'page' : undefined}>Write a lesson</a>
            <a href="#/tally" aria-current={route.view === 'tally' ? 'page' : undefined}>Count the replies</a>
          </nav>
        )}
        {offline && <span className="offline">{offline}</span>}
      </header>
      {route.view === 'write' && <Write />}
      {route.view === 'tally' && <TallyView />}
      {route.view === 'read' && <Read code={route.code} />}
    </>
  );
}

/* ---------- Teacher: write and fold ---------- */

const blank = (): Lesson => ({ title: '', body: '', questions: [{ q: '', options: ['', '', ''], answer: 0 }] });
const draftKey = 'foldnote:draft';

function Write() {
  const [lesson, setLesson] = useState<Lesson>(() => {
    try {
      return JSON.parse(localStorage.getItem(draftKey) ?? '') as Lesson;
    } catch {
      return structuredClone(EXAMPLES[0]);
    }
  });
  const [code, setCode] = useState('');
  const [err, setErr] = useState('');
  const [note, setNote] = useState('');
  useEffect(() => {
    localStorage.setItem(draftKey, JSON.stringify(lesson));
    let live = true;
    try {
      checkLesson(lesson);
      setErr('');
    } catch (e) {
      setErr((e as Error).message);
    }
    packLesson(lesson).then((c) => live && setCode(c));
    return () => {
      live = false;
    };
  }, [lesson]);

  const link = code ? linkFor(base(), code) : '';
  const sms = useMemo(() => smsCount(link), [link]);
  const qr = useMemo(() => (link ? qrInfo(link) : null), [link]);
  const raw = lesson.title.length + lesson.body.length + lesson.questions.reduce((n, q) => n + q.q.length + q.options.join('').length, 0);
  const keep = () => code && !err && saveLesson({ code, id: lessonId(code), title: lesson.title.trim(), at: Date.now() });
  const flash = (t: string) => (setNote(t), setTimeout(() => setNote(''), 2500));
  const up = (f: (l: Lesson) => void) => setLesson((l) => {
    const n = structuredClone(l);
    f(n);
    return n;
  });
  const slips = useMemo(() => {
    const out: string[] = [];
    for (let i = 0; i < link.length; i += 153) out.push(link.slice(i, i + 153));
    return out;
  }, [link]);

  return (
    <main className="write">
      <section className="sheet-edit" aria-label="Lesson">
        <div className="starter">
          Start from
          {EXAMPLES.map((e, i) => (
            <button key={i} className="link" onClick={() => setLesson(structuredClone(e))}>{e.title}</button>
          ))}
          <button className="link" onClick={() => setLesson(blank())}>a blank page</button>
        </div>
        <label className="field">
          <span>Title</span>
          <input id="title" value={lesson.title} maxLength={LIMITS.title} onChange={(e) => up((l) => void (l.title = e.target.value))} />
        </label>
        <label className="field">
          <span>Lesson</span>
          <textarea id="body" rows={12} value={lesson.body} maxLength={LIMITS.body} onChange={(e) => up((l) => void (l.body = e.target.value))} />
          <small>Plain text. Leave an empty line between paragraphs.</small>
        </label>
        <h2>Check yourself</h2>
        {lesson.questions.map((q, i) => (
          <fieldset key={i} className="q-edit">
            <legend>Question {i + 1}</legend>
            <input aria-label={`Question ${i + 1}`} value={q.q} maxLength={LIMITS.q} onChange={(e) => up((l) => void (l.questions[i].q = e.target.value))} />
            {q.options.map((o, j) => (
              <div className="opt-edit" key={j}>
                <input type="radio" name={`ans${i}`} checked={q.answer === j} onChange={() => up((l) => void (l.questions[i].answer = j))} aria-label={`Choice ${'ABCD'[j]} is right`} />
                <b>{'ABCD'[j]}</b>
                <input aria-label={`Question ${i + 1} choice ${'ABCD'[j]}`} value={o} maxLength={LIMITS.option} onChange={(e) => up((l) => void (l.questions[i].options[j] = e.target.value))} />
                {q.options.length > 2 && (
                  <button className="x" aria-label="Remove this choice" onClick={() => up((l) => {
                    const qq = l.questions[i];
                    qq.options.splice(j, 1);
                    if (qq.answer >= qq.options.length) qq.answer = 0;
                  })}>×</button>
                )}
              </div>
            ))}
            <div className="row">
              {q.options.length < LIMITS.options && <button className="link" onClick={() => up((l) => void l.questions[i].options.push(''))}>Add a choice</button>}
              <button className="link" onClick={() => up((l) => void l.questions.splice(i, 1))}>Remove question</button>
            </div>
            <small>The dot marks the right answer.</small>
          </fieldset>
        ))}
        {lesson.questions.length < LIMITS.questions && (
          <button className="link add" onClick={() => up((l) => void l.questions.push({ q: '', options: ['', '', ''], answer: 0 }))}>Add a question</button>
        )}
      </section>

      <aside className="fold-panel" aria-label="Send it">
        <h2>Folded into one link</h2>
        {code && (
          <>
            <dl className="meter">
              <div><dt>Characters typed</dt><dd>{raw.toLocaleString()}</dd></div>
              <div><dt>Link length</dt><dd id="linklen">{link.length.toLocaleString()}</dd></div>
              <div><dt>Text messages</dt><dd id="smscount">{sms.messages}</dd></div>
              <div><dt>QR size</dt><dd>{qr ? `${qr.size}×${qr.size}` : 'too long'}</dd></div>
            </dl>
            <ol className="slips" aria-label="The link, split the way a phone would send it">
              {slips.map((s, i) => (
                <li key={i}><span>{i + 1}/{slips.length}</span><code>{s}</code></li>
              ))}
            </ol>
            {err && <p className="warn">Before you send it: {err}</p>}
            <div className={'actions' + (err ? ' off' : '')} aria-disabled={err ? true : undefined}>
              <button className="primary" id="copy" onClick={async () => (keep(), flash((await copy(link)) ? 'Link copied. Paste it into a text or WhatsApp message.' : 'Copy failed. Select the link and copy it by hand.'))}>Copy link</button>
              <a className="button" href={`sms:?&body=${encodeURIComponent(link)}`} onClick={keep}>Send as a text</a>
              <button onClick={() => (keep(), print())}>Print a paper copy</button>
              <a className="button" id="open" href={`#l=${code}`} onClick={keep}>Open as a student</a>
            </div>
            <p className="note" role="status">{note}</p>
            <div className="qr-wrap">
              <Qr text={link} label="QR code for this lesson" />
              <p>The QR code prints on the paper copy. A phone camera opens the lesson from it, even with no signal, once Foldnote has been opened on that phone before.</p>
            </div>
          </>
        )}
      </aside>

      {code && !err && <PrintSheet lesson={lesson} link={link} />}
    </main>
  );
}

function PrintSheet({ lesson, link }: { lesson: Lesson; link: string }) {
  return (
    <section className="print-only" aria-hidden="true">
      <h1>{lesson.title}</h1>
      {lesson.body.split(/\n\s*\n/).map((p, i) => <p key={i}>{p}</p>)}
      <h2>Check yourself</h2>
      <ol>
        {lesson.questions.map((q, i) => (
          <li key={i}>
            {q.q}
            <div>{q.options.map((o, j) => <span key={j} className="circle-opt">○ {'ABCD'[j]}. {o}</span>)}</div>
          </li>
        ))}
      </ol>
      <div className="print-foot">
        <Qr text={link} label="" />
        <p>Scan to open this lesson on a phone and send your answers as a short code.<br />My register number: ________</p>
      </div>
    </section>
  );
}

/* ---------- Student: read offline, answer, get a return code ---------- */

function Read({ code }: { code: string }) {
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [err, setErr] = useState('');
  const id = lessonId(code);
  const [p, setP] = useState<Progress | null>(null);
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    decodeLesson(code).then(
      (l) => {
        setLesson(l);
        setP(loadProgress(id) ?? { picks: l.questions.map(() => null), seat: '', done: false });
      },
      (e: Error) => setErr(e.message),
    );
  }, [code, id]);
  const put = (n: Progress) => (setP(n), saveProgress(id, n));

  if (err) return <main className="read"><article className="paper"><h1>This lesson did not open</h1><p>{err}</p></article></main>;
  if (!lesson || !p) return <main className="read"><article className="paper"><p>Unfolding the lesson…</p></article></main>;
  const seat = Number(p.seat);
  const ready = p.picks.every((x) => x !== null) && Number.isInteger(seat) && seat >= 1 && seat <= 999;
  const ret = ready ? makeReturn(id, seat, p.picks as number[]) : '';
  const right = lesson.questions.filter((q, i) => p.picks[i] === q.answer).length;

  return (
    <main className="read">
      <article className="paper">
        <h1>{lesson.title}</h1>
        {lesson.body.split(/\n\s*\n/).map((t, i) => <p key={i}>{t}</p>)}
      </article>
      {lesson.questions.length > 0 && (
        <section className="paper quiz" aria-label="Check yourself">
          <h2>Check yourself</h2>
          {lesson.questions.map((q, i) => (
            <fieldset key={i} disabled={p.done} className={p.done ? (p.picks[i] === q.answer ? 'right' : 'wrong') : ''}>
              <legend>{i + 1}. {q.q}</legend>
              {q.options.map((o, j) => (
                <label key={j} className="choice">
                  <input type="radio" name={`q${i}`} checked={p.picks[i] === j} onChange={() => put({ ...p, picks: p.picks.map((x, k) => (k === i ? j : x)) })} />
                  <span>{o}</span>
                </label>
              ))}
              {p.done && <p className="mark-line">{p.picks[i] === q.answer ? 'Right.' : `The answer is: ${q.options[q.answer]}`}</p>}
            </fieldset>
          ))}
          {!p.done ? (
            <>
              <label className="field seat">
                <span>Your number in the class register</span>
                <input id="seat" inputMode="numeric" maxLength={3} value={p.seat} onChange={(e) => put({ ...p, seat: e.target.value.replace(/\D/g, '') })} />
                <small>Only the number. Your name is not needed.</small>
              </label>
              <button className="primary big" id="done" disabled={!ready} onClick={() => put({ ...p, done: true })}>I am done</button>
            </>
          ) : (
            <div className="return">
              <p>You got {right} of {lesson.questions.length}. Send this code to your teacher so they know you did the lesson:</p>
              <output id="retcode">{ret}</output>
              <div className="actions">
                <a className="button primary" href={`sms:?&body=${encodeURIComponent(ret)}`}>Text it to my teacher</a>
                <button onClick={async () => setCopied(await copy(ret))}>{copied ? 'Copied' : 'Copy code'}</button>
                <button className="link" onClick={() => put({ picks: lesson.questions.map(() => null), seat: '', done: false })}>Next person on this phone</button>
              </div>
            </div>
          )}
        </section>
      )}
      <p className="foot">This lesson is stored inside its link. Your answers stay on this phone.</p>
    </main>
  );
}

/* ---------- Teacher: count the replies ---------- */

function sampleReplies(id: string, l: Lesson): string {
  // Made-up replies for trying the counter. Seat numbers and picks are invented.
  const seats = [3, 5, 8, 11, 14, 17, 21, 24];
  const lines = seats.map((s, k) => {
    const picks = l.questions.map((q, i) => ((k + i) % 4 === 3 ? (q.answer + 1) % q.options.length : q.answer));
    return `+00 ${s}: ${makeReturn(id, s, picks)}`;
  });
  const t = makeReturn(id, 9, l.questions.map((q) => q.answer));
  lines.push(`+00 9: ${t.slice(0, -1)}${t.endsWith('Z') ? 'Y' : 'Z'}  (one letter mistyped)`);
  return lines.join('\n');
}

function TallyView() {
  const saved = useMemo(myLessons, []);
  const [code, setCode] = useState(saved[0]?.code ?? '');
  const [pasted, setPasted] = useState('');
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [text, setText] = useState('');
  useEffect(() => {
    setLesson(null);
    if (code) decodeLesson(code).then(setLesson, () => setLesson(null));
  }, [code]);
  const id = code ? lessonId(code) : '';
  const t = useMemo(() => (lesson ? tally(lesson, id, findReturns(text)) : null), [lesson, id, text]);
  const avg = t && t.counted ? (t.rows.filter((r) => r.status === 'ok').reduce((n, r) => n + r.right, 0) / t.counted).toFixed(1) : '';
  const hardest = t && t.counted && lesson ? t.perQuestion.indexOf(Math.min(...t.perQuestion)) : -1;
  const why = { ok: '', typo: 'Typo in the code. Ask again.', 'other-lesson': 'This code is for a different lesson.', 'wrong-length': 'Wrong number of answers.' };

  return (
    <main className="tally">
      <section className="paper">
        <h1>Count the replies</h1>
        <p>Paste the text messages you got back. Foldnote finds the codes, checks them for typos and marks them.</p>
        {saved.length > 0 ? (
          <label className="field">
            <span>Lesson</span>
            <select id="lesson" value={code} onChange={(e) => setCode(e.target.value)}>
              {saved.map((s) => <option key={s.code} value={s.code}>{s.title} ({s.id})</option>)}
            </select>
          </label>
        ) : (
          <label className="field">
            <span>Lesson link</span>
            <input value={pasted} placeholder="Paste the lesson link you sent" onChange={(e) => {
              setPasted(e.target.value);
              const m = e.target.value.match(/#l=([A-Za-z0-9_-]+)/);
              setCode(m ? m[1] : '');
            }} />
          </label>
        )}
        {lesson && (
          <label className="field">
            <span>Replies</span>
            <textarea id="replies" rows={8} value={text} onChange={(e) => setText(e.target.value)} placeholder={'Paste whole messages, for example:\n' + makeReturn(id, 12, lesson.questions.map((q) => q.answer))} />
            <button className="link" onClick={() => setText(sampleReplies(id, lesson))}>Try it with made-up replies</button>
          </label>
        )}
      </section>
      {lesson && t && t.rows.length > 0 && (
        <section className="paper results" aria-label="Results">
          <p className="summary" id="summary">
            <b>{t.counted}</b> returned · average <b>{avg}</b> of {lesson.questions.length}
            {hardest >= 0 && <> · question {hardest + 1} was missed most</>}
          </p>
          <div className="bars">
            {lesson.questions.map((q, i) => (
              <div key={i} className="bar">
                <span className="bar-label">Q{i + 1} {q.q}</span>
                <span className="bar-track"><span className="bar-fill" style={{ width: `${t.counted ? (100 * t.perQuestion[i]) / t.counted : 0}%` }} /></span>
                <span className="bar-n">{t.perQuestion[i]}/{t.counted}</span>
              </div>
            ))}
          </div>
          <table>
            <thead><tr><th>Register no.</th><th>Answers</th><th>Right</th><th></th></tr></thead>
            <tbody>
              {t.rows.map((r, i) => (
                <tr key={i} className={r.status}>
                  <td>{r.seat}</td>
                  <td className="mono">{r.picks.map((x, k) => <span key={k} className={lesson.questions[k]?.answer === x ? 'ok' : 'no'}>{'ABCD'[x] ?? '?'}</span>)}</td>
                  <td>{r.status === 'ok' ? `${r.right}/${lesson.questions.length}` : '–'}</td>
                  <td className="why">{why[r.status]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
    </main>
  );
}
