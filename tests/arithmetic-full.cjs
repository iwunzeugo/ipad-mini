/* Full Arithmetic Practice checks in an approximation of iOS 12 Safari.
   Browser features newer than iOS 12 are removed and flexbox gap is stripped from the CSS.
   This is still a modern engine, so passing here is not verification on the iPad.
   All names and records are synthetic. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const PORTRAIT = { width: 768, height: 954 }, LANDSCAPE = { width: 1024, height: 698 };
const KEY = 'ipad-mini:v2:arithmetic:';

function removeNewerFeatures() {
  const drop = (owner, names) => names.forEach(name => { if (owner) { try { delete owner[name]; } catch (e) { /* not removable */ } } });
  drop(window, ['PointerEvent', 'ResizeObserver', 'structuredClone', 'reportError', 'WeakRef', 'FinalizationRegistry']);
  for (const owner of [window, Element.prototype, HTMLElement.prototype, Document.prototype])
    drop(owner, Object.getOwnPropertyNames(owner).filter(name => /^onpointer|^ongotpointer|^onlostpointer/.test(name)));
  drop(Array.prototype, ['at', 'findLast', 'findLastIndex', 'toSorted', 'toReversed', 'toSpliced', 'with']);
  drop(String.prototype, ['at', 'replaceAll', 'matchAll', 'isWellFormed']);
  drop(Object, ['hasOwn', 'groupBy']);
  drop(Promise, ['allSettled', 'any', 'withResolvers']);
  drop(Element.prototype, ['replaceChildren', 'checkVisibility']);
  drop(Document.prototype, ['replaceChildren', 'startViewTransition']);
  drop(Navigator.prototype, ['clipboard', 'share', 'canShare']);
  if (window.Crypto) drop(Crypto.prototype, ['randomUUID']);
  // iOS 12 ignores the options object: any object means "align to the top".
  const original = Element.prototype.scrollIntoView;
  Element.prototype.scrollIntoView = function (value) { return original.call(this, value !== false); };
}
/* grid-gap works in iOS 12 grids only; modern engines also apply it to flexbox. */
const oldCss = css => css.replace(/\{([^{}]*)\}/g, (all, body) => /display:(inline-)?flex/.test(body) ? '{' + body.replace(/(^|;)grid-gap:[^;]*/g, '$1') + '}' : all)
  .replace(/#card\.count\{grid-gap:[^}]*\}/, '');

module.exports = async function full(browser, base, C, capture, only) {
  const errors = [];
  // In iOS 12 Safari, functions declared in a bare top-level block cannot see the block's own variables, and the
  // game stops before it draws the learner buttons. Newer engines run such code, so check the source itself.
  for (const file of ['apps/arithmetic/arithmetic.js', 'apps/diagnostics/diagnostics.js', 'shared/js/platform.js', 'shared/js/storage.js'])
    assert(!/^\{/m.test(fs.readFileSync(path.join(__dirname, '..', file), 'utf8')), file + ' has a bare top-level block');
  // The version in the iPad list must be the one the person will see in Settings.
  assert(fs.readFileSync(path.join(__dirname, 'device-test-checklist.md'), 'utf8').includes('game version at the top is ' + C.GAME_VERSION + '.'), 'the iPad list names the current game version');
  async function open(options) {
    const context = await browser.newContext({ viewport: PORTRAIT, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
    await context.addInitScript(removeNewerFeatures);
    if (options && options.init) await context.addInitScript(options.init);
    await context.route(/arithmetic\.css/, async route => { const response = await route.fetch(); await route.fulfill({ response, body: oldCss(await response.text()) }); });
    const page = await context.newPage();
    page.setDefaultTimeout(15000);
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(base + 'apps/arithmetic/');
    await page.locator('#who button').first().waitFor();
    const loc = s => page.locator(s);
    const h = {
      page, loc, close: () => context.close(),
      tap: (act, v) => loc('[data-act="' + act + '"]' + (v ? '[data-v="' + v + '"]' : '') + ':visible').first().tap(),
      stored: name => page.evaluate(k => JSON.parse(localStorage.getItem(k)), KEY + name),
      saved: async () => (await h.stored('sessions')) || [],
      question: async () => { const d = await h.stored('draft'); return d.questions[d.questions.length - 1]; },
      enabled: () => loc('#ans button:enabled').first().waitFor(),
      parent: async tab => { if (await loc('#toparent').isVisible()) await loc('#toparent').tap(); if (tab) await h.tap('tab', tab); },
      play: async learner => { await h.tap('player', learner); await loc('#go').tap(); await h.enabled(); },
      answer: async right => { const q = await h.question(); const i = q.choices.findIndex(x => (x === q.correct_answer) === right); await loc('#ans button').nth(i).tap(); await loc(right ? '#card.good' : '#card.bad').waitFor(); return q; },
      next: async () => { await page.waitForFunction(() => !document.querySelector('#card').matches('.good,.bad') || !document.querySelector('#done').hidden); if (await loc('#play').isVisible()) await h.enabled(); },
      finish: async () => { await loc('#stop').tap(); await loc('#stop.armed').waitFor(); await loc('#stop').tap(); await loc('#done').waitFor(); }
    };
    return h;
  }
  // Simulated sessions, relabelled as ordinary records so that storage and import accept them.
  const sample = learner => C.demoSessions({ levels: {} }, learner).map(r => Object.assign(JSON.parse(JSON.stringify(r)), { record_type: 'arithmetic_session' }));
  const seed = (h, name, value) => h.page.evaluate(([k, v]) => localStorage.setItem(k, JSON.stringify(v)), [KEY + name, value]);
  const boxes = (h, selector) => h.loc(selector).evaluateAll(els => els.filter(el => el.getClientRects().length).map(el => { const r = el.getBoundingClientRect(); return { x: r.left, y: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height, name: (el.id || el.className || el.tagName) + ':' + (el.textContent || el.type || '').slice(0, 24) }; }));

  async function playArea(h, size, label) {
    const inside = b => b.x >= -1 && b.y >= -1 && b.r <= size.width + 1 && b.b <= size.height + 1;
    const answers = await boxes(h, '#ans button'), eq = (await boxes(h, '#eq'))[0], bits = await boxes(h, '#eq > *'), card = (await boxes(h, '#card'))[0];
    assert.equal(answers.length, 3, label + ' three answers');
    answers.forEach(b => assert(inside(b) && b.w >= 44 && b.h >= 44, label + ' answer in view ' + JSON.stringify(b)));
    for (let i = 1; i < 3; i++) assert(answers[i].y >= answers[i - 1].b + 4, label + ' answers are separated');
    bits.forEach(b => assert(inside(b) && b.x >= card.x - 1 && b.r <= answers[0].x + 1, label + ' question clear of answers ' + JSON.stringify([b, answers[0]])));
    assert(eq.r <= answers[0].x + 1, label + ' equation overlaps answers');
    return JSON.stringify(answers.map(b => [b.x, b.y, b.w, b.h].map(Math.round)));
  }

  /* Every level, both orientations, one wrong answer and several right ones each. */
  async function levels(ids) {
    for (const id of ids) {
      const h = await open();
      const counting = C.level(id).counting;
      await h.parent('practice');
      await h.loc('input[data-ch=level][value="' + id + '"]').check();
      await h.tap('child');
      await h.loc('#go').tap();
      await h.enabled();
      for (const [size, name] of [[PORTRAIT, 'portrait'], [LANDSCAPE, 'landscape']]) {
        await h.page.setViewportSize(size);
        await h.page.waitForTimeout(60);
        const label = id + ' ' + name, places = new Set();
        for (let n = 0; n < 4; n++) {
          const kind = (await h.question()).expression_type;
          places.add((counting ? kind : '') + (await playArea(h, size, label)));
          if (n === 0) {
            await capture(h.page, 'full-' + id + '-' + name);
            const before = await h.answer(false);
            await h.enabled();
            assert.equal((await h.question()).sequence, before.sequence, label + ' wrong answer keeps the question');
            assert(places.has((counting ? kind : '') + (await playArea(h, size, label + ' retry'))), label + ' answers moved on retry');
          }
          await h.answer(true);
          await h.next();
        }
        assert(places.size <= (counting ? 2 : 1), label + ' answers moved between questions');
      }
      await h.finish();
      const [r] = await h.saved();
      assert.equal(C.validate(r).length, 0, id + ' record: ' + C.validate(r).join(' '));
      assert.equal(r.questions_completed, 8, id + ' completed questions');
      assert.equal(C.summarise(r.questions).correct, 6, id + ' first-try score');
      assert.equal(await h.stored('draft'), null, id + ' draft cleared');
      await h.close();
    }
  }

  /* Touching objects, retry, rotation and rapid taps. */
  async function countingByTouch() {
    const h = await open();
    await h.play('learner2');
    let q = await h.question();
    for (let i = 0; i < q.quantity; i++) await h.loc('#eq .ob').nth(i).locator('.hit').tap();
    assert.equal(await h.loc('#eq .ob.lit').count(), q.quantity, 'each touched object lights up');
    assert.deepEqual((await h.question()).touches.map(t => t.object), Array.from({ length: q.quantity }, (_, i) => i), 'touches recorded once, in order');
    await h.page.setViewportSize(LANDSCAPE);
    assert.equal(await h.loc('#eq .ob.lit').count(), q.quantity, 'rotation keeps the lit objects');
    assert.equal((await h.question()).sequence, q.sequence, 'rotation keeps the question');
    await h.answer(false);
    await h.enabled();
    assert.equal(await h.loc('#eq .ob.lit').count(), 0, 'a retry starts unlit');
    await h.loc('#eq .hit').first().tap();
    assert.equal((await h.question()).touches.pop().attempt_number, 2, 'retry touches belong to the second attempt');
    q = await h.answer(true);
    assert.equal(await h.loc('#big').innerText(), String(q.quantity), 'the numeral is shown after a right answer');
    await h.next();
    // Three quick clicks on one answer count once.
    q = await h.question();
    await h.page.evaluate(v => { const b = Array.from(document.querySelectorAll('#ans button')).find(x => x.dataset.v === String(v)); b.click(); b.click(); b.click(); }, q.correct_answer);
    await h.next();
    const d = await h.stored('draft');
    assert.equal(d.questions.length, 3);
    assert.equal(d.questions[1].attempts.length, 1, 'rapid taps count once');
    // One tap on finish is not enough, and it disarms.
    await h.loc('#stop').tap();
    await h.page.waitForTimeout(3200);
    assert.equal(await h.loc('#stop.armed').count(), 0, 'finish disarms');
    assert(await h.loc('#play').isVisible());
    await h.finish();
    await h.close();
  }

  /* A timed session that runs to its natural end, for each learner. */
  async function naturalEnd(learner) {
    const h = await open();
    await h.parent('practice');
    await h.tap('kid', learner);
    await h.loc('#k1').check();
    await h.loc('#len30000').check();
    await h.tap('child');
    assert.match(await h.loc('#setup').innerText(), /Software test/);
    await h.loc('#go').tap();
    await h.enabled();
    const started = Date.now();
    let width = 0;
    while (await h.loc('#play').isVisible() && Date.now() - started < 45000) {
      await h.answer(true);
      const now = parseFloat(await h.loc('#bar i').evaluate(el => el.style.width));
      assert(now >= width, 'progress never goes back');
      width = now;
      await h.next();
      if (await h.loc('#play').isVisible()) await h.page.waitForTimeout(700);
    }
    assert(await h.loc('#done').isVisible(), 'the session ends by itself');
    assert.equal(width, 100, 'the bar fills');
    await capture(h.page, 'full-done-' + learner);
    const outline = await h.loc('#done h2').evaluate(el => getComputedStyle(el).outlineStyle);
    assert.equal(outline, 'none', 'no focus ring around the celebration');
    const [r] = await h.saved();
    assert.equal(C.validate(r).length, 0, C.validate(r).join(' '));
    assert.equal(r.end_reason, 'target_reached');
    assert(r.actual_duration_ms >= 30000);
    assert.equal(r.classification, 'synthetic_test');
    await h.tap('review-last');
    assert.match(await h.loc('#clsnote').innerText(), /left out/);
    await h.tap('tab', 'progress');
    assert.equal(await h.loc('.figs').count(), 0, 'software tests stay out of Progress');
    await h.tap('tab', 'history');
    assert.match(await h.loc('#hist').innerText(), /Excluded: Software test/);
    await h.loc('#hist [data-act=open]').tap();
    await h.loc('#scls').selectOption('official_practice');
    assert.match(await h.loc('#clsnote').innerText(), /Counts in/);
    await h.tap('tab', 'progress');
    assert.equal((await h.loc('.figs b').first().innerText()).trim(), '1', 'reclassified session counts');
    // Return to the start screen from the celebration still offers both learners.
    await h.tap('who');
    assert.equal(await h.loc('#who button').count(), 2);
    await h.close();
    return JSON.stringify(r).length / r.questions.length;
  }

  /* Reload during practice, background time, and separate histories. */
  async function recovery() {
    const h = await open();
    await h.play('learner1');
    await h.answer(true);
    await h.next();
    await h.page.evaluate(() => { const set = v => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => v }); document.dispatchEvent(new Event('visibilitychange')); }; set(true); return new Promise(done => setTimeout(() => { set(false); done(); }, 400)); });
    await h.answer(false);
    await h.enabled();
    await h.page.reload();
    await h.loc('#who button').first().waitFor();
    let recs = await h.saved();
    assert.equal(recs.length, 1);
    assert.equal(recs[0].session_status, 'interrupted');
    assert.equal(recs[0].questions_completed, 1);
    assert.equal(recs[0].interruptions.length, 1, 'background time is recorded');
    assert(recs[0].interruptions[0].duration_ms >= 390);
    assert.equal(recs[0].questions[1].attempts.length, 1, 'the unfinished question is kept');
    assert.equal(C.validate(recs[0]).length, 0, C.validate(recs[0]).join(' '));
    assert.equal(await h.stored('draft'), null);
    await h.page.reload();
    assert.equal((await h.saved()).length, 1, 'a second reload adds nothing');
    await h.play('learner2');
    await h.answer(true);
    await h.next();
    await h.finish();
    recs = await h.saved();
    assert.deepEqual(recs.map(r => r.profile_id), ['learner1', 'learner2']);
    await h.tap('who');
    await h.parent('history');
    await h.tap('kid', 'learner1');
    assert.equal(await h.loc('#hist tbody tr').count(), 1);
    assert.match(await h.loc('#hist').innerText(), /cut off/);
    await h.tap('open');
    assert.match(await h.loc('#view').innerText(), /recovered up to the last answer/);
    assert.match(await h.loc('#view').innerText(), /background 1 time/);
    // Hand the session to the other learner, take notes, then delete it.
    await h.loc('#swho').selectOption('learner2');
    await h.loc('#snotes').fill('Synthetic <note>');
    await h.tap('quick', 'Tired');
    assert.equal(await h.loc('#snotes').inputValue(), 'Synthetic <note>. Tired.');
    await h.page.reload();
    recs = await h.saved();
    assert.equal(recs.filter(r => r.profile_id === 'learner2').length, 2);
    assert(recs.some(r => r.parent_notes === 'Synthetic <note>. Tired.'));
    await h.parent('history');
    await h.tap('kid', 'learner2');
    await h.loc('#hfilter').selectOption('excluded');
    assert.equal(await h.loc('#hist tbody tr').count(), 0);
    await h.loc('#hfilter').selectOption('official');
    await h.tap('open');
    await h.tap('del');
    await h.tap('close');
    assert.equal((await h.saved()).length, 2, 'keeping a session keeps it');
    await h.tap('del');
    await h.tap('del-yes');
    await h.loc('#dlg-backdrop').waitFor({ state: 'hidden' });
    assert.equal((await h.saved()).length, 1);
    await h.close();
  }

  /* Full backup, delete, restore, duplicates, conflicts, bad files and CSV. */
  async function backup() {
    const h = await open();
    const sessions = sample('learner1').slice(0, 4).concat(sample('learner2').slice(0, 3));
    await seed(h, 'sessions', sessions);
    await h.page.reload();
    await h.parent('settings');
    await h.loc('#name-learner1').fill('Sample A');
    await h.loc('#name-learner1').press('Tab');
    await h.tap('export-db');
    const raw = await h.loc('#outtext').inputValue(), data = JSON.parse(raw);
    assert.equal(data.sessions.length, 7);
    await h.tap('copy-out');
    assert.equal(await h.page.evaluate(() => { const t = document.querySelector('#outtext'); return t.selectionEnd - t.selectionStart; }), raw.length, 'the whole export is selected');
    await h.tap('close');
    const questions = sessions.reduce((n, r) => n + r.questions.length, 0), tries = sessions.reduce((n, r) => n + r.questions.reduce((m, q) => m + q.attempts.length, 0), 0);
    for (const [kind, rows] of [['sessions', 7], ['questions', questions], ['attempts', tries]]) {
      await h.tap('csv', kind);
      const csv = (await h.loc('#outtext').inputValue()).trim().split('\n');
      assert.equal(csv.length, rows + 1, kind + ' CSV rows');
      await h.tap('close');
    }
    await h.tap('clear');
    await h.tap('clear-yes');
    assert.match(await h.loc('#outmsg').innerText(), /Type DELETE/);
    await h.loc('#word').fill('delete');
    await h.tap('clear-yes');
    await h.loc('#dlg-backdrop').waitFor({ state: 'hidden' });
    assert.equal((await h.saved()).length, 0);
    await h.loc('#name-learner1').fill('Changed');
    await h.loc('#name-learner1').press('Tab');
    // Restore from a file, including the settings.
    await h.tap('import');
    await h.loc('#infile').setInputFiles({ name: 'backup.json', mimeType: 'application/json', buffer: Buffer.from(raw) });
    await h.loc('#report ul').waitFor();
    assert.match(await h.loc('#report').innerText(), /7 new sessions/);
    await h.loc('#inset').check();
    await h.tap('do-import');
    await h.loc('#dlg-backdrop').waitFor({ state: 'hidden' });
    const back = await h.saved();
    assert.equal(back.length, 7);
    back.forEach(r => assert.deepEqual(r, sessions.find(s => s.session_id === r.session_id), 'a restored session is identical'));
    assert.equal((await h.stored('settings')).profiles.learner1.name, 'Sample A');
    // Conflicts, invalid records and malformed text never change stored records.
    const changed = JSON.parse(JSON.stringify(sessions[0])), broken = JSON.parse(JSON.stringify(sessions[1]));
    changed.questions[0].presented_at_ms += 5;
    broken.session_id = 'synthetic-broken'; broken.questions[0].choices = [1, 1, 1];
    await h.tap('tab', 'settings');
    await h.tap('import');
    for (const [text, expected] of [['', /Choose a file/], ['{nope', /not valid JSON/], [JSON.stringify([changed, broken, sessions[2]]), /1 conflict[\s\S]*1 rejected/]]) {
      await h.loc('#intext').fill(text);
      await h.tap('check');
      assert.match(await h.loc('#report').innerText(), expected);
    }
    await h.tap('close');
    assert.deepEqual(await h.saved(), back);
    await h.close();
  }

  /* Restoring or deleting many sessions saves once, and a failed save changes nothing. */
  async function manyAtOnce() {
    const h = await open();
    const base = sample('learner1'), many = Array.from({ length: 100 }, (_, i) => Object.assign({}, base[i % base.length], { session_id: 'synthetic-many-' + i }));
    const kept = Object.assign({}, base[0], { session_id: 'synthetic-kept' });
    await seed(h, 'sessions', [kept]);
    await h.page.reload();
    // Count the saves, and refuse them on request as Safari does when the space runs out.
    await h.page.evaluate(k => { const set = Storage.prototype.setItem; window.saves = 0; window.full = false;
      Storage.prototype.setItem = function (name, value) { if (name === k) { if (window.full) throw new DOMException('Synthetic full storage', 'QuotaExceededError'); window.saves++; } return set.call(this, name, value); }; }, KEY + 'sessions');
    const set = (name, value) => h.page.evaluate(([n, v]) => { window[n] = v; }, [name, value]);
    await h.parent('settings');
    await h.tap('import');
    await h.loc('#intext').evaluate((el, v) => { el.value = v; }, JSON.stringify(many));
    await h.tap('check');
    assert.match(await h.loc('#report').innerText(), /100 new sessions/);
    await set('full', true);
    await h.tap('do-import');
    assert.match(await h.loc('#inmsg').innerText(), /nothing was added/);
    assert(await h.loc('#inmsg').evaluate(el => { const r = el.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; }), 'the failure message is on screen');
    assert.deepEqual((await h.saved()).map(r => r.session_id), ['synthetic-kept']);
    await set('full', false);
    await h.tap('do-import');
    await h.loc('#dlg-backdrop').waitFor({ state: 'hidden' });
    assert.equal(await h.page.evaluate(() => window.saves), 1, 'a restore saves once');
    assert.deepEqual(await h.saved(), [kept].concat(many), 'every session is restored unchanged');
    assert.match(await h.loc('#status').innerText(), /Saved on this device/);
    await h.tap('tab', 'settings');
    await h.tap('clear');
    await h.loc('#word').fill('DELETE');
    await set('full', true);
    await h.tap('clear-yes');
    assert.match(await h.loc('#outmsg').innerText(), /nothing was deleted/);
    assert.equal((await h.saved()).length, 101);
    await set('full', false);
    await h.tap('clear-yes');
    await h.loc('#dlg-backdrop').waitFor({ state: 'hidden' });
    assert.equal(await h.page.evaluate(() => window.saves), 2, 'deleting everything saves once');
    assert.equal((await h.saved()).length, 0);
    await h.close();
  }

  /* Two open copies of the game never erase each other's sessions or settings. */
  async function twoCopies() {
    const asleep = () => { if (sessionStorage.asleep) ['storage', 'pageshow', 'visibilitychange'].forEach(name => window.addEventListener(name, e => e.stopImmediatePropagation(), true)); };
    const h = await open({ init: asleep });
    await seed(h, 'sessions', [Object.assign({}, sample('learner1')[0], { session_id: 'synthetic-first' })]);
    // The first page hears nothing from the second, like a page Safari has put to sleep.
    await h.page.evaluate(() => { sessionStorage.asleep = '1'; });
    await h.page.reload();
    const other = await h.page.context().newPage();
    other.on('pageerror', e => errors.push(e.message));
    await other.goto(base + 'apps/arithmetic/');
    const press = async (act, v) => other.locator('[data-act="' + act + '"]' + (v ? '[data-v="' + v + '"]' : '') + ':visible').first().tap();
    const restore = async id => { await press('tab', 'settings'); await press('import'); await other.locator('#intext').fill(JSON.stringify(Object.assign({}, sample('learner2')[0], { session_id: id }))); await press('check'); await press('do-import'); await other.locator('#dlg-backdrop').waitFor({ state: 'hidden' }); };
    const ids = async () => (await h.saved()).map(r => r.session_id);
    await other.locator('#toparent').tap();
    await restore('synthetic-second');
    await press('tab', 'settings');
    await other.locator('#name-learner2').fill('Sample B');
    await other.locator('#name-learner2').press('Tab');
    // A session finished on the older page joins the others.
    await h.page.bringToFront();
    assert.equal(await h.loc('#who button').nth(1).innerText(), 'Learner 2', 'the older page has not caught up yet');
    await h.play('learner1');
    await h.answer(true);
    await h.next();
    await h.finish();
    let now = await ids();
    assert.deepEqual(now.slice(0, 2), ['synthetic-first', 'synthetic-second'], 'an older page keeps sessions saved elsewhere');
    assert.equal(now.length, 3);
    // So do its notes, settings and deletions.
    await restore('synthetic-third');
    await h.tap('review-last');
    await h.loc('#snotes').fill('Synthetic note');
    await h.loc('#snotes').press('Tab');
    now = await ids();
    assert.equal(now.length, 4, 'a note keeps sessions saved elsewhere');
    assert.equal((await h.saved()).filter(r => r.parent_notes === 'Synthetic note').length, 1);
    await restore('synthetic-fourth');
    await h.tap('del');
    await h.tap('del-yes');
    await h.loc('#dlg-backdrop').waitFor({ state: 'hidden' });
    assert.deepEqual(await ids(), ['synthetic-first', 'synthetic-second', 'synthetic-third', 'synthetic-fourth'], 'deleting one session deletes only that one');
    await h.tap('tab', 'settings');
    await h.loc('#name-learner1').fill('Sample A');
    await h.loc('#name-learner1').press('Tab');
    const names = (await h.stored('settings')).profiles;
    assert.deepEqual([names.learner1.name, names.learner2.name], ['Sample A', 'Sample B'], 'settings from both pages are kept');
    // The page that is awake catches up by itself, and deletions carry over.
    await other.waitForFunction(() => document.querySelector('.kids').textContent.includes('Sample A'));
    await h.tap('clear');
    await h.loc('#word').fill('DELETE');
    await h.tap('clear-yes');
    await h.loc('#dlg-backdrop').waitFor({ state: 'hidden' });
    await press('tab', 'settings');
    await other.waitForFunction(() => /^0 sessions stored/m.test(document.querySelector('#view').innerText));
    await restore('synthetic-last');
    assert.deepEqual(await ids(), ['synthetic-last'], 'deleted sessions do not come back');
    await h.close();
    // A session that could not be saved survives catching up with another page.
    const f = await open();
    await f.page.evaluate(() => { const set = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (window.full && /sessions$/.test(k)) throw new DOMException('Synthetic full storage', 'QuotaExceededError'); return set.call(this, k, v); }; window.full = true; });
    await f.play('learner1');
    await f.answer(true);
    await f.next();
    await f.finish();
    assert.equal((await f.saved()).length, 0);
    await f.page.evaluate(() => { window.full = false; });
    await seed(f, 'sessions', [Object.assign({}, sample('learner1')[0], { session_id: 'synthetic-elsewhere' })]);
    await seed(f, 'revision', 'synthetic');
    await f.page.evaluate(() => { const e = new Event('pageshow'); Object.defineProperty(e, 'persisted', { value: true }); window.dispatchEvent(e); });
    await f.tap('review-last');
    await f.loc('#snotes').fill('Kept');
    await f.loc('#snotes').press('Tab');
    const both = await f.saved();
    assert.deepEqual(both.map(r => r.parent_notes), [both[0].parent_notes, 'Kept']);
    assert.equal(both[0].session_id, 'synthetic-elsewhere');
    await f.close();
  }

  /* Progress, thresholds, answer ranges, question types and demonstration isolation. */
  async function dashboard() {
    const h = await open();
    await h.parent('settings');
    const field = async (id, v) => { await h.loc('#' + id).fill(String(v)); await h.loc('#' + id).press('Tab'); };
    await field('th-minObservations', 0);
    assert.match(await h.loc('#therr').innerText(), /Not saved/);
    await field('th-minObservations', 2);
    await field('th-unreliableBelow', 99);
    assert.match(await h.loc('#therr').innerText(), /can’t be higher/);
    await h.tap('th-reset');
    assert.equal((await h.stored('settings')).thresholds.minObservations, C.THRESHOLDS.minObservations);
    await h.loc('summary').filter({ hasText: 'Level 7' }).tap();
    const max = h.loc('details[open] input[data-k=max]').first();
    const old = await max.inputValue();
    await max.fill('0'); await max.press('Tab');
    assert.equal(await max.inputValue(), old, 'an impossible range is refused');
    await h.tap('demo');
    for (const [learner, charts] of [['learner1', 3], ['learner2', 1]]) {
      await h.tap('kid', learner);
      for (const size of [PORTRAIT, LANDSCAPE]) {
        await h.page.setViewportSize(size);
        await h.page.waitForTimeout(250);
        assert.equal(await h.loc('.chart svg').count(), charts, learner + ' charts');
        for (const chart of await h.loc('.chart').all()) {
          // Test engines send a mouse-leave right after a synthetic tap, which an iPad does not, so send the click alone.
          for (const share of [0.02, 0.5, 0.98]) {
            const box = await chart.boundingBox();
            await chart.locator('svg').dispatchEvent('click', { clientX: box.x + box.width * share, clientY: box.y + 60 });
            const tip = await chart.locator('.tip').boundingBox();
            assert(tip && tip.x >= box.x - 1 && tip.x + tip.width <= box.x + box.width + 1, 'chart label stays inside ' + JSON.stringify([learner, size.width, tip, box]));
          }
        }
      }
      for (const mode of await h.loc('#hmode option').evaluateAll(els => els.map(e => e.value))) {
        await h.loc('#hmode').selectOption(mode);
        await h.loc('.heat button').first().tap();
        assert(!/Pick a/.test(await h.loc('#detail h3').first().innerText()), mode + ' detail opens');
        const seen = await h.loc('#detail').evaluate(el => { const r = el.getBoundingClientRect(); return r.top < innerHeight - 100 && r.bottom > 80; });
        assert(seen, learner + ' ' + mode + ' detail scrolls into view');
      }
      for (const win of ['s5', 's10', 'd30', 'all']) await h.loc('#pwin').selectOption(win);
      for (const level of await h.loc('#plevel option').evaluateAll(els => els.map(e => e.value))) await h.loc('#plevel').selectOption(level);
    }
    await h.tap('tab', 'history');
    await h.tap('open');
    assert(await h.loc('#snotes').isDisabled(), 'demonstration sessions cannot be edited');
    await h.tap('demo');
    assert.equal((await h.saved()).length, 0, 'demonstration data is never stored');
    await h.close();
  }

  /* Layout, touch sizes and overflow on every parent screen, with no flexbox gap. */
  async function parentLayout() {
    const h = await open();
    await seed(h, 'sessions', sample('learner1').concat(sample('learner2')));
    await h.page.reload();
    await h.parent('practice');
    const audit = async label => {
      const bad = await h.page.evaluate(() => {
        const out = [], w = document.documentElement.clientWidth;
        if (document.documentElement.scrollWidth > w + 1) out.push('page is ' + document.documentElement.scrollWidth + ' wide');
        document.querySelectorAll('button,select,summary,a,input:not([type=radio]):not([type=checkbox]):not([type=file]),textarea,.seg label,.lv').forEach(el => {
          const r = el.getBoundingClientRect(), dialog = !document.querySelector('#dlg-backdrop').hidden;
          if (!r.width || dialog && !el.closest('#dlg')) return;
          const heat = el.closest('.heat');
          if (r.height < 43.5 || r.width < (heat ? 36 : 43.5)) out.push(Math.round(r.width) + 'x' + Math.round(r.height) + ' ' + (el.id || el.textContent || el.tagName).slice(0, 30));
          if (/^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName) && parseFloat(getComputedStyle(el).fontSize) < 16) out.push('small text zooms on focus: ' + (el.id || el.tagName));
        });
        const buttons = Array.from(document.querySelectorAll('.row > button,.kids > button,nav.tabs > button,.chips > button')).filter(el => el.getClientRects().length);
        buttons.forEach((el, i) => { const n = buttons[i + 1]; if (!n || n.parentNode !== el.parentNode) return; const a = el.getBoundingClientRect(), b = n.getBoundingClientRect(); if (Math.abs(a.top - b.top) < 2 && b.left - a.right < 4) out.push('buttons touch: ' + el.textContent.slice(0, 20)); });
        return Array.from(new Set(out)).slice(0, 12);
      });
      assert.deepEqual(bad, [], label);
    };
    for (const [size, name] of [[PORTRAIT, 'portrait'], [LANDSCAPE, 'landscape']]) {
      await h.page.setViewportSize(size);
      for (const learner of ['learner1', 'learner2']) {
        await h.tap('tab', 'practice');
        await h.tap('kid', learner);
        for (const tab of ['practice', 'progress', 'history', 'settings']) {
          await h.tap('tab', tab);
          await audit(learner + ' ' + tab + ' ' + name);
          await h.page.evaluate(() => window.scrollTo(0, 0));
          await capture(h.page, 'full-' + tab + '-' + learner + '-' + name);
        }
        await h.tap('tab', 'history');
        await h.tap('open');
        await audit(learner + ' session ' + name);
        await capture(h.page, 'full-session-' + learner + '-' + name);
      }
      await h.tap('tab', 'settings');
      for (const act of ['export-db', 'import', 'clear']) {
        await h.tap(act);
        await audit(act + ' dialog ' + name);
        const b = await h.loc('#dlg').boundingBox();
        assert(b.x >= 0 && b.y >= 0 && b.x + b.width <= size.width && b.y + b.height <= size.height, act + ' dialog fits');
        await capture(h.page, 'full-' + act + '-' + name);
        await h.tap('close');
      }
    }
    await h.close();
  }

  /* Storage that is full, unavailable or damaged. */
  async function storageTrouble() {
    let h = await open({ init: () => { Storage.prototype.setItem = function () { throw new DOMException('Synthetic full storage', 'QuotaExceededError'); }; } });
    await h.tap('player', 'learner1');
    await h.loc('#go').tap();
    await h.enabled();
    await h.loc('#ans button').first().tap();
    await h.page.waitForTimeout(1200);
    await h.finish();
    await h.tap('review-last');
    assert.match(await h.loc('#status').innerText(), /Storage problem/);
    await h.tap('tab', 'settings');
    await h.tap('export-db');
    assert.equal(JSON.parse(await h.loc('#outtext').inputValue()).sessions.length, 1, 'an unsaved session can still be exported');
    await h.close();
    h = await open({ init: () => { if (!sessionStorage.seeded) { sessionStorage.seeded = '1'; localStorage.setItem('ipad-mini:v2:arithmetic:sessions', '{damaged'); localStorage.setItem('ipad-mini:v2:arithmetic:settings', '"text"'); localStorage.setItem('ipad-mini:v2:arithmetic:draft', '{"questions":[{}]}'); } } });
    assert.equal(await h.loc('#who button').count(), 2, 'damaged storage still opens the game');
    await h.parent('settings');
    assert.match(await h.loc('#status').innerText(), /Storage problem/);
    await h.close();
    // The space reading grows with the records, warns early, and clears again when space is freed.
    h = await open();
    await h.parent('settings');
    assert.match(await h.loc('#space').innerText(), /^About [01]% of the space is used\.$/);
    await seed(h, 'sessions', sample('learner1'));
    await h.page.reload();
    await h.parent('settings');
    const [, share, left] = (await h.loc('#space').innerText()).match(/About (\d+)% .* roughly (\d+) more sessions/);
    assert(share >= 5 && share <= 15 && left > 100 && left < 250, 'space reading ' + share + ' ' + left);
    assert.match(await h.loc('#status').innerText(), /Saved on this device/);
    await h.page.evaluate(() => localStorage.setItem('synthetic-filler', 'x'.repeat(1700000)));
    await h.page.reload();
    await h.parent('settings');
    assert.match(await h.loc('#status').innerText(), /nearly full/);
    assert.match(await h.loc('#stlong').innerText(), /Export everything now/);
    const box = await h.loc('#status').boundingBox();
    assert(box.x >= 0 && box.x + box.width <= PORTRAIT.width, 'the warning fits');
    assert.equal((await h.saved()).length, 16, 'the warning changes no records');
    await capture(h.page, 'full-nearly-full');
    await h.page.evaluate(() => localStorage.removeItem('synthetic-filler'));
    await h.page.reload();
    await h.parent('settings');
    assert.match(await h.loc('#status').innerText(), /Saved on this device/);
    await h.close();
  }

  /* A script that fails at start-up leaves a message, not an empty screen. */
  async function failedStart() {
    const context = await browser.newContext({ viewport: PORTRAIT });
    const page = await context.newPage();
    await page.route(/arithmetic\.js/, route => route.fulfill({ contentType: 'text/javascript', body: 'syntheticMissingName();' }));
    await page.goto(base + 'apps/arithmetic/');
    assert.match(await page.locator('#who').innerText(), /could not start/);
    await context.close();
  }

  async function touchFocus() {
    const h = await open();
    try {
      await h.loc('#who button').first().tap();
      const go = h.loc('#go');
      await go.waitFor();
      assert.equal(await go.evaluate(el => getComputedStyle(el).outlineStyle), 'none');
      await h.page.keyboard.press('Tab');
      assert.equal(await h.page.evaluate(() => document.documentElement.classList.contains('pointer-input')), false);
      await go.focus();
      assert.equal(await go.evaluate(el => getComputedStyle(el).outlineStyle), 'solid');
    } finally { await h.close(); }
  }

  async function freshNavigation() {
    const h = await open();
    try {
      await h.loc('a[data-app-navigation]:visible').first().click();
      await h.page.waitForURL(url => url.searchParams.has('_nav') && !url.pathname.includes('/apps/'));
      const first = new URL(h.page.url()).searchParams.get('_nav');
      await h.page.locator('a[data-app-navigation][href^="apps/arithmetic/"]').click();
      await h.page.waitForURL(url => url.pathname.includes('/apps/arithmetic/') && url.searchParams.has('_nav'));
      assert.notEqual(new URL(h.page.url()).searchParams.get('_nav'), first);
      await h.loc('#who button').first().waitFor();
    } finally { await h.close(); }
  }

  /* The first tap after typing in Settings must do what it says: saving the box must not remove what is being tapped. */
  async function typingInSettings() {
    const h = await open();
    const focused = () => h.page.evaluate(() => document.activeElement.id);
    await h.parent('settings');
    await h.loc('#name-learner1').fill('Sample <A>');
    await h.loc('#name-learner2').tap();
    assert.equal(await focused(), 'name-learner2', 'the next box opens on the first tap');
    assert.match(await h.loc('#stored').innerText(), /0 for Sample <A>, 0 for Learner 2\./, 'the new name shows at once');
    await h.loc('#name-learner2').fill('   ');
    await h.tap('export-db');
    assert.equal(await h.loc('#outtext').isVisible(), true, 'the export opens on the first tap');
    const names = JSON.parse(await h.loc('#outtext').inputValue()).settings.profiles;
    assert.deepEqual([names.learner1.name, names.learner2.name], ['Sample <A>', 'Learner 2']);
    await h.tap('close');
    assert.equal(await h.loc('#name-learner2').inputValue(), 'Learner 2', 'an empty name goes back to the standard one');
    await h.loc('#th-minObservations').fill('7');
    await h.loc('#th-minSessions').tap();
    assert.equal(await focused(), 'th-minSessions');
    await h.loc('#th-minSessions').fill('4');
    await h.tap('th-reset');
    assert.deepEqual([await h.loc('#th-minObservations').inputValue(), await h.loc('#th-minSessions').inputValue()], ['5', '3'], 'the defaults come back on the first tap');
    const level = name => h.page.locator('details', { hasText: name });
    await level('Level 7,').locator('summary').tap();
    await h.loc('#p-L2-subtraction-min').fill('2');
    await h.loc('#p-L2-subtraction-max').tap();
    assert.equal(await focused(), 'p-L2-subtraction-max');
    assert.equal(await level('Level 7,').evaluate(d => d.open), true, 'the level stays open');
    await level('Level 1,').locator('summary').tap();
    await h.loc('#p-N1-how_many-min').fill('0');
    await h.loc('#p-N1-how_many-max').tap();
    assert.equal(await h.loc('#p-N1-how_many-min').inputValue(), '1', 'a counting range shows the limits it will use');
    const levels = (await h.stored('settings')).levels;
    assert.equal(levels.L2.policy.subtraction.min, 2);
    // A browser that leaves the box focused when a button is tapped must still save the name.
    for (const [selector, name] of [['[data-act=tab][data-v=history]', 'Sample B'], ['#parent [data-act=who]', 'Sample C']]) {
      await h.tap('tab', 'settings');
      await h.loc('#name-learner1').focus();
      await h.page.keyboard.press('ControlOrMeta+a');
      await h.page.keyboard.type(name);
      await h.page.evaluate(s => document.querySelector(s).click(), selector);
      assert.equal((await h.stored('settings')).profiles.learner1.name, name);
    }
    assert.equal(await h.loc('#who button').first().innerText(), 'Sample C');
    await h.close();
  }

  const jobs = {
    'fresh navigation': freshNavigation,
    'touch focus': touchFocus,
    'failed start': failedStart,
    'counting levels': () => levels(C.LEVELS.filter(l => l.counting).map(l => l.id)),
    'arithmetic levels': () => levels(C.LEVELS.filter(l => !l.counting).map(l => l.id)),
    'counting by touch': countingByTouch,
    'natural end, arithmetic': () => naturalEnd('learner1'),
    'natural end, counting': () => naturalEnd('learner2'),
    'recovery and history': recovery,
    'backup and restore': backup,
    'many sessions at once': manyAtOnce,
    'two open copies': twoCopies,
    'dashboard': dashboard,
    'parent layout': parentLayout,
    'typing in settings': typingInSettings,
    'storage trouble': storageTrouble
  };
  const failures = [];
  const queue = Object.keys(jobs).filter(name => !only || only.includes(name));
  // A few at a time, so timing checks are not starved on a small machine.
  await Promise.all([0, 1, 2].map(async () => {
    while (queue.length) {
      const name = queue.shift();
      try { await jobs[name](); console.log('PASS ' + name); }
      catch (e) { failures.push(name); console.error('FAIL ' + name + ': ' + String(e.message).slice(0, 900) + '\n' + String(e.stack).split('\n').filter(l => l.includes('arithmetic-full')).slice(0, 3).join('\n')); }
    }
  }));
  assert.deepEqual(errors, [], 'page errors');
  assert.deepEqual(failures, [], 'failed groups');
  console.log('PASS full arithmetic checks with newer browser features removed');
};
