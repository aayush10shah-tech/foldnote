// Return codes: what a student texts back after the quiz. Lesson id, register number, her picks, one check letter.
// Example: K7Q-12-ACB-T. No name is ever needed.
import { B32, type Lesson } from './codec';

const LETTERS = 'ABCD';

function check(body: string): string {
  let s = 0;
  for (let i = 0; i < body.length; i++) s = (s + body.charCodeAt(i) * (i + 1)) % 32;
  return B32[s];
}

export function makeReturn(id: string, seat: number, picks: number[]): string {
  const body = `${id}-${seat}-${picks.map((p) => LETTERS[p] ?? 'X').join('')}`;
  return `${body}-${check(body)}`;
}

export interface Returned { code: string; id: string; seat: number; picks: number[]; ok: boolean }

const PATTERN = /\b([0-9A-Z]{3})-(\d{1,3})-([A-DX]{1,5})-([0-9A-Z])\b/gi;

/** Finds every return code in pasted text (a whole SMS thread is fine). ok=false means a typo. */
export function findReturns(text: string): Returned[] {
  const out: Returned[] = [];
  for (const m of text.matchAll(PATTERN)) {
    const [id, seat, picks, c] = [m[1].toUpperCase(), m[2], m[3].toUpperCase(), m[4].toUpperCase()];
    const body = `${id}-${Number(seat)}-${picks}`;
    out.push({ code: `${body}-${c}`, id, seat: Number(seat), picks: [...picks].map((p) => LETTERS.indexOf(p)), ok: check(body) === c });
  }
  return out;
}

export interface Row { seat: number; code: string; picks: number[]; right: number; status: 'ok' | 'typo' | 'other-lesson' | 'wrong-length' }
export interface Tally { rows: Row[]; perQuestion: number[]; counted: number }

/** Scores returns for one lesson. A later code from the same seat replaces an earlier one. */
export function tally(lesson: Lesson, id: string, returns: Returned[]): Tally {
  const bySeat = new Map<number, Row>();
  const extra: Row[] = [];
  for (const r of returns) {
    const right = r.picks.filter((p, i) => lesson.questions[i]?.answer === p).length;
    const status: Row['status'] = !r.ok ? 'typo' : r.id !== id ? 'other-lesson' : r.picks.length !== lesson.questions.length ? 'wrong-length' : 'ok';
    const row: Row = { seat: r.seat, code: r.code, picks: r.picks, right, status };
    if (status === 'ok') bySeat.set(r.seat, row);
    else extra.push(row);
  }
  const good = [...bySeat.values()].sort((a, b) => a.seat - b.seat);
  const perQuestion = lesson.questions.map((q, i) => good.filter((r) => r.picks[i] === q.answer).length);
  return { rows: [...good, ...extra], perQuestion, counted: good.length };
}
