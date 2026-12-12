// End-to-end run of the real app (production build) that also captures the screenshots and video frames.
// Checks: a lesson folds into a link, opens with the network OFF, gives a return code, and the counter scores it.
import { chromium } from 'playwright-core';
import { mkdirSync, writeFileSync } from 'node:fs';
const BASE = process.env.BASE ?? 'http://localhost:4237/';
const SHOTS = '../screenshots';
mkdirSync(SHOTS, { recursive: true }); mkdirSync('work/type', { recursive: true }); mkdirSync('work/cards', { recursive: true });
const ok = (c, m) => { if (!c) throw new Error('FAILED: ' + m); console.log('ok -', m); };
const b = await chromium.launch({ channel: 'chrome' });

// Teacher, desktop
const dc = await b.newContext({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1.2 });
const t = await dc.newPage();
t.on('pageerror', (e) => console.log('PAGE ERROR', e.message));
await t.goto(BASE); await t.evaluate(() => localStorage.clear()); await t.reload(); await t.waitForSelector('#linklen');
// Typing footage: a blank page filling up, with the meter counting.
await t.click('text=a blank page'); let f = 0;
const frame = async () => t.screenshot({ path: `work/type/${String(f++).padStart(3, '0')}.png` });
await frame();
for (const ch of 'Why the Moon changes shape') { await t.type('#title', ch); if (/[ e]/.test(ch)) await frame(); }
const { EXAMPLES } = await import('./work/examples.mjs');
const paras = EXAMPLES[0].body.split('\n\n'); let acc = '';
for (const p of paras) { acc += (acc ? '\n\n' : '') + p; await t.fill('#body', acc); await t.waitForTimeout(150); for (let k = 0; k < 6; k++) await frame(); }
await t.click('text=Why the Moon changes shape'); await t.waitForTimeout(300); await t.evaluate(() => { document.activeElement.blur(); document.querySelector('#body').scrollTop = 0; });
await t.screenshot({ path: `${SHOTS}/01-write.png` });
const len = Number((await t.textContent('#linklen')).replace(/,/g, '')); const sms = Number(await t.textContent('#smscount'));
ok(len > 300 && len <= 765 - 23 && sms >= 2, `lesson folds into a ${len}-character link (${sms} texts)`);
await t.locator('.fold-panel').screenshot({ path: 'work/fold.png' });
await t.emulateMedia({ media: 'print' }); await t.screenshot({ path: `${SHOTS}/03-paper-copy.png`, fullPage: true }); await t.emulateMedia({ media: 'screen' });
const href = await t.getAttribute('#open', 'href'); await t.click('#open'); await t.waitForSelector('.read h1');

// Student, phone. First visit online (the app saves itself), then the network goes off.
const mc = await b.newContext({ viewport: { width: 412, height: 860 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const s = await mc.newPage();
s.on('pageerror', (e) => console.log('PAGE ERROR', e.message));
await s.goto(BASE); await s.evaluate(() => navigator.serviceWorker.ready.then(() => true)); await s.waitForTimeout(800);
await mc.setOffline(true); await s.goto('about:blank'); await s.goto(BASE + href);
await s.waitForSelector('.read h1'); await s.waitForTimeout(300);
ok((await s.textContent('.read h1')) === EXAMPLES[0].title, 'lesson opens with the network off');
ok((await s.textContent('.offline')).includes('No internet'), 'app says it is offline');
await s.screenshot({ path: `${SHOTS}/04-offline-phone.png` });
const choices = s.locator('fieldset');
await choices.nth(0).locator('.choice').nth(1).click(); await choices.nth(1).locator('.choice').nth(0).click(); await choices.nth(2).locator('.choice').nth(0).click();
await s.fill('#seat', '12'); await s.evaluate(() => document.querySelector('.quiz').scrollIntoView()); await s.waitForTimeout(200);
await s.screenshot({ path: `${SHOTS}/05-quiz-phone.png` });
await s.click('#done'); await s.evaluate(() => document.querySelector('.return').scrollIntoView({ block: 'end' })); await s.waitForTimeout(200);
const ret = await s.textContent('#retcode');
ok(/^[0-9A-Z]{3}-12-BAA-[0-9A-Z]$/.test(ret), `return code ${ret}`);
await s.screenshot({ path: `${SHOTS}/06-return-code-phone.png` });

// Teacher counts the replies: made-up sample replies plus the code from the phone run above.
await t.goto(BASE + '#/tally'); await t.waitForSelector('#replies');
await t.click('text=Try it with made-up replies');
const sample = await t.inputValue('#replies'); await t.fill('#replies', sample + `\n+00 12: thank you miss ${ret}`);
await t.waitForTimeout(400); const summary = await t.textContent('#summary'); console.log(await t.$$eval('tbody tr', (r) => r.map((x) => x.innerText.replace(/\s+/g, ' '))));
ok(summary.startsWith('9 returned'), `counter: ${summary}`);
ok((await t.locator('tr.typo').count()) === 1, 'mistyped code is flagged');
await t.evaluate(() => scrollTo(0, 0)); await t.screenshot({ path: `${SHOTS}/07-count-replies.png`, fullPage: true }); await t.locator('.results').screenshot({ path: 'work/results.png' });
await t.goto(BASE + '#/'); await t.click('text=Sharing three rotis among four friends'); await t.waitForTimeout(300);
await t.screenshot({ path: `${SHOTS}/02-write-fractions.png` });

// Title cards for the film, in the app's own look.
const cards = JSON.parse((await import('node:fs')).readFileSync('cards.json', 'utf8'));
const cp = await (await b.newContext({ viewport: { width: 1920, height: 1080 } })).newPage();
for (const [name, html] of Object.entries(cards)) {
  await cp.setContent(`<html><body style="margin:0;width:1920px;height:1080px;background:#f3ede1;color:#1d2b4f;display:flex;align-items:center;justify-content:center;font-family:Charter,'Sitka Text',Cambria,Georgia,serif">
  <div style="width:1500px;padding:90px 110px 90px 160px;background:#fffdf7;border:1px solid #d9cfbd;box-shadow:6px 8px 0 rgba(29,43,79,.08);position:relative">
  <div style="position:absolute;left:95px;top:0;bottom:0;border-left:3px solid #b8432f;opacity:.7"></div>${html}</div></body></html>`);
  await cp.screenshot({ path: `work/cards/${name}.png` });
}
writeFileSync('work/run.json', JSON.stringify({ len, sms, ret, summary, typeFrames: f }));
await b.close(); console.log('done');
