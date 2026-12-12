// A lesson lives entirely inside its link: compact JSON, deflated, then base64url.
// Nothing is stored on a server, so the link IS the lesson.

export interface Question {
  q: string;
  options: string[];
  answer: number; // index into options
}

export interface Lesson {
  title: string;
  body: string;
  questions: Question[];
}

const VERSION = '1';
export const LIMITS = { title: 80, body: 4000, questions: 5, options: 4, q: 200, option: 80 };

const enc = new TextEncoder();
const dec = new TextDecoder('utf-8', { fatal: true });

async function pipe(bytes: Uint8Array, stream: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  const out = new Blob([bytes]).stream().pipeThrough(stream);
  return new Uint8Array(await new Response(out).arrayBuffer());
}

export function toBase64Url(bytes: Uint8Array): string {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function fromBase64Url(text: string): Uint8Array {
  if (!/^[A-Za-z0-9_-]*$/.test(text)) throw new Error('This link has characters that do not belong in a lesson code.');
  const b = atob(text.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((text.length + 3) % 4));
  return Uint8Array.from(b, (c) => c.charCodeAt(0));
}

/** Throws a plain-language message if the lesson cannot be sent. */
export function checkLesson(l: Lesson): void {
  if (!l.title.trim()) throw new Error('Give the lesson a title.');
  if (!l.body.trim()) throw new Error('Write the lesson text.');
  if (l.title.length > LIMITS.title) throw new Error(`Keep the title under ${LIMITS.title} characters.`);
  if (l.body.length > LIMITS.body) throw new Error(`Keep the lesson under ${LIMITS.body} characters so it still fits in a link.`);
  if (l.questions.length > LIMITS.questions) throw new Error(`Use at most ${LIMITS.questions} questions.`);
  l.questions.forEach((q, i) => {
    const n = i + 1;
    if (!q.q.trim()) throw new Error(`Question ${n} is empty.`);
    if (q.options.length < 2 || q.options.length > LIMITS.options) throw new Error(`Question ${n} needs 2 to ${LIMITS.options} choices.`);
    if (q.options.some((o) => !o.trim())) throw new Error(`Question ${n} has an empty choice.`);
    if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer >= q.options.length) throw new Error(`Mark the right answer for question ${n}.`);
  });
}

export async function encodeLesson(l: Lesson): Promise<string> {
  checkLesson(l);
  return packLesson(l);
}

/** Packs without checking, so the size meter can update while the teacher is still typing. */
export async function packLesson(l: Lesson): Promise<string> {
  const packed = JSON.stringify([l.title.trim(), l.body.trim(), l.questions.map((q) => [q.q.trim(), q.options.map((o) => o.trim()), q.answer])]);
  return VERSION + toBase64Url(await pipe(enc.encode(packed), new CompressionStream('deflate-raw')));
}

export async function decodeLesson(code: string): Promise<Lesson> {
  if (!code.startsWith(VERSION)) throw new Error('This lesson link was made by a newer or different version of Foldnote.');
  let raw: unknown;
  try {
    raw = JSON.parse(dec.decode(await pipe(fromBase64Url(code.slice(1)), new DecompressionStream('deflate-raw'))));
  } catch {
    throw new Error('This lesson link is incomplete. If it came in several text messages, make sure every part was copied.');
  }
  const bad = () => new Error('This lesson link is damaged.');
  if (!Array.isArray(raw) || raw.length !== 3) throw bad();
  const [title, body, qs] = raw as [unknown, unknown, unknown];
  if (typeof title !== 'string' || typeof body !== 'string' || !Array.isArray(qs)) throw bad();
  const questions = qs.map((x): Question => {
    if (!Array.isArray(x) || typeof x[0] !== 'string' || !Array.isArray(x[1]) || typeof x[2] !== 'number') throw bad();
    return { q: x[0], options: x[1].map(String), answer: x[2] };
  });
  const lesson = { title, body, questions };
  checkLesson(lesson);
  return lesson;
}

/** Short id for a lesson, so return codes can say which lesson they answer. 3 Crockford base32 chars. */
export const B32 = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
export function lessonId(code: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < code.length; i++) h = Math.imul(h ^ code.charCodeAt(i), 0x01000193) >>> 0;
  return B32[h & 31] + B32[(h >>> 5) & 31] + B32[(h >>> 10) & 31];
}

export const linkFor = (base: string, code: string) => `${base.split('#')[0]}#l=${code}`;
