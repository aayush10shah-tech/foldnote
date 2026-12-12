import { describe, expect, it } from 'vitest';
import { decodeLesson, encodeLesson, lessonId, linkFor, type Lesson } from '../src/codec';
import { EXAMPLES } from '../src/examples';
import { findReturns, makeReturn, tally } from '../src/returns';
import { smsCount } from '../src/sms';

const moon = EXAMPLES[0];

describe('lesson links', () => {
  it('round-trips a lesson through its link', async () => {
    const code = await encodeLesson(moon);
    expect(code).toMatch(/^1[A-Za-z0-9_-]+$/);
    expect(await decodeLesson(code)).toEqual(moon);
  });

  it('keeps Hindi and Spanish text intact', async () => {
    const l: Lesson = { title: 'चाँद / La luna', body: 'चाँद अपनी रोशनी नहीं बनाता। ¿Por qué cambia la luna?', questions: [] };
    expect(await decodeLesson(await encodeLesson(l))).toEqual(l);
  });

  it('makes a link shorter than the text the teacher typed', async () => {
    const typed = moon.title.length + moon.body.length + moon.questions.reduce((n, q) => n + q.q.length + q.options.join('').length, 0);
    const code = await encodeLesson(moon);
    expect(code.length).toBeLessThan(typed * 0.8);
  });

  it('explains a cut-off link instead of crashing', async () => {
    const code = await encodeLesson(moon);
    await expect(decodeLesson(code.slice(0, code.length / 2))).rejects.toThrow(/incomplete/);
    await expect(decodeLesson('1***')).rejects.toThrow();
    await expect(decodeLesson('9abc')).rejects.toThrow(/version/);
  });

  it('refuses a lesson with no right answer marked', async () => {
    const bad = structuredClone(moon);
    bad.questions[0].answer = 7;
    await expect(encodeLesson(bad)).rejects.toThrow(/right answer for question 1/);
  });

  it('gives each lesson a short stable id', async () => {
    const code = await encodeLesson(moon);
    expect(lessonId(code)).toMatch(/^[0-9A-Z]{3}$/);
    expect(lessonId(code)).toBe(lessonId(code));
    expect(linkFor('https://x.org/f/#old', code)).toBe(`https://x.org/f/#l=${code}`);
  });
});

describe('return codes', () => {
  it('finds codes inside pasted messages and reads them back', () => {
    const c = makeReturn('K7Q', 12, [1, 0, 2]);
    const [r] = findReturns(`From +00: hi miss ${c.toLowerCase()} thanks`);
    expect(r).toMatchObject({ id: 'K7Q', seat: 12, picks: [1, 0, 2], ok: true });
  });

  it('catches a mistyped letter', () => {
    const c = makeReturn('K7Q', 12, [1, 0, 2]);
    const typo = c.replace('-BAC-', '-BAA-');
    expect(findReturns(typo)[0].ok).toBe(false);
  });

  it('scores replies, keeps the latest per student and flags other lessons', () => {
    const id = 'AB1';
    const key = moon.questions.map((q) => q.answer); // [1,0,1]
    const text = [makeReturn(id, 3, [0, 0, 0]), makeReturn(id, 3, key), makeReturn(id, 5, [1, 2, 1]), makeReturn('ZZZ', 6, key)].join('\n');
    const t = tally(moon, id, findReturns(text));
    expect(t.counted).toBe(2);
    expect(t.rows.find((r) => r.seat === 3)?.right).toBe(3);
    expect(t.rows.find((r) => r.seat === 5)?.right).toBe(2);
    expect(t.perQuestion).toEqual([2, 1, 2]);
    expect(t.rows.find((r) => r.seat === 6)?.status).toBe('other-lesson');
  });
});

describe('text message count', () => {
  it('counts plain links in 160 and 153 character parts', () => {
    expect(smsCount('a'.repeat(160)).messages).toBe(1);
    expect(smsCount('a'.repeat(161)).messages).toBe(2);
    expect(smsCount('https://x.org/#l=' + 'A_-'.repeat(100)).unicode).toBe(false);
  });
  it('switches to the smaller unicode size', () => {
    expect(smsCount('चाँद'.repeat(20)).messages).toBe(2);
  });
});
