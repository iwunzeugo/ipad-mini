var _a;
/* Arithmetic Practice 18.1.11 — local Safari port. */
const hasOwn = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);
const fromEntries = entries => { const out = Object.create(null); for (const [k, v] of entries)
    out[k] = v; return out; };
const flatMap = (arr, f) => arr.reduce((out, x, i) => out.concat(f(x, i, arr)), []);
/* ============================================================================
   CORE: pure logic, no DOM. Curriculum, generation, distractors, session engine,
   validation, analytics, CSV. Everything is deterministic given a clock and rng.
   ========================================================================== */
const Core = (() => {
    const SCHEMA_VERSION = '2.1';
    const GAME_VERSION = '18.1.11';
    const CURRICULUM_VERSION = '2';
    const READABLE = ['2.0', '2.1']; // 2.0 records predate profiles and counting; they read as Learner 1's
    const FEEDBACK = { correct: 450, incorrect: 350 };
    const COUNT_FEEDBACK = { correct: 1000, incorrect: 350 };
    const PROFILES = { learner1: { name: 'Learner 1', they: 'the learner' }, learner2: { name: 'Learner 2', they: 'the learner' } };
    const profileOf = r => { var _a; return hasOwn(PROFILES, (_a = r === null || r === void 0 ? void 0 : r.profile_id) !== null && _a !== void 0 ? _a : '') ? r.profile_id : 'learner1'; };
    /* ---------- Expressions ----------
       operand_1 and operand_2 are always the full operands of the statement
       operand_1 (op) operand_2 = result. expression_type says which number is hidden. */
    const familyOf = (a, b) => `family:${Math.min(a, b)}-${Math.max(a, b)}-${a + b}`;
    const add = (a, b) => ({ expression_id: `add:${a}+${b}`, operation: 'addition', expression_type: 'result_unknown',
        operand_1: a, operand_2: b, result: a + b, correct_answer: a + b, fact_family_id: familyOf(a, b) });
    const sub = (a, b) => ({ expression_id: `sub:${a + b}-${a}`, operation: 'subtraction', expression_type: 'result_unknown',
        operand_1: a + b, operand_2: a, result: b, correct_answer: b, fact_family_id: familyOf(a, b) });
    const miss = (a, b) => ({ expression_id: `miss:${a}+_=${a + b}`, operation: 'addition', expression_type: 'missing_operand_2',
        operand_1: a, operand_2: b, result: a + b, correct_answer: b, fact_family_id: familyOf(a, b) });
    /* Counting: a quantity in an arrangement, matched to its numeral in either direction. */
    const counting = (type, prefix) => (n, arrangement) => ({ expression_id: `${prefix}:${n}:${arrangement}`, operation: 'counting', expression_type: type,
        operand_1: null, operand_2: null, result: null, quantity: n, arrangement, correct_answer: n, fact_family_id: `number:${n}` });
    const MAKE = { addition: add, subtraction: sub, missing_operand: miss, how_many: counting('group_to_numeral', 'count'), show_me: counting('numeral_to_group', 'show') };
    const ARRANGEMENTS = { dice: 'Dice pattern', line: 'Line', rows: 'Rows of five', scattered: 'Scattered' };
    const FORMAT_NAMES = { addition: 'Addition', subtraction: 'Subtraction', missing_operand: 'Missing number', how_many: 'How many?', show_me: 'Show me' };
    const formatOf = e => e.expression_type === 'group_to_numeral' ? 'how_many' : e.expression_type === 'numeral_to_group' ? 'show_me' : e.expression_type === 'missing_operand_2' ? 'missing_operand' : e.operation;
    const text = e => e.operation === 'counting' ? `${e.expression_type === 'group_to_numeral' ? 'How many' : 'Show me'}: ${e.quantity}, ${ARRANGEMENTS[e.arrangement].toLowerCase()}` : e.expression_type === 'missing_operand_2' ? `${e.operand_1} + ? = ${e.result}`
        : `${e.operand_1} ${e.operation === 'subtraction' ? '−' : '+'} ${e.operand_2}`;
    const fullText = e => e.operation === 'counting' ? text(e) : `${e.operand_1} ${e.operation === 'subtraction' ? '−' : '+'} ${e.operand_2} = ${e.result}`;
    const pairs = (n, keep = () => true) => {
        const out = [];
        for (let a = 1; a <= n; a++)
            for (let b = 1; b <= n; b++)
                if (keep(a, b))
                    out.push([a, b]);
        return out;
    };
    /* ---------- Drawing plans for counting ----------
       Points sit in a 140 x 100 box. Object size varies at random, so the space a group fills is not a clue. */
    const DICE = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]],
        5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [0, -1], [1, -1], [-1, 1], [0, 1], [1, 1]] };
    const OBJECTS = ['star', 'heart', 'flower', 'balloon', 'fish'];
    function arrange(n, how, rng) {
        const k = .78 + .3 * rng(), r1 = x => Math.round(x * 10) / 10;
        let size, pts;
        if (how === 'dice' && n <= 6) {
            size = 22 * k;
            pts = DICE[n].map(([x, y]) => [70 + x * 29 * k, 50 + y * 29 * k]);
        }
        else if (how === 'line' && n <= 5) {
            size = 22 * k;
            pts = Array.from({ length: n }, (_, i) => [70 + (i - (n - 1) / 2) * 26 * k, 50]);
        }
        else if (how !== 'scattered') {
            const g = .85 + .15 * rng(), rows = Math.ceil(n / 5);
            size = 21 * g;
            pts = Array.from({ length: n }, (_, i) => [70 + (i % 5 - 2) * 26 * g, 50 + (Math.floor(i / 5) - (rows - 1) / 2) * 28 * g]);
        }
        else {
            size = (n > 5 ? 18.5 : 22) * k;
            for (pts = []; pts.length < n;) {
                const m = size / 2 + 3;
                let p = null;
                for (let t = 0; t < 200 && !p; t++) {
                    const c = [m + rng() * (140 - 2 * m), m + rng() * (100 - 2 * m)];
                    if (pts.every(q => Math.hypot(q[0] - c[0], q[1] - c[1]) >= size * 1.3))
                        p = c;
                }
                if (p)
                    pts.push(p);
                else {
                    pts = [];
                    size *= .94;
                }
            }
        }
        return { quantity: n, size: r1(size), points: pts.map(p => p.map(r1)) };
    }
    const drawPlan = (e, choices, rng) => ({ object: OBJECTS[Math.floor(rng() * OBJECTS.length)],
        groups: (e.expression_type === 'group_to_numeral' ? [e.quantity] : choices).map(n => arrange(n, e.arrangement, rng)) });
    /* Which arrangements a quantity appears in. Rows of five replace dice and lines above five. */
    const quantities = max => { const out = []; for (let n = 1; n <= max; n++)
        for (const a of n <= 5 ? ['dice', 'line', 'scattered'] : ['rows', 'scattered'])
            out.push([n, a]); return out; };
    /* ---------- Curriculum definitions ----------
       To add a level: give it operand pairs, the formats it may use, a distractor policy
       per format, and a view. The engine and the dashboard need no change. */
    const LEVELS = [
        { id: 'N1', number: 1, name: 'How many? 1 to 5', domain: 'count_to_numeral_1_5', group: 'Counting', counting: true, standardMs: 60000, feedback: COUNT_FEEDBACK,
            description: 'See a group of 1 to 5 objects and pick the numeral.',
            objective: 'Tie a count to its numeral.',
            samples: ['a group, then 4'], pairs: () => quantities(5), max: 5, formats: ['how_many'], defaultFormats: ['how_many'], view: 'numbers', policy: { how_many: { min: 1, max: 5, distance: 3 } } },
        { id: 'N2', number: 2, name: 'Show me, 1 to 5', domain: 'numeral_to_count_1_5', group: 'Counting', counting: true, standardMs: 60000, feedback: COUNT_FEEDBACK,
            description: 'See a numeral and pick the group that matches.',
            objective: 'Read a numeral as an amount.',
            samples: ['4, then a group'], pairs: () => quantities(5), max: 5, formats: ['show_me'], defaultFormats: ['show_me'], view: 'numbers', policy: { show_me: { min: 1, max: 5, distance: 3 } } },
        { id: 'N3', number: 3, name: 'Both ways, 1 to 5', domain: 'count_both_1_5', group: 'Counting', counting: true, standardMs: 60000, feedback: COUNT_FEEDBACK,
            description: 'Levels 1 and 2 mixed.',
            objective: 'Move between amounts and numerals either way.',
            samples: ['both'], pairs: () => quantities(5), max: 5, formats: ['how_many', 'show_me'], defaultFormats: ['how_many', 'show_me'], view: 'numbers', policy: { how_many: { min: 1, max: 5, distance: 3 }, show_me: { min: 1, max: 5, distance: 3 } } },
        { id: 'N4', number: 4, name: 'How many? 1 to 10', domain: 'count_to_numeral_1_10', group: 'Counting', counting: true, standardMs: 60000, feedback: COUNT_FEEDBACK,
            description: 'See up to 10 objects, with larger groups in rows of five or scattered.',
            objective: 'Count larger groups, and see five inside them.',
            samples: ['a group, then 8'], pairs: () => quantities(10), max: 10, formats: ['how_many'], defaultFormats: ['how_many'], view: 'numbers', policy: { how_many: { min: 1, max: 10, distance: 3 } } },
        { id: 'N5', number: 5, name: 'Both ways, 1 to 10', domain: 'count_both_1_10', group: 'Counting', counting: true, standardMs: 60000, feedback: COUNT_FEEDBACK,
            description: 'Pick the numeral or pick the group, up to 10.',
            objective: 'Move between amounts and numerals up to ten.',
            samples: ['both, to 10'], pairs: () => quantities(10), max: 10, formats: ['how_many', 'show_me'], defaultFormats: ['how_many', 'show_me'], view: 'numbers', policy: { how_many: { min: 1, max: 10, distance: 3 }, show_me: { min: 1, max: 10, distance: 3 } } },
        { id: 'L1', number: 6, group: 'Adding and subtracting', standardMs: 120000, feedback: FEEDBACK, name: 'Foundational addition', domain: 'addition_operands_1_5',
            description: 'Every ordered addition with both numbers from 1 to 5.',
            objective: 'Accurate, increasingly automatic recall of foundational sums.',
            samples: ['1 + 1', '3 + 4', '5 + 5'], pairs: () => pairs(5), max: 5,
            formats: ['addition'], defaultFormats: ['addition'], digits: 1, view: 'matrix', policyLocked: true,
            policy: { addition: { min: 2, max: 10, distance: 3 } } },
        { id: 'L2', number: 7, group: 'Adding and subtracting', standardMs: 120000, feedback: FEEDBACK, name: 'Inverse subtraction', domain: 'subtraction_inverse_of_1_5',
            description: 'Subtraction built only from the Level 6 sums.',
            objective: 'See subtraction as the inverse of sums already known.',
            samples: ['6 − 2', '6 − 4', '10 − 5'], pairs: () => pairs(5), max: 5,
            formats: ['subtraction'], defaultFormats: ['subtraction'], digits: 2, view: 'matrix',
            policy: { subtraction: { min: 1, max: 8, distance: 3 } } },
        { id: 'L3', number: 8, group: 'Adding and subtracting', standardMs: 120000, feedback: FEEDBACK, name: 'Mixed fact families', domain: 'fact_families_1_5',
            description: 'Levels 6 and 7 together, in mixed order.',
            objective: 'Move easily between addition and subtraction.',
            samples: ['3 + 4', '7 − 3', '7 − 4'], pairs: () => pairs(5), max: 5,
            formats: ['addition', 'subtraction'], defaultFormats: ['addition', 'subtraction'], digits: 2, view: 'matrix',
            policy: { addition: { min: 2, max: 10, distance: 3 }, subtraction: { min: 1, max: 8, distance: 3 } } },
        { id: 'L4', number: 9, group: 'Adding and subtracting', standardMs: 120000, feedback: FEEDBACK, name: 'Complements to ten', domain: 'complements_to_10',
            description: 'The five pairs that make ten, in the formats you choose.',
            objective: 'Immediate recognition of the pairs that make ten.',
            samples: ['3 + ? = 10', '10 − 7', '3 + 7'], pairs: () => pairs(9, (a, b) => a + b === 10), max: 9,
            formats: ['missing_operand', 'subtraction', 'addition'], defaultFormats: ['missing_operand', 'subtraction'],
            choosable: true, digits: 2, view: 'pairs',
            policy: { missing_operand: { min: 1, max: 9, distance: 3 }, subtraction: { min: 1, max: 9, distance: 3 },
                addition: { min: 7, max: 13, distance: 3 } } },
        { id: 'L5', number: 10, group: 'Adding and subtracting', standardMs: 120000, feedback: FEEDBACK, name: 'Expanded addition', domain: 'addition_operands_1_10',
            description: 'Every ordered addition with both numbers from 1 to 10.',
            objective: 'Use known facts, splitting and bridging ten on new sums.',
            samples: ['6 + 7', '8 + 5', '10 + 4'], pairs: () => pairs(10), max: 10,
            formats: ['addition'], defaultFormats: ['addition'], digits: 2, view: 'matrix',
            policy: { addition: { min: 2, max: 20, distance: 3 } } },
        { id: 'L6', number: 11, group: 'Adding and subtracting', standardMs: 120000, feedback: FEEDBACK, name: 'Expanded mixed', domain: 'fact_families_1_10',
            description: 'Level 10 sums with their matching subtractions.',
            objective: 'Fluency across a broad set of related facts.',
            samples: ['8 + 7', '15 − 8', '15 − 7'], pairs: () => pairs(10), max: 10,
            formats: ['addition', 'subtraction'], defaultFormats: ['addition', 'subtraction'], digits: 2, view: 'matrix',
            policy: { addition: { min: 2, max: 20, distance: 3 }, subtraction: { min: 1, max: 13, distance: 3 } } },
    ];
    const level = id => LEVELS.find(l => l.id === id) || LEVELS.find(l => l.id === 'L1');
    /* Resolves a level plus the parent's settings into the exact configuration a session uses. */
    function levelConfig(id, settings = {}) {
        var _a, _b;
        const L = level(id), o = ((_a = settings.levels) === null || _a === void 0 ? void 0 : _a[id]) || {};
        const formats = L.choosable ? L.formats.filter(f => (o.formats || L.defaultFormats).includes(f)) : L.defaultFormats;
        const policy = {};
        for (const f of L.formats) {
            policy[f] = { ...L.policy[f], ...(L.policyLocked ? {} : (_b = o.policy) === null || _b === void 0 ? void 0 : _b[f]) };
            if (L.counting) {
                const p = policy[f];
                p.min = Math.max(1, Math.min(L.max - 2, p.min));
                p.max = Math.min(L.max, Math.max(p.min + 2, p.max));
            }
        }
        return { formats: formats.length ? formats : [...L.defaultFormats], policy };
    }
    function domain(id, config) {
        const seen = new Map();
        for (const f of config.formats)
            for (const [a, b] of level(id).pairs()) {
                const e = MAKE[f](a, b);
                seen.set(e.expression_id, e);
            }
        return [...seen.values()];
    }
    /* ---------- Shuffle and distractors ---------- */
    function shuffle(list, rng = Math.random) {
        const a = [...list];
        for (let i = a.length - 1; i > 0; i--) {
            const j = Math.floor(rng() * (i + 1));
            [a[i], a[j]] = [a[j], a[i]];
        }
        return a;
    }
    function eligibleDistractors(answer, policy) {
        const find = (min, max, d) => {
            const out = [];
            for (let n = Math.max(min, answer - d); n <= Math.min(max, answer + d); n++)
                if (n !== answer)
                    out.push(n);
            return out;
        };
        let out = find(policy.min, policy.max, policy.distance);
        // A custom policy can be too tight; widen the distance, then the range, until two choices exist.
        for (let d = policy.distance + 1; out.length < 2 && d <= 20; d++)
            out = find(policy.min, policy.max, d);
        return out.length < 2 ? find(0, answer + 3, 3) : out;
    }
    const makeChoices = (e, policy, rng) => shuffle([e.correct_answer, ...shuffle(eligibleDistractors(e.correct_answer, policy), rng).slice(0, 2)], rng);
    /* Deals the whole domain once per round, reshuffling each round. */
    function makeDealer(id, config, rng = Math.random) {
        const all = domain(id, config);
        let deck = [], round = 0, last = null;
        return () => {
            if (!deck.length) {
                deck = shuffle(all, rng);
                round++;
                // Avoid the same question twice in a row across a round boundary.
                if (deck.length > 1 && deck[0].expression_id === last)
                    deck.push(deck.shift());
            }
            const e = deck.shift();
            last = e.expression_id;
            const choices = makeChoices(e, config.policy[formatOf(e)], rng);
            return { ...e, round, choices, ...(e.operation === 'counting' ? { layout: drawPlan(e, choices, rng) } : {}) };
        };
    }
    /* ---------- Session engine: explicit state machine ----------
       ready → presenting → question_active → incorrect_feedback → question_active …
                                            → correct_feedback → presenting … → finished
       Every timer carries a token; a stale token does nothing. */
    const newId = () => window.crypto && window.crypto.randomUUID ? crypto.randomUUID()
        : 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, () => Math.floor(Math.random() * 16).toString(16));
    function createSession({ levelId, config, targetMs, classification, now, epoch, rng = Math.random, schedule = (f, ms) => setTimeout(f, ms), cancel = t => clearTimeout(t), onChange = () => { }, id = newId(), timeZone = null, profile = 'learner1' }) {
        const L = level(levelId), deal = makeDealer(levelId, config, rng);
        let state = 'ready', token = 0, timer = null, pending = null, q = null, t0 = 0, qStart = 0, enabledAt = 0, progress = 0, ending = false, hiddenAt = null;
        const wall0 = epoch(), perf0 = now(), wall = t => Math.round(wall0 + (t - perf0));
        const rec = {
            record_type: 'arithmetic_session', schema_version: SCHEMA_VERSION, game_version: GAME_VERSION, session_id: id, profile_id: profile,
            level_id: L.id, level_number: L.number, level_name: L.name, curriculum_config_version: CURRICULUM_VERSION,
            question_domain: L.domain, domain_size: domain(levelId, config).length, level_config: { ...JSON.parse(JSON.stringify(config)), feedback_ms: { ...L.feedback } },
            target_duration_ms: targetMs, started_at: null, started_at_ms: null, finished_at: null, finished_at_ms: null,
            actual_duration_ms: null, time_zone: timeZone, session_status: 'in_progress', end_reason: null,
            classification, eligible_for_analysis: classification === 'official_practice', review_status: 'pending',
            parent_notes: '', questions_presented: 0, questions_completed: 0, interruptions: [], questions: [],
        };
        const go = s => { state = s; onChange(s); };
        const later = (f, ms) => { const mine = ++token; timer = schedule(() => { if (mine === token)
            f(); }, ms); };
        const stop = () => { token++; cancel(timer); };
        function present() { pending = deal(); q = null; go('presenting'); }
        /* Called by the UI once the question is on screen: this moment starts the clock. */
        function activate(t = now()) {
            if (state !== 'presenting')
                return false;
            if (!rec.questions.length) {
                t0 = t;
                rec.started_at_ms = wall(t);
                rec.started_at = new Date(wall(t)).toISOString();
            }
            qStart = enabledAt = t;
            const { round, choices, ...e } = pending;
            q = { sequence: rec.questions.length + 1, round, ...e, choices, presented_at_ms: wall(t), attempts: [], completed: false,
                first_attempt_correct: null, response_time_ms: null, completed_at_ms: null, completion_time_ms: null, interrupted: false, ...(e.expression_type === 'group_to_numeral' ? { touches: [] } : {}) };
            rec.questions.push(q);
            rec.questions_presented = rec.questions.length;
            go('question_active');
            return true;
        }
        function answer(value, t = now()) {
            if (state !== 'question_active' || !q.choices.includes(value))
                return false;
            t = Math.max(t, enabledAt);
            const latency = Math.round(t - qStart), correct = value === q.correct_answer;
            q.attempts.push({ attempt_number: q.attempts.length + 1, selected_answer: value, correct,
                latency_ms: latency, active_response_ms: Math.round(t - enabledAt), answered_at_ms: q.presented_at_ms + latency });
            if (q.attempts.length === 1) {
                q.first_attempt_correct = correct;
                q.response_time_ms = latency;
            }
            if (!correct) {
                go('incorrect_feedback');
                later(() => { enabledAt = now(); go('question_active'); }, L.feedback.incorrect);
                return true;
            }
            q.completed = true;
            q.completed_at_ms = q.presented_at_ms + latency;
            q.completion_time_ms = latency;
            rec.questions_completed++;
            const elapsed = t - t0;
            progress = Math.max(progress, Math.min(1, elapsed / targetMs));
            ending = elapsed >= targetMs;
            if (ending)
                close(t, 'completed', 'target_reached');
            go('correct_feedback');
            later(() => ending ? go('finished') : present(), L.feedback.correct);
            return true;
        }
        /* Counting by touch: which object, during which attempt, how long after the question appeared. */
        function touch(object, t = now()) {
            if (state !== 'question_active' || !q.touches || !(object >= 0 && object < q.quantity) || q.touches.length >= 100)
                return false;
            q.touches.push({ object, attempt_number: q.attempts.length + 1, at_ms: Math.max(0, Math.round(t - qStart)) });
            return true;
        }
        function close(t, status, reason) {
            rec.finished_at_ms = wall(t);
            rec.finished_at = new Date(wall(t)).toISOString();
            rec.actual_duration_ms = Math.round(t - t0);
            rec.session_status = status;
            rec.end_reason = reason;
            if (hiddenAt !== null)
                shown(t);
        }
        function finish(t = now()) {
            if (state === 'finished' || state === 'ready' || !rec.questions.length)
                return false;
            stop();
            if (!ending)
                close(t, 'ended_early', 'manual_finish');
            go('finished');
            return true;
        }
        function hidden(t = now()) { if (hiddenAt === null && rec.questions.length && !['finished', 'ready'].includes(state)) {
            hiddenAt = t;
            if (q)
                q.interrupted = true;
        } }
        function shown(t = now()) {
            var _a;
            if (hiddenAt === null)
                return;
            rec.interruptions.push({ hidden_at_ms: wall(hiddenAt), duration_ms: Math.round(t - hiddenAt), question_sequence: (_a = q === null || q === void 0 ? void 0 : q.sequence) !== null && _a !== void 0 ? _a : null });
            hiddenAt = null;
        }
        return {
            record: rec, start() { if (state !== 'ready')
                return false; present(); return true; },
            activate, answer, touch, finish, hidden, shown,
            get state() { return state; }, get question() { return q || pending; }, get progress() { return progress; },
            destroy: stop,
        };
    }
    /* A session cut off by a reload or crash: keep what was recorded, end it at the last recorded event. */
    function recoverDraft(rec) {
        var _a;
        if (!((_a = rec === null || rec === void 0 ? void 0 : rec.questions) === null || _a === void 0 ? void 0 : _a.length) || rec.session_status !== 'in_progress')
            return rec;
        const last = Math.max(...flatMap(rec.questions, x => [x.presented_at_ms, ...x.attempts.map(a => a.answered_at_ms)]));
        return { ...rec, finished_at_ms: last, finished_at: new Date(last).toISOString(), actual_duration_ms: last - rec.started_at_ms,
            session_status: 'interrupted', end_reason: 'interrupted' };
    }
    /* ---------- Classification of sessions ---------- */
    const CLASSES = { official_practice: 'Official practice', synthetic_test: 'Software test',
        mixed_or_contaminated: 'Mixed or contaminated', other_excluded: 'Other excluded' };
    const isOfficial = r => r.classification === 'official_practice';
    /* ---------- Validation and import ---------- */
    const int = n => Number.isInteger(n);
    function validate(r) {
        var _a, _b, _c, _d, _e, _f;
        const e = [], need = (ok, msg) => { if (!ok)
            e.push(msg); return ok; };
        if (!r || typeof r !== 'object' || Array.isArray(r))
            return ['Not a session record.'];
        if (r.record_type !== 'arithmetic_session')
            return [`Unsupported record type: ${JSON.stringify((_a = r.record_type) !== null && _a !== void 0 ? _a : null)}.`];
        if (!READABLE.includes(r.schema_version))
            return [`Unsupported schema version: ${JSON.stringify((_b = r.schema_version) !== null && _b !== void 0 ? _b : null)} (this app reads ${READABLE.join(' and ')}).`];
        need(typeof r.session_id === 'string' && /^[A-Za-z0-9_-]{8,80}$/.test(r.session_id), 'Missing or invalid session_id.');
        need(r.profile_id === undefined ? r.schema_version === '2.0' : hasOwn(PROFILES, (_c = r.profile_id) !== null && _c !== void 0 ? _c : ''), 'Missing or unknown profile_id.');
        need(LEVELS.some(l => l.id === r.level_id), 'Missing or unknown level_id.');
        need(hasOwn(CLASSES, (_d = r.classification) !== null && _d !== void 0 ? _d : ''), `Invalid session classification: ${JSON.stringify((_e = r.classification) !== null && _e !== void 0 ? _e : null)}.`);
        need(['completed', 'ended_early', 'interrupted'].includes(r.session_status), 'Missing or invalid session_status.');
        need(['target_reached', 'manual_finish', 'interrupted'].includes(r.end_reason), 'Missing or invalid end_reason.');
        for (const k of ['target_duration_ms', 'started_at_ms', 'finished_at_ms', 'actual_duration_ms'])
            need(int(r[k]) && r[k] >= 0, `Missing or invalid ${k}.`);
        need(typeof r.started_at === 'string' && Math.abs(Date.parse(r.started_at) - r.started_at_ms) < 1000, 'started_at does not match started_at_ms.');
        if (r.finished_at_ms < r.started_at_ms)
            e.push('Session finishes before it starts.');
        need(typeof ((_f = r.parent_notes) !== null && _f !== void 0 ? _f : '') === 'string', 'parent_notes must be text.');
        need(r.interruptions === undefined || Array.isArray(r.interruptions), 'interruptions must be a list.');
        if (!need(Array.isArray(r.questions) && r.questions.length > 0, 'Missing questions.'))
            return e;
        const seqs = new Set();
        r.questions.forEach((q, i) => {
            var _a, _b, _c;
            const w = `Question ${(_a = q === null || q === void 0 ? void 0 : q.sequence) !== null && _a !== void 0 ? _a : i + 1}: `;
            if (!q || typeof q !== 'object')
                return e.push(w + 'not a record.');
            if (!int(q.sequence) || q.sequence < 1)
                e.push(w + 'invalid sequence number.');
            if (seqs.has(q.sequence))
                e.push(w + 'duplicate sequence number.');
            seqs.add(q.sequence);
            if (!int(q.round) || q.round < 1)
                e.push(w + 'invalid round.');
            if (q.operation === 'counting') {
                if (!['group_to_numeral', 'numeral_to_group'].includes(q.expression_type) || !hasOwn(ARRANGEMENTS, (_b = q.arrangement) !== null && _b !== void 0 ? _b : '') || !int(q.quantity) || q.quantity < 1 || q.quantity > 10)
                    return e.push(w + 'unknown counting question.');
                const ref = MAKE[formatOf(q)](q.quantity, q.arrangement);
                if (q.correct_answer !== q.quantity)
                    e.push(w + 'correct answer does not match the quantity.');
                if (q.expression_id !== ref.expression_id || q.fact_family_id !== ref.fact_family_id)
                    e.push(w + 'identifiers do not match the question.');
                if (q.touches !== undefined && !(Array.isArray(q.touches) && q.touches.every(x => x && int(x.object) && x.object >= 0 && x.object < q.quantity && int(x.at_ms) && x.at_ms >= 0 && int(x.attempt_number))))
                    e.push(w + 'invalid touch record.');
                const want = q.expression_type === 'group_to_numeral' ? [q.quantity] : q.choices;
                if (!Array.isArray((_c = q.layout) === null || _c === void 0 ? void 0 : _c.groups) || !Array.isArray(want) || q.layout.groups.length !== want.length || !q.layout.groups.every((g, j) => (g === null || g === void 0 ? void 0 : g.quantity) === want[j] && Array.isArray(g.points) && g.points.length === want[j]))
                    e.push(w + 'drawing does not match the choices.');
            }
            else {
                if (![q.operand_1, q.operand_2, q.result, q.correct_answer].every(int))
                    return e.push(w + 'missing operands or answer.');
                if (!['addition', 'subtraction'].includes(q.operation) || !['result_unknown', 'missing_operand_2'].includes(q.expression_type))
                    return e.push(w + 'unknown operation or expression type.');
                const sum = q.operation === 'addition' ? q.operand_1 + q.operand_2 : q.operand_1 - q.operand_2;
                if (q.result !== sum || q.correct_answer !== (q.expression_type === 'missing_operand_2' ? q.operand_2 : q.result))
                    e.push(w + 'correct answer does not match the expression.');
                const parts = q.operation === 'addition' ? [q.operand_1, q.operand_2] : [q.operand_2, q.result];
                const ref = MAKE[formatOf(q)](...parts);
                if (q.expression_id !== ref.expression_id || q.fact_family_id !== ref.fact_family_id)
                    e.push(w + 'identifiers do not match the expression.');
            }
            if (!Array.isArray(q.choices) || q.choices.length !== 3 || !q.choices.every(int) || new Set(q.choices).size !== 3 || !q.choices.includes(q.correct_answer))
                return e.push(w + 'invalid answer choices.');
            if (!int(q.presented_at_ms))
                e.push(w + 'missing presentation time.');
            if (!Array.isArray(q.attempts))
                return e.push(w + 'missing attempts list.');
            let prev = -1, done = false;
            q.attempts.forEach((a, j) => {
                const v = `${w}attempt ${j + 1} `;
                if (!a || a.attempt_number !== j + 1)
                    e.push(v + 'is out of order.');
                if (!a)
                    return;
                if (done)
                    e.push(v + 'comes after a correct answer.');
                if (!q.choices.includes(a.selected_answer))
                    e.push(v + 'selected an answer that was not offered.');
                if (a.correct !== (a.selected_answer === q.correct_answer))
                    e.push(v + 'has an inconsistent correct flag.');
                if (!int(a.latency_ms) || a.latency_ms < 0 || !int(a.active_response_ms) || a.active_response_ms < 0 || a.active_response_ms > a.latency_ms)
                    e.push(v + 'has an impossible response time.');
                if (a.latency_ms <= prev)
                    e.push(v + 'has times out of order.');
                if (!int(a.answered_at_ms) || a.answered_at_ms < q.presented_at_ms)
                    e.push(v + 'was answered before the question appeared.');
                prev = a.latency_ms;
                done = done || a.correct === true;
            });
            const first = q.attempts[0];
            if (q.completed !== done)
                e.push(w + 'completion status does not match its attempts.');
            if (q.first_attempt_correct !== (first ? first.correct : null))
                e.push(w + 'first-attempt correctness does not match its attempts.');
            if (q.response_time_ms !== (first ? first.latency_ms : null))
                e.push(w + 'first-response time does not match its attempts.');
            if (q.completion_time_ms !== (done ? prev : null) || (q.completed_at_ms === null) === done)
                e.push(w + 'completion time does not match its attempts.');
        });
        if (r.questions_presented !== r.questions.length)
            e.push('questions_presented does not match the questions list.');
        if (r.questions_completed !== r.questions.filter(q => q === null || q === void 0 ? void 0 : q.completed).length)
            e.push('questions_completed does not match the questions list.');
        return e;
    }
    /* Content comparison ignores the parent's annotations, which may change after a session. */
    const ANNOTATIONS = ['profile_id', 'classification', 'eligible_for_analysis', 'parent_notes', 'review_status', 'updated_at_ms'];
    const canon = v => {
        var _a;
        return Array.isArray(v) ? '[' + v.map(canon).join() + ']'
            : v && typeof v === 'object' ? '{' + Object.keys(v).sort().map(k => JSON.stringify(k) + ':' + canon(v[k])).join() + '}' : (_a = JSON.stringify(v)) !== null && _a !== void 0 ? _a : 'null';
    };
    const sameContent = (a, b) => { const s = r => canon(fromEntries(Object.entries(r).filter(([k]) => !ANNOTATIONS.includes(k)))); return s(a) === s(b); };
    function planImport(raw, existing) {
        let data;
        try {
            data = JSON.parse(raw);
        }
        catch (x) {
            return { error: 'This is not valid JSON: ' + x.message };
        }
        const list = Array.isArray(data) ? data : (data === null || data === void 0 ? void 0 : data.record_type) === 'arithmetic_database' ? data.sessions : [data];
        if ((data === null || data === void 0 ? void 0 : data.record_type) === 'arithmetic_database' && !READABLE.includes(data.schema_version))
            return { error: `Unsupported database schema version: ${data.schema_version}.` };
        if (!Array.isArray(list))
            return { error: 'No sessions found in this file.' };
        const plan = { fresh: [], duplicates: [], conflicts: [], invalid: [], settings: (data === null || data === void 0 ? void 0 : data.settings) || null }, batch = new Map();
        list.forEach((r, i) => {
            const errs = validate(r), id = (r === null || r === void 0 ? void 0 : r.session_id) || `Record ${i + 1}`;
            if (errs.length)
                return plan.invalid.push({ id, errors: errs });
            const old = existing.get(r.session_id) || batch.get(r.session_id);
            if (old)
                return (sameContent(old, r) ? plan.duplicates : plan.conflicts).push({ id });
            const clean = { ...r, profile_id: profileOf(r), eligible_for_analysis: isOfficial(r) };
            batch.set(r.session_id, clean);
            plan.fresh.push(clean);
        });
        return plan;
    }
    /* ---------- Analytics: always derived from raw records ---------- */
    const THRESHOLDS = { minObservations: 5, minSessions: 3, unreliableBelow: 70, developingBelow: 90, effortfulAbove: 4, fluentAt: 2 };
    function quantile(sorted, p) {
        if (!sorted.length)
            return null;
        const i = (sorted.length - 1) * p, lo = Math.floor(i);
        return sorted[lo] + (sorted[Math.min(lo + 1, sorted.length - 1)] - sorted[lo]) * (i - lo);
    }
    const flatten = recs => flatMap(recs, r => r.questions.map(q => ({ ...q, session_id: r.session_id, started_at_ms: r.started_at_ms, level_id: r.level_id })));
    function summarise(qs) {
        const tried = qs.filter(q => q.attempts.length), right = tried.filter(q => q.first_attempt_correct);
        const t = right.map(q => q.response_time_ms).sort((a, b) => a - b);
        return { presented: qs.length, observations: tried.length, unanswered: qs.length - tried.length,
            completed: qs.filter(q => q.completed).length, correct: right.length, accuracy: tried.length ? right.length / tried.length : null,
            median: quantile(t, .5), q1: quantile(t, .25), q3: quantile(t, .75), sessions: new Set(tried.map(q => q.session_id)).size,
            expressions: new Set(qs.map(q => q.expression_id)).size };
    }
    const STATUS = [
        { key: 'insufficient', label: 'Not enough evidence yet' }, { key: 'unreliable', label: 'Unreliable first answers' },
        { key: 'developing', label: 'Accuracy developing' }, { key: 'effortful', label: 'Accurate, not yet fluent' },
        { key: 'fluency', label: 'Accurate, fluency developing' }, { key: 'strong', label: 'Consistently accurate and quick' }
    ];
    const pct = x => x === null ? '–' : (Math.round(x * 1000) / 10) + '%';
    const sec = ms => ms === null ? '–' : (ms / 1000).toFixed(1) + ' s';
    /* Counting is judged on accuracy alone: careful counting should never look like a weakness. */
    function classify(s, t, speed = true) {
        if (s.observations < t.minObservations || s.sessions < t.minSessions)
            return { level: 0,
                reason: `${s.observations} of the ${t.minObservations} answers and ${s.sessions} of the ${t.minSessions} sessions needed before classifying.` };
        const a = s.accuracy * 100, m = s.median === null ? Infinity : s.median / 1000, acc = `First-attempt accuracy is ${pct(s.accuracy)}`;
        if (a < t.unreliableBelow)
            return { level: 1, reason: `${acc}, below ${t.unreliableBelow}%.${speed ? ' Speed is not considered until accuracy is established.' : ''}` };
        if (a < t.developingBelow)
            return { level: 2, reason: `${acc}, between ${t.unreliableBelow}% and ${t.developingBelow}%.${speed ? ' Speed is not considered until accuracy is established.' : ''}` };
        if (!speed)
            return { level: 5, label: 'Consistently accurate', reason: `${acc}, at or above ${t.developingBelow}%. Speed is not rated in counting levels.` };
        const time = `the median correct first answer takes ${sec(s.median)}`;
        if (m > t.effortfulAbove)
            return { level: 3, reason: `${acc}, and ${time}, over ${t.effortfulAbove} s.` };
        if (m > t.fluentAt)
            return { level: 4, reason: `${acc}, and ${time}, between ${t.fluentAt} and ${t.effortfulAbove} s.` };
        return { level: 5, reason: `${acc}, and ${time}, at or under ${t.fluentAt} s.` };
    }
    /* Did the child touch objects before the first answer, and did that touch each object? */
    function touching(q) {
        if (!q.touches)
            return null;
        const first = q.touches.filter(x => x.attempt_number === 1);
        return { any: first.length > 0, each: new Set(first.map(x => x.object)).size === q.quantity, once: first.length === q.quantity && new Set(first.map(x => x.object)).size === q.quantity };
    }
    /* ---------- CSV: three tables joined by session_id and sequence ---------- */
    const cell = v => {
        if (v === null || v === undefined)
            return '';
        v = Array.isArray(v) ? v.join('|') : String(v);
        if (/^[=+@]/.test(v))
            v = "'" + v;
        return /[",\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
    };
    const table = (cols, rows) => [cols.join(), ...rows.map(r => cols.map(c => cell(r[c])).join())].join('\r\n') + '\r\n';
    const byStart = recs => [...recs].sort((a, b) => a.started_at_ms - b.started_at_ms);
    const SESSION_COLS = ['session_id', 'profile_id', 'record_type', 'schema_version', 'game_version', 'level_id', 'level_number', 'level_name', 'curriculum_config_version',
        'question_domain', 'domain_size', 'formats', 'target_duration_ms', 'started_at', 'started_at_ms', 'finished_at', 'finished_at_ms', 'actual_duration_ms', 'time_zone',
        'session_status', 'end_reason', 'classification', 'eligible_for_analysis', 'review_status', 'questions_presented', 'questions_completed', 'interruption_count', 'parent_notes'];
    const QUESTION_COLS = ['session_id', 'sequence', 'round', 'expression_id', 'fact_family_id', 'operation', 'expression_type', 'operand_1', 'operand_2', 'result', 'quantity', 'arrangement', 'object', 'touch_count',
        'correct_answer', 'choice_1', 'choice_2', 'choice_3', 'presented_at_ms', 'attempt_count', 'completed', 'first_attempt_correct', 'response_time_ms', 'completed_at_ms', 'completion_time_ms', 'interrupted'];
    const ATTEMPT_COLS = ['session_id', 'sequence', 'attempt_number', 'selected_answer', 'correct', 'latency_ms', 'active_response_ms', 'answered_at_ms'];
    const csv = {
        sessions: recs => table(SESSION_COLS, byStart(recs).map(r => { var _a, _b, _c; return ({ ...r, profile_id: profileOf(r), formats: (_a = r.level_config) === null || _a === void 0 ? void 0 : _a.formats, interruption_count: (_c = (_b = r.interruptions) === null || _b === void 0 ? void 0 : _b.length) !== null && _c !== void 0 ? _c : 0 }); })),
        questions: recs => table(QUESTION_COLS, flatMap(byStart(recs), r => r.questions.map(q => {
            var _a, _b;
            return ({ ...q, session_id: r.session_id, attempt_count: q.attempts.length, object: (_a = q.layout) === null || _a === void 0 ? void 0 : _a.object, touch_count: (_b = q.touches) === null || _b === void 0 ? void 0 : _b.length,
                choice_1: q.choices[0], choice_2: q.choices[1], choice_3: q.choices[2] });
        }))),
        attempts: recs => table(ATTEMPT_COLS, flatMap(byStart(recs), r => flatMap(r.questions, q => q.attempts.map(a => ({ ...a, session_id: r.session_id, sequence: q.sequence }))))),
    };
    /* ---------- Demonstration data ----------
       Made by the real engine with a simulated learner. Never stored; record_type keeps it out of imports. */
    function demoSessions(settings, profile = 'learner1') {
        const kid = profile === 'learner2', lv = kid ? 'N3' : 'L1';
        let s = 20261;
        const rng = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
        const out = [], day = 864e5, noon = new Date();
        noon.setHours(8, 40, 0, 0);
        for (let i = 0; i < 16; i++) {
            let t = 0;
            const jobs = [], base = noon.getTime() - (27 - Math.round(i * 1.75)) * day, skill = i / 15;
            const S = createSession({ levelId: lv, profile, config: levelConfig(lv, settings), targetMs: level(lv).standardMs, classification: i === 6 ? 'mixed_or_contaminated' : 'official_practice',
                now: () => t, epoch: () => base, rng, schedule: (f, ms) => jobs.push([t + ms, f]), cancel() { }, id: `demo-${profile}-` + String(i + 1).padStart(2, '0') });
            S.start();
            while (S.state !== 'finished') {
                if (S.state === 'presenting') {
                    t += 16;
                    S.activate();
                }
                else if (S.state === 'question_active') {
                    const q = S.question;
                    if (kid) {
                        const hard = (q.quantity - 1) / 4 * (q.arrangement === 'scattered' ? 1 : q.arrangement === 'line' ? .75 : .45) + (q.touches ? 0 : .1);
                        if (q.touches && q.quantity > 2 && rng() < .3 + .5 * hard)
                            for (let o = 0; o < q.quantity; o++) {
                                t += 450 + 350 * rng();
                                if (rng() < .95)
                                    S.touch(o);
                            }
                        t += 1500 + 2500 * rng();
                        const near = q.choices.filter(c => c !== q.quantity).sort((a, b) => Math.abs(a - q.quantity) - Math.abs(b - q.quantity));
                        S.answer(rng() < .98 - .5 * hard * (1.1 - .8 * skill) ? q.quantity : near[rng() < .8 ? 0 : 1]);
                        continue;
                    }
                    const hard = (q.correct_answer - 2) / 8 - (q.operand_1 === q.operand_2 ? .35 : 0) + (q.operand_1 < q.operand_2 ? .12 : 0);
                    t += Math.max(650, (1300 + 6800 * Math.max(0, hard) * (1.15 - .75 * skill)) * (.7 + .7 * rng()));
                    const ok = q.attempts.length ? rng() < .7 : rng() < .99 - .22 * Math.max(0, hard) * (1.1 - .75 * skill);
                    S.answer(ok ? q.correct_answer : q.choices.filter(c => c !== q.correct_answer)[rng() < .5 ? 0 : 1]);
                }
                else {
                    const j = jobs.shift();
                    t = Math.max(t, j[0]);
                    j[1]();
                }
            }
            S.record.record_type = 'demonstration_session';
            S.record.review_status = 'reviewed';
            S.record.parent_notes = i === 6 ? 'Simulated: a sibling answered some questions.' : i === 11 ? (kid ? 'Simulated: counted aloud while touching.' : 'Simulated: counted on fingers for 5 + 4.') : '';
            out.push(S.record);
        }
        return out;
    }
    return { PROFILES, profileOf, ARRANGEMENTS, arrange, touching, SCHEMA_VERSION, GAME_VERSION, CURRICULUM_VERSION, FEEDBACK, LEVELS, FORMAT_NAMES, CLASSES, THRESHOLDS, STATUS, MAKE,
        level, levelConfig, domain, shuffle, eligibleDistractors, makeDealer, createSession, recoverDraft, isOfficial, validate, sameContent, planImport,
        flatten, summarise, classify, quantile, csv, demoSessions, text, fullText, formatOf, familyOf, pct, sec };
})();
/* Local-only repository adapter. Records and private names never leave this browser. */
const Store = (() => {
    const storage = PlatformStorage.create('localStorage', 'arithmetic', 2);
    const listeners = new Set();
    let localOk = true;
    /* Safari allows about 5 MB for the whole site and counts two bytes per character. There is no way to ask for the real limit. */
    const SPACE = 2500000, NEARLY_FULL = 70;
    let percent = null;
    const measure = () => { try {
        let n = 0;
        for (let i = 0; i < localStorage.length; i++) {
            const k = localStorage.key(i);
            n += k.length + localStorage.getItem(k).length;
        }
        return Math.min(100, Math.ceil(n / SPACE * 100));
    }
    catch (_a) {
        return 0;
    } };
    const used = () => percent === null ? (percent = measure()) : percent;
    const read = k => { const r = storage.read(k); if (!r.ok)
        localOk = false; return r.ok ? r.value : null; };
    const write = (k, v) => { if (k !== 'draft')
        percent = null; const r = v === null ? storage.remove(k) : storage.write(k, v); if (!r.ok)
        localOk = false; return r.ok; };
    const plain = v => JSON.parse(JSON.stringify(v));
    const merge = s => {
        var _a, _b;
        return ({ sound: (s === null || s === void 0 ? void 0 : s.sound) !== false, thresholds: { ...Core.THRESHOLDS, ...s === null || s === void 0 ? void 0 : s.thresholds }, levels: (s === null || s === void 0 ? void 0 : s.levels) || {}, profiles: {
                learner1: { level: 'L1', targetMs: 120000, name: 'Learner 1', ...(_a = s === null || s === void 0 ? void 0 : s.profiles) === null || _a === void 0 ? void 0 : _a.learner1 },
                learner2: { level: 'N1', targetMs: 60000, name: 'Learner 2', ...(_b = s === null || s === void 0 ? void 0 : s.profiles) === null || _b === void 0 ? void 0 : _b.learner2 }
            } });
    };
    /* Another tab, or a page Safari kept for the Back button, may have saved since this page read the records.
       Every save leaves a new revision mark, so an older page can tell that it must read them again before it writes. */
    const mark = () => { const r = storage.read('revision'); return r.ok ? r.value : null; };
    let revision = mark(); // read before the sessions, so a save in between is noticed later
    const usable = list => Array.isArray(list) ? list.filter(r => !Core.validate(r).length).map(r => [r.session_id, r]) : [];
    const records = new Map(usable(read('sessions')));
    const unsaved = new Set(); // sessions held only here because a save failed
    let settings = merge(read('settings')), settingsSaved = true;
    const emit = () => listeners.forEach(f => f());
    const save = () => {
        if (!write('sessions', [...records.values()]))
            return false;
        unsaved.clear();
        const next = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
        if (storage.write('revision', next).ok)
            revision = next;
        return true;
    };
    /* Take in what other pages saved. Returns true if anything changed. */
    const refresh = () => {
        let changed = false;
        const s = settingsSaved ? storage.read('settings') : null;
        if (s && s.ok && s.value !== null) {
            const next = merge(s.value);
            if (JSON.stringify(next) !== JSON.stringify(settings)) {
                settings = next;
                changed = true;
            }
        }
        const latest = mark();
        if (latest !== null && latest !== revision) {
            const r = storage.read('sessions');
            if (r.ok && Array.isArray(r.value)) {
                const mine = [...unsaved].map(id => [id, records.get(id)]);
                records.clear();
                usable(r.value).concat(mine).forEach(([id, rec]) => records.set(id, rec));
                revision = latest;
                percent = null;
                changed = true;
            }
        }
        return changed;
    };
    /* Change many records with one save, because each save rewrites every session. If it fails, everything goes back as it was. */
    const saveTogether = change => {
        refresh();
        const before = [...records], wasOk = localOk;
        change();
        if (save()) {
            emit();
            return true;
        }
        records.clear();
        before.forEach(([id, r]) => records.set(id, r));
        localOk = wasOk;
        return false;
    };
    const probe = write('probe', 1);
    if (probe)
        write('probe', null);
    return {
        connect: emit, sync: emit, on: f => listeners.add(f), sessions: () => new Map(records), get settings() { return settings; }, phase: 'local', waiting: 0,
        refresh() { if (refresh())
            emit(); },
        put(rec) { refresh(); records.set(rec.session_id, plain(rec)); const ok = save(); if (!ok)
            unsaved.add(rec.session_id); emit(); return ok; },
        annotate(id, change) { refresh(); const old = records.get(id); if (!old)
            return; const rec = { ...old, ...change, updated_at_ms: Date.now() }; rec.eligible_for_analysis = Core.isOfficial(rec); this.put(rec); },
        async remove(id) { refresh(); const old = records.get(id); records.delete(id); if (!save()) {
            if (old)
                records.set(id, old);
            throw Error('Storage could not be updated.');
        } emit(); },
        addAll(list) { return !list.length || saveTogether(() => list.forEach(r => records.set(r.session_id, plain(r)))); },
        removeAll() { return saveTogether(() => records.clear()); },
        set(change) { refresh(); settings = merge({ ...settings, ...change }); settingsSaved = write('settings', settings); emit(); },
        setProfile(id, change) { refresh(); this.set({ profiles: { ...settings.profiles, [id]: { ...settings.profiles[id], ...change } } }); },
        draft: rec => write('draft', rec), readDraft: () => read('draft'),
        used,
        /* Roughly how many more sessions fit, judged by the size of the ones already saved. */
        room() { const list = [...records.values()].slice(-20); if (!list.length)
            return null; return Math.max(0, Math.floor(SPACE * (100 - used()) / 100 / (JSON.stringify(list).length / list.length))); },
        status() { return localOk && used() >= NEARLY_FULL ? { ok: false, short: 'Storage nearly full — export now', long: 'Safari’s space for this site is nearly full, and new sessions will not be saved once it runs out. Export everything now and keep the file somewhere safe.' } : localOk ? { ok: true, short: 'Saved on this device', long: 'Records and settings are kept in this browser only. Clearing Safari website data can erase them. Export regularly.' } : { ok: false, short: 'Storage problem — export now', long: 'Browser storage could not be read or written. New records may exist only while this page is open. Export before closing.' }; }
    };
})();
/* ============================================================================
   APP: child screens, then the parent dashboard.
   ========================================================================== */
// Keep this a function, not a bare block: in iOS 12 Safari, functions declared in a top-level block cannot see its variables.
(function () {
    const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
    const esc = v => String(v !== null && v !== void 0 ? v : '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
    const { pct, sec } = Core, KIDS = Core.PROFILES;
    const nameOf = k => Store.settings.profiles[k].name || KIDS[k].name;
    const names = () => Object.entries(KIDS).map(([k, p]) => [k, { ...p, name: nameOf(k) }]);
    const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
    const ui = { player: null, child: 'learner1', screen: 'start', tab: 'practice', test: false, last: null, level: null, window: 'all', mode: 'class', cross: false, pick: null, filter: 'all', open: null, demo: false };
    function show(screen) {
        ui.screen = screen;
        for (const id of ['start', 'play', 'done', 'parent'])
            $('#' + id).hidden = id !== screen;
        resizePlay();
        if (screen === 'start')
            startLabel();
        if (screen === 'parent') {
            render();
            scrollTo(0, 0);
        }
    }
    /* ---------- Child: start ---------- */
    const cols = ['#ff8a5c', '#ffb71f', '#25a99b', '#3346d3', '#e86fa0'];
    $('#stairs').innerHTML = Array.from({ length: 10 }, (_, c) => Array.from({ length: 10 }, (_, r) => `<rect x="${c * 96 + 24}" y="${1000 - (r + 1) * 96 - 6}" width="88" height="88" rx="22" fill="${r <= c ? cols[c % 5] : '#fff'}" ${r <= c ? '' : 'opacity=".55"'}/>`).join('')).join('');
    const minutes = ms => ms < 60000 ? `${ms / 1000} s` : `${ms / 60000} min`;
    const KEYS = { learner1: ['#3346d3', '#22309c'], learner2: ['#b0327a', '#7c1f54'] }; // button color and its edge
    function startLabel() {
        $('#who').innerHTML = names().map(([k, p]) => `<button data-act="player" data-v="${k}" style="--k:${KEYS[k][0]};--ks:${KEYS[k][1]}">${esc(p.name)}</button>`).join('');
        const p = ui.player, s = p && Store.settings.profiles[p], el = $('#setup'), go = $('#go');
        $('#hi').textContent = p ? `Hi, ${nameOf(p)}!` : 'Who’s playing?';
        $('#who').hidden = !!p;
        go.hidden = $('#swap').hidden = !p;
        el.hidden = !p && !ui.test;
        el.classList.toggle('test', ui.test);
        if (!p) {
            el.textContent = 'Software test';
            return;
        }
        go.style.setProperty('--k', KEYS[p][0]);
        go.style.setProperty('--ks', KEYS[p][1]);
        $('#swap').textContent = `Not ${nameOf(p)}?`;
        el.textContent = (ui.test ? 'Software test · ' : '') + `Level ${Core.level(s.level).number} · ${minutes(ui.test ? ui.testMs || 30000 : s.targetMs)}`;
    }
    $('#go').onclick = begin;
    /* ---------- Child: practice ---------- */
    let S = null, shownQ = null, disarm = 0, keyFocus = -1;
    const btns = Array.from({ length: 3 }, (_, i) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.disabled = true;
        b.onclick = ev => {
            if (!S)
                return;
            // The event's own time is when the tap happened, even if the page was busy. Same clock as performance.now().
            const now = performance.now(), t = ev.timeStamp > 0 && ev.timeStamp <= now && now - ev.timeStamp < 1000 ? ev.timeStamp : now;
            keyFocus = ev.detail === 0 ? i : -1;
            S.answer(Number(b.dataset.v), t);
        };
        $('#ans').append(b);
        return b;
    });
    const lock = on => btns.forEach(b => b.disabled = on);
    function begin() {
        if (S && S.state !== 'finished')
            return;
        if (!ui.player)
            return;
        const s = Store.settings, me = s.profiles[ui.player], id = me.level;
        S = Core.createSession({ levelId: id, config: Core.levelConfig(id, s), targetMs: ui.test ? ui.testMs || 30000 : me.targetMs,
            profile: ui.player, classification: ui.test ? 'synthetic_test' : 'official_practice', now: () => performance.now(), epoch: () => Date.now(),
            timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || null, onChange: st => step(st, S) });
        shownQ = null;
        keyFocus = -1;
        $('#bar i').style.width = '0';
        disarmStop();
        layout(id, S.record.level_config);
        show('play');
        S.start();
    }
    /* Slot widths depend on the level, never on the question, so nothing moves between questions. */
    function resizePlay() {
        const w = window.innerWidth, h = window.innerHeight, root = document.documentElement.style;
        root.setProperty('--viewport-height', h + 'px');
        const card = $('#card');
        if (!card)
            return;
        const p = w <= 640 ? 14 : 32, a = w <= 640 ? 100 : 150, g = w <= 640 ? 12 : 24, pic = Math.min(340, Math.floor(w * .43));
        const pics = card.classList.contains('pics'), answer = pics ? pic : a, available = Math.max(80, w - 28 - 2 * p - answer - g);
        const u = Number(card.style.getPropertyValue('--u')) || 4.5;
        [['--card-gap', g], ['--eq-size', Math.min(200, h * .4, available / u * .93)], ['--count-width', Math.min(available, (h - 120) * 1.2, 760)], ['--count-size', Math.min(h * .4, w * .22, 280)], ['--picture-width', pic], ['--picture-height', Math.max(44, Math.min(210, (h - 132 - 40) / 3))], ['--answer-height', Math.max(44, Math.min(108, (h - 124 - 40) / 3))], ['--big-size', Math.min(h * .4, a * 1.1, 180)]].forEach(([k, v]) => root.setProperty(k, Math.floor(v) + 'px'));
    }
    function layout(id, config) {
        const L = Core.level(id), card = $('#card');
        $('#eq').style.minWidth = '';
        if (L.counting) {
            card.className = 'count';
            return;
        }
        const two = L.max > 5 && id !== 'L4', m = config.formats.includes('missing_operand');
        $('#play').dataset.w = [L.digits, two ? 2 : 1].join();
        card.style.setProperty('--u', (L.digits * .62 + (two ? 1.24 : .62) + 1.6 + (m ? 1.3 : 0)).toFixed(2));
        // A missing-number question is the widest kind. Keep its width for the others, so the answers do not move.
        if (m && config.formats.length > 1)
            $('#eq').style.minWidth = '4.65em';
    }
    /* Counting pictures. Each object is centered on 0,0 and about 22 units across. */
    const ART = {
        star: '<path d="M0-11 3.2-4 11-3.3 5.2 1.9 6.9 9.5 0 5.5-6.9 9.5-5.2 1.9-11-3.3-3.2-4Z" fill="#ff8a1f" stroke="#ff8a1f" stroke-width="2" stroke-linejoin="round"/>',
        heart: '<path d="M0 9.5C-14 1-11-9.5-5-9.5-2-9.5 0-7 0-5.5 0-7 2-9.5 5-9.5 11-9.5 14 1 0 9.5Z" fill="#e0457b"/>',
        flower: '<g fill="#8a5cd6"><circle cy="-6" r="4.8"/><circle cx="5.7" cy="-1.9" r="4.8"/><circle cx="3.5" cy="4.9" r="4.8"/><circle cx="-3.5" cy="4.9" r="4.8"/><circle cx="-5.7" cy="-1.9" r="4.8"/></g><circle r="3.8" fill="#ffc933"/>',
        balloon: '<path d="M0 6v5" stroke="#211e46" stroke-width="1" stroke-linecap="round"/><path d="M0 7.5-2 9.5h4Z" fill="#c23a2b"/><ellipse cy="-2" rx="8" ry="9.5" fill="#e8513f"/><ellipse cx="-3" cy="-6" rx="1.6" ry="2.6" fill="#fff" opacity=".6"/>',
        fish: '<path d="M5 0 11-6.5V6.5Z" fill="#137f86"/><ellipse cx="-2" rx="9" ry="6.8" fill="#1aa3a8"/><circle cx="-6" cy="-1.5" r="1.5" fill="#fff"/><circle cx="-6.3" cy="-1.5" r=".8" fill="#211e46"/>'
    };
    const picture = (g, object, touch) => `<svg viewBox="0 0 140 100" ${touch ? 'class="field"' : ''} aria-hidden="true">${g.points.map(([x, y], i) => `<g class="ob" data-i="${i}" transform="translate(${x} ${y}) scale(${(g.size / 22).toFixed(3)})"><circle class="halo" r="13.5"/>${ART[object]}${touch ? '<circle class="hit" r="14"/>' : ''}</g>`).join('')}</svg>`;
    $('#eq').addEventListener('PointerEvent' in window ? 'pointerdown' : ('ontouchstart' in window ? 'touchstart' : 'mousedown'), ev => {
        const o = ev.target.closest && ev.target.closest('.field .ob');
        if (!o || !S)
            return;
        const now = performance.now(), t = ev.timeStamp > 0 && ev.timeStamp <= now && now - ev.timeStamp < 1000 ? ev.timeStamp : now;
        if (S.touch(Number(o.getAttribute('data-i')), t)) {
            o.classList.add('lit');
            Store.draft(S.record);
        }
    });
    /* The device's own voice, so nothing is sent anywhere. It is called inside the tap, as browsers require. */
    const WORDS = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
    const canSpeak = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
    function speak(word) { if (!canSpeak || !Store.settings.sound)
        return; try {
        speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(word);
        u.lang = 'en-US';
        u.rate = .9;
        speechSynthesis.speak(u);
    }
    catch ( /* silent is fine */_a) { /* silent is fine */ } }
    function drawCounting(q) {
        const show = q.expression_type === 'numeral_to_group', noun = q.layout.object;
        $('#card').classList.toggle('pics', show);
        $('#ans').classList.toggle('pics', show);
        $('#eq').innerHTML = show ? `<span>${q.quantity}</span>` : picture(q.layout.groups[0], noun, true);
        $('#eq').setAttribute('aria-label', show ? `Find ${q.quantity}` : 'How many? Tap each one to count.');
        $('#big').textContent = q.quantity;
        q.choices.forEach((c, i) => {
            const b = btns[i];
            b.dataset.v = c;
            b.className = '';
            if (show) {
                b.innerHTML = picture(q.layout.groups[i], noun, false);
                b.setAttribute('aria-label', `Group ${i + 1}`);
            }
            else {
                b.textContent = c;
                b.removeAttribute('aria-label');
            }
        });
    }
    function drawQuestion(q) {
        if (q.operation === 'counting')
            return drawCounting(q);
        $('#ans').className = '';
        const [w1, w2] = $('#play').dataset.w.split(','), op = q.operation === 'subtraction' ? '−' : '+', hide = q.expression_type === 'missing_operand_2';
        $('#eq').innerHTML = `<span class="d${w1}">${q.operand_1}</span><span class="op">${op}</span>` +
            (hide ? `<span class="gap">?</span><span class="op">=</span><span class="d2">${q.result}</span>` : `<span class="d${w2}">${q.operand_2}</span><span class="op">=</span>`);
        $('#eq').setAttribute('aria-label', `${q.operand_1} ${op === '+' ? 'plus' : 'minus'} ${hide ? 'what equals ' + q.result : q.operand_2 + ' equals'}`);
        q.choices.forEach((c, i) => { btns[i].textContent = btns[i].dataset.v = c; btns[i].className = ''; btns[i].removeAttribute('aria-label'); });
    }
    /* Runs once the browser has painted, with a fallback for hidden tabs. */
    function afterPaint(f) {
        let done = false;
        const once = () => { if (!done) {
            done = true;
            f();
        } };
        requestAnimationFrame(() => { setTimeout(once, 0); });
        setTimeout(once, 200);
    }
    function step(st, session) {
        var _a;
        if (session !== S)
            return;
        const card = $('#card'), rec = S.record, counts = ((_a = S.question) === null || _a === void 0 ? void 0 : _a.operation) === 'counting';
        card.classList.toggle('good', st === 'correct_feedback');
        card.classList.toggle('bad', st === 'incorrect_feedback');
        card.classList.toggle('count', counts);
        if (!counts)
            card.classList.remove('pics');
        if (counts && st === 'question_active')
            $$('#eq .lit').forEach(o => o.classList.remove('lit'));
        if (counts && st === 'correct_feedback') {
            speak(WORDS[S.question.quantity]);
            $$('#eq .ob').forEach(o => o.classList.add('lit'));
            if (S.question.expression_type === 'numeral_to_group')
                btns.forEach(b => b.classList.toggle('pick-no', Number(b.dataset.v) !== S.question.quantity));
        }
        if (st === 'presenting') {
            lock(true);
            drawQuestion(S.question);
            resizePlay();
            $('#say').textContent = '';
            afterPaint(() => { if (session === S)
                S.activate(); });
        }
        if (st === 'question_active') {
            lock(false);
            if (keyFocus >= 0)
                btns[keyFocus].focus();
        }
        if (st === 'correct_feedback') {
            lock(true);
            $('#bar i').style.width = S.progress * 100 + '%';
            $('#say').textContent = 'Correct';
        }
        if (st === 'incorrect_feedback') {
            lock(true);
            $('#say').textContent = 'Try again';
        }
        if (st === 'finished') {
            lock(true);
            if (Store.put(rec))
                Store.draft(null);
            ui.last = rec.session_id;
            celebrate();
        }
        else if (st !== 'presenting')
            Store.draft(rec);
    }
    function disarmStop() { clearTimeout(disarm); const b = $('#stop'); b.classList.remove('armed'); b.textContent = '✕'; b.setAttribute('aria-label', 'Finish session'); }
    $('#stop').onclick = () => {
        if ($('#stop').classList.contains('armed')) {
            disarmStop();
            return S === null || S === void 0 ? void 0 : S.finish();
        }
        $('#stop').classList.add('armed');
        $('#stop').textContent = 'Tap again to finish';
        $('#stop').setAttribute('aria-label', 'Tap again to finish');
        disarm = setTimeout(disarmStop, 3000);
    };
    document.addEventListener('visibilitychange', () => { if (S) {
        document.hidden ? S.hidden() : S.shown();
        if (S.state === 'question_active')
            Store.draft(S.record);
    } });
    /* ---------- Child: celebration ---------- */
    const star = '<svg viewBox="0 0 100 100"><path d="M50 7c3 0 5 2 6.500 5l10 20.500 22.500 3.200c7 1 9.500 9 4.500 14L77 66l3.900 22.500c1.200 7-6 12-12 8.700L50 86.500 31.100 97.200c-6 3.300-13.200-1.700-12-8.700L23 66 6.500 49.700c-5-5-2.500-13 4.500-14l22.500-3.200L43.500 12c1.500-3 3.500-5 6.500-5Z" fill="#ffb71f" transform="translate(0 -2)"/><path d="M50 12c1 0 2 .8 2.800 2.400L62 34" fill="none" stroke="#ffe08a" stroke-width="5" stroke-linecap="round"/></svg>';
    function celebrate() { $('#didit').textContent = `You did it, ${nameOf(S.record.profile_id)}!`; $('#done .stars').innerHTML = star.repeat(3); show('done'); $('#done h2').focus({ preventScroll: true }); }
    /* ---------- Parent: data in view ---------- */
    let demo = null;
    const records = () => ui.demo ? (demo || (demo = new Map(flatMap(Object.keys(KIDS), k => Core.demoSessions(Store.settings, k)).map(r => [r.session_id, r])))) : Store.sessions();
    const sorted = (who = ui.child) => [...records().values()].filter(r => Core.profileOf(r) === who).sort((a, b) => b.started_at_ms - a.started_at_ms);
    const day = ms => new Date(ms).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    const when = ms => new Date(ms).toLocaleString(undefined, { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
    const WINDOWS = { all: 'All sessions', s5: 'Last 5 sessions', s10: 'Last 10 sessions', d30: 'Last 30 days' };
    const inWindow = recs => {
        const w = ui.window; // recs newest first
        return w === 's5' ? recs.slice(0, 5) : w === 's10' ? recs.slice(0, 10) : w === 'd30' ? recs.filter(r => r.started_at_ms > Date.now() - 30 * 864e5) : recs;
    };
    // iOS 12 has no color-mix(): shade with a translucent colour over the page background.
    const tint = (name, percent) => `rgba(var(--${name}-rgb),${Math.round(percent) / 100})`;
    const heatStyle = l => `--c:var(--h${l})${l === 5 ? ';--t:var(--h5t)' : ''}`;
    const SHORT = ['', 'Low', 'Mixed', 'Slow', 'Closer', 'Quick'];
    /* ---------- Parent: rendering ---------- */
    const kid = () => ({ ...KIDS[ui.child], name: nameOf(ui.child) });
    const lnum = r => Core.level(r.level_id).number; // today's numbering, whatever number the record was saved with
    const TABS = { practice: 'Practice', progress: 'Progress', history: 'History', settings: 'Settings' };
    function status() { const s = Store.status(), el = $('#status'); el.textContent = s.short; el.style.color = s.ok ? '' : 'var(--bad)'; const l = $('#stlong'); if (l)
        l.textContent = s.long; }
    function render() {
        var _a, _b, _c;
        status();
        $('.kids').innerHTML = names().map(([k, p]) => `<button data-act="kid" data-v="${k}" aria-pressed="${k === ui.child}">${esc(p.name)}</button>`).join('');
        $('.kids').hidden = ui.tab === 'settings';
        // Keep the same tab buttons between renders, so a tapped tab never moves or gets replaced under the finger.
        if (!$('nav.tabs').children.length)
            $('nav.tabs').innerHTML = Object.entries(TABS).map(([k, v]) => `<button data-act="tab" data-v="${k}" data-label="${v}">${v}</button>`).join('');
        $$('nav.tabs button').forEach(b => { if (b.getAttribute('data-v') === ui.tab)
            b.setAttribute('aria-current', 'page');
        else
            b.removeAttribute('aria-current'); });
        const active = (_a = document.activeElement) === null || _a === void 0 ? void 0 : _a.id;
        $('#view').innerHTML = (ui.demo ? '<div class="note warn"><b>Demonstration data.</b> <span>Simulated answers, not real ones. Nothing here is saved or exported.</span><button class="btn" data-act="demo">Leave demonstration</button></div>' : '')
            + (ui.tab === 'history' && ui.open ? sessionView() : { practice: practiceView, progress: progressView, history: historyView, settings: settingsView }[ui.tab]());
        if (active && active !== ((_b = document.activeElement) === null || _b === void 0 ? void 0 : _b.id))
            (_c = document.getElementById(active)) === null || _c === void 0 ? void 0 : _c.focus({ preventScroll: true });
        $$('.lv,.seg label').forEach(el => el.classList.toggle('selected', !!el.querySelector('input:checked')));
        if (ui.tab === 'progress')
            charts();
    }
    /* Background saves must not redraw a page someone is typing in. Typed settings are saved as the finger leaves the box,
       so a redraw then would remove whatever is being tapped, and the tap would be lost. */
    let keepView = false;
    Store.on(() => {
        var _a;
        if (ui.screen === 'start')
            return startLabel();
        if (ui.screen !== 'parent')
            return;
        const a = document.activeElement;
        if (keepView || $('#dlg').open || (ui.tab === 'history' && ui.open) || ((_a = a === null || a === void 0 ? void 0 : a.matches) === null || _a === void 0 ? void 0 : _a.call(a, '#view input,#view textarea,#view select')))
            return status();
        render();
    });
    function practiceView() {
        const all = Store.settings, me = all.profiles[ui.child], s = { ...all, level: me.level, targetMs: me.targetMs }, L = Core.level(s.level), waiting = ui.demo ? [] : sorted().filter(r => r.review_status !== 'reviewed'), cfg = Core.levelConfig(s.level, s);
        const len = ui.test ? ui.testMs || 30000 : s.targetMs;
        return `<div class="two"><section><h2>Learning level</h2><p class="mute">You choose when to move. Nothing advances on its own.</p>
  <fieldset class="levels"><legend class="sr">Level</legend>${Core.LEVELS.map((l, i) => {
            var _a;
            return `${l.group === ((_a = Core.LEVELS[i - 1]) === null || _a === void 0 ? void 0 : _a.group) ? '' : `<h3 style="margin:${i ? 14 : 0}px 0 0">${l.group}</h3>`}<label class="lv"><input type="radio" name="level" id="lv${l.number}" value="${l.id}" data-ch="level" ${l.id === s.level ? 'checked' : ''}>
    <b>${l.number}. ${l.name}</b><span class="ex">${l.id === s.level ? plural(Core.domain(l.id, Core.levelConfig(l.id, s)).length, 'question') : l.counting ? '' : l.samples[1]}</span>
    ${l.id === s.level ? `<span class="more">${l.description} ${l.objective}${l.counting ? '' : ` For example ${l.samples.join(', ')}.`}</span>` : ''}</label>`;
        }).join('')}</fieldset></section>
  <section class="panel" style="align-self:start"><h2 style="margin-bottom:14px">Next session</h2>
  ${L.choosable ? `<fieldset class="seg"><legend>Question types</legend>${L.formats.map(f => `<label><input type="checkbox" id="fm-${f}" data-ch="format" value="${f}" ${cfg.formats.includes(f) ? 'checked' : ''}>${Core.FORMAT_NAMES[f]}</label>`).join('')}<p class="small mute">Addition is off to start with: in this level its answer is always 10, so a tap on 10 shows very little.</p></fieldset>` : ''}
  ${L.counting && canSpeak ? `<fieldset class="seg"><legend>Sound</legend><label><input type="checkbox" id="sound" data-ch="sound" ${all.sound ? 'checked' : ''}>Say the number after a right answer</label></fieldset>` : ''}
  <fieldset class="seg"><legend>Record as</legend><label><input type="radio" name="kind" id="k0" data-ch="kind" value="0" ${ui.test ? '' : 'checked'}>Official practice</label><label><input type="radio" name="kind" id="k1" data-ch="kind" value="1" ${ui.test ? 'checked' : ''}>Software test</label></fieldset>
  <fieldset class="seg"><legend>Length</legend>${(ui.test ? [30000, 120000] : [60000, 120000, 180000, 300000]).map(m => `<label><input type="radio" name="len" id="len${m}" data-ch="len" value="${m}" ${m === len ? 'checked' : ''}>${minutes(m)}${m === L.standardMs ? ' (standard)' : ''}</label>`).join('')}</fieldset>
  <button class="btn main" data-act="child" style="width:100%;min-height:54px">Hand over to ${esc(kid().name)}</button>
  <p class="small mute" style="margin:10px 0 0">${ui.test ? 'Tests are saved but never counted in Progress.' : 'The clock starts when the first question appears. To stop early, tap ✕ at the top left, twice.'}</p></section></div>
  ${waiting.length ? `<div class="note" style="margin:24px 0 0"><span>${plural(waiting.length, 'session')} not reviewed yet.</span><button class="link" data-act="open" data-v="${esc(waiting[0].session_id)}">Review ${when(waiting[0].started_at_ms)}</button></div>` : ''}`;
    }
    /* ---------- Parent: progress ---------- */
    function gather() {
        const s = Store.settings, L = Core.level(ui.level || (ui.level = ui.demo ? { learner1: 'L1', learner2: 'N3' }[ui.child] : s.profiles[ui.child].level)), official = sorted().filter(Core.isOfficial);
        const recs = inWindow(official.filter(r => r.level_id === L.id)), dom = Core.domain(L.id, Core.levelConfig(L.id, s)), full = Core.domain(L.id, { formats: L.formats });
        const ids = new Set(full.map(e => e.expression_id));
        const heatRecs = ui.cross ? inWindow(official.filter(r => r.questions.some(q => ids.has(q.expression_id)))) : recs;
        return { s, L, official, recs, dom, full, heatRecs, qs: Core.flatten(recs), hq: Core.flatten(heatRecs).filter(q => ids.has(q.expression_id)) };
    }
    const groupBy = (qs, k) => { const m = new Map(); for (const q of qs)
        (m.get(q[k]) || m.set(q[k], []).get(q[k])).push(q); return m; };
    const judge = (qs, t) => { const s = Core.summarise(qs || []); return { s, c: Core.classify(s, t, !Core.level(ui.level).counting) }; };
    const labelOf = c => c.label || Core.STATUS[c.level].label;
    function progressView() {
        const D = gather(), { s, L, official, recs, dom, full, qs, hq } = D, t = s.thresholds;
        const head = `<div class="row end" style="margin-bottom:18px"><label class="f">Level<select id="plevel" data-ch="plevel">${Core.LEVELS.map(l => `<option value="${l.id}" ${l.id === L.id ? 'selected' : ''}>${l.number}. ${l.name}</option>`).join('')}</select></label>
    <label class="f">Time window<select id="pwin" data-ch="pwin">${Object.entries(WINDOWS).map(([k, v]) => `<option value="${k}" ${k === ui.window ? 'selected' : ''}>${v}</option>`).join('')}</select></label></div>`;
        if (!recs.length && !(ui.cross && hq.length))
            return head + `<section class="panel"><h2>No official Level ${L.number} sessions ${ui.window === 'all' ? 'yet' : 'in this window'}</h2>
    <p>${Store.phase === 'connecting' && !ui.demo ? 'Still loading saved records.' : `After ${esc(kid().name)}’s first official session at this level, this page shows ${L.counting ? 'accuracy for every number and which numbers get mixed up' : 'first-attempt accuracy, response times and a map of every fact'}.`} Software tests and excluded sessions never count here.</p>
    <div class="row"><button class="btn main" data-act="tab" data-v="practice">Set up a session</button>${!ui.cross && official.some(x => x.questions.some(q => full.some(e => e.expression_id === q.expression_id))) ? '<button class="btn" data-act="cross">Show the same questions from other levels</button>' : ''}${ui.demo ? '' : '<button class="btn" data-act="demo">See it with simulated data</button>'}</div></section>`;
        const a = Core.summarise(qs), seen = new Set(qs.map(q => q.expression_id)), covered = dom.filter(e => seen.has(e.expression_id)).length;
        const days = n => new Set(official.filter(r => r.started_at_ms > Date.now() - n * 864e5).map(r => new Date(r.started_at_ms).toDateString())).size;
        const by = groupBy(hq, 'expression_id'), info = new Map(full.map(e => [e.expression_id, judge(by.get(e.expression_id), t)]));
        const list = l => full.filter(e => l.includes(info.get(e.expression_id).c.level));
        const chips = es => es.length ? `<div class="chips">${es.slice(0, 14).map(e => { const x = info.get(e.expression_id).s; return `<button data-act="pick" data-v="${e.expression_id}">${Core.text(e)} <span class="mute small">${pct(x.accuracy)}${L.counting ? '' : ', ' + sec(x.median)}</span></button>`; }).join('')}</div>${es.length > 14 ? `<p class="small mute">and ${es.length - 14} more on the map</p>` : ''}` : '<p class="mute">None right now.</p>';
        const sums = [0, 1, 2, 3, 4, 5].map(l => list([l]).length);
        if (L.counting)
            return head + countingProgress(D, info, { a, covered, days, sums, chips, list });
        return head + `<div class="stackv"><section><div class="figs"><div><b>${recs.length}</b><span>official sessions</span></div><div><b>${pct(a.accuracy)}</b><span>right on the first try</span></div><div><b>${sec(a.median)}</b><span>median time when right first try</span></div><div><b>${covered} of ${dom.length}</b><span>facts seen</span></div><div><b>${days(7)} of 7</b><span>days practiced this week, any level; ${days(30)} of the last 30</span></div></div>
    <p class="small mute" style="margin:8px 0 0">${WINDOWS[ui.window]}, Level ${L.number} only. ${plural(a.presented, 'question')} shown, ${a.observations} answered at least once, ${a.completed} completed (${pct(a.presented ? a.completed / a.presented : null)}), ${a.unanswered} left unanswered.</p></section>
  <section class="heatwrap"><div>${heatmap(D, info)}</div><div class="panel" id="detail">${detail(D, info)}</div></section>
  <section class="two"><div><h3>Accuracy to look at</h3><p class="small mute">Right on the first try less than ${t.developingBelow}% of the time.</p>${chips(list([1, 2]))}</div>
    <div><h3>Accurate, but slow</h3><p class="small mute">At least ${t.developingBelow}% right, with a median over ${t.effortfulAbove} s. Counting or careful checking can both look like this.</p>${chips(list([3]))}</div></section>
  <section class="two"><div><h3>First-attempt accuracy by session</h3><div class="chart" id="c1"></div></div><div><h3>Response time by session</h3><div class="chart" id="c2"></div><p class="small mute">Median of correct first answers; the bar spans the middle half. Lower is quicker.</p></div></section>
  <section class="two"><div><h3>Questions completed per minute</h3><div class="chart" id="c3"></div><p class="small mute">Supplementary only. Retries, feedback time, distraction and harder facts all change it.</p></div>${orient(full, info, t)}</section>
  <section class="panel"><h3>For your decision on moving level</h3><p>${sums[5] + sums[4]} of ${full.length} facts are accurate with developing or quick recall, ${sums[3]} accurate but slow, ${sums[1] + sums[2]} with accuracy still developing, and ${sums[0]} without enough evidence. This rests on ${plural(recs.length, 'session')}. Set it beside what you see: counting, guessing, explaining, and whether ${kid().they} is keen.</p>
    <details><summary>How these numbers are calculated</summary><p>First-attempt accuracy is questions right on the first try divided by questions with at least one answer. Response time uses only questions right on the first try, from the moment the buttons could be tapped to the tap. Quartiles use linear interpolation. Facts are classified by accuracy first and speed second, using the provisional cut-offs in Settings. Those are starting defaults, not validated benchmarks.</p><p>With three choices, a pure guess is right a third of the time, so read small counts lightly. Sessions of different lengths and levels are not equivalent.</p></details></section></div>`;
    }
    /* ---------- Parent: progress for counting levels ---------- */
    function countingProgress(D, info, { a, covered, days, sums, chips, list }) {
        const { L, recs, dom, full, qs, s } = D, t = s.thresholds, tq = qs.filter(q => q.touches && q.attempts.length), yes = tq.filter(q => Core.touching(q).any), no = tq.filter(q => !Core.touching(q).any), each = yes.filter(q => Core.touching(q).once);
        const line = (name, x) => { const v = Core.summarise(x); return `<dt>${name}</dt><dd>${v.observations ? `${v.correct} of ${v.observations} right first try, ${pct(v.accuracy)}` : 'None yet'}</dd>`; };
        return `<div class="stackv"><section><div class="figs"><div><b>${recs.length}</b><span>official sessions</span></div><div><b>${pct(a.accuracy)}</b><span>right on the first try</span></div><div><b>${covered} of ${dom.length}</b><span>question types seen (each number in each arrangement)</span></div><div><b>${tq.length ? pct(yes.length / tq.length) : '–'}</b><span>of “How many?” questions counted by touch</span></div><div><b>${days(7)} of 7</b><span>days practiced this week, any level; ${days(30)} of the last 30</span></div></div>
    <p class="small mute" style="margin:8px 0 0">${WINDOWS[ui.window]}, Level ${L.number} only. ${plural(a.presented, 'question')} shown, ${a.observations} answered at least once, ${a.completed} completed (${pct(a.presented ? a.completed / a.presented : null)}), ${a.unanswered} left unanswered.</p></section>
  <section class="heatwrap"><div>${heatmap(D, info)}</div><div class="panel" id="detail">${detail(D, info)}</div></section>
  <section><h2>Mix-ups</h2><p class="mute">First answers only. The outlined cells are right answers. A pick one away may be a counting slip, and 6 for 9 may be a numeral mix-up, but the numbers alone can’t say which.</p><div class="two">${L.formats.map(f => mixups(f, qs.filter(q => Core.formatOf(q) === f && q.attempts.length), L)).join('')}</div></section>
  <section class="two">${L.formats.includes('how_many') ? `<div><h3>Counting by touch</h3><p class="small mute">“How many?” questions, before the first answer.</p><dl class="kv">${line('Touched to count', yes)}${line('Touched each object exactly once', each)}${line('Answered without touching', no)}</dl><p class="small mute">Counting aloud, or pointing without touching, isn’t recorded here. Add it to your notes.</p></div>` : ''}
    <div><h3>First-attempt accuracy by session</h3><div class="chart" id="c1"></div></div></section>
  <section><h3>Accuracy to look at</h3><p class="small mute">Right on the first try less than ${t.developingBelow}% of the time.</p>${chips(list([1, 2]))}</section>
  <section class="panel"><h3>For your decision on moving level</h3><p>${sums[5]} of ${full.length} question types are consistently accurate, ${sums[1] + sums[2]} have accuracy still developing, and ${sums[0]} don’t have enough evidence. This rests on ${plural(recs.length, 'session')}. Set it beside what you see: whether ${kid().they} says one number for each object, and knows the last number said is how many there are.</p>
    <details><summary>How these numbers are calculated</summary><p>First-attempt accuracy is questions right on the first try divided by questions with at least one answer. Each question type is rated on accuracy alone, using the answers, sessions and accuracy cut-offs in Settings, which are provisional. Response times are saved with every answer but not rated in counting levels.</p><p>With three choices, a pure guess is right a third of the time, so read small counts lightly.</p></details></section></div>`;
    }
    function mixups(f, qs, L) {
        const n = Array.from({ length: L.max }, (_, i) => i + 1), m = new Map();
        qs.forEach(q => { const k = q.quantity + ',' + q.attempts[0].selected_answer; m.set(k, (m.get(k) || 0) + 1); });
        const top = Math.max(1, ...flatMap(n, r => n.filter(c => c !== r).map(c => m.get(r + ',' + c) || 0)));
        return `<div><h3>${f === 'how_many' ? 'Saw a group, picked a numeral' : 'Saw a numeral, picked a group'}</h3><p class="small mute">Rows: the number shown. Columns: the number picked.</p><div class="scroll"><div class="heat mix" style="grid-template-columns:24px repeat(${n.length},minmax(32px,1fr))"><span></span>${n.map(c => `<span>${c}</span>`).join('')}${n.map(r => `<span>${r}</span>` + n.map(c => { const v = m.get(r + ',' + c) || 0; return `<b class="${r === c ? 'ok' : ''}" ${v && r !== c ? `style="--c:${tint('h1', v / top * 80 + 20)}"` : ''} title="${r} shown, ${c} picked: ${v}">${v || ''}</b>`; }).join('')).join('')}</div></div></div>`;
    }
    function panels(L) {
        const n = Array.from({ length: L.max }, (_, i) => i + 1);
        if (L.view === 'pairs')
            return [{ rows: [1, 2, 3, 4, 5], pairs: true }];
        return L.formats.map(f => f === 'subtraction' ? { title: L.formats.length > 1 ? 'Subtraction' : '', axis: 'Rows: number taken away. Columns: number left.', corner: '−', n, make: (r, c) => Core.MAKE.subtraction(r, c) }
            : { title: L.formats.length > 1 ? 'Addition' : '', axis: 'Rows: first number. Columns: second number.', corner: '+', n, make: (r, c) => Core.MAKE.addition(r, c) });
    }
    const modesFor = L => L.counting ? { class: 'Overall picture', acc: MODES.acc, count: MODES.count } : MODES;
    const MODES = { class: 'Overall picture', acc: 'First-attempt accuracy', speed: 'Median correct time', count: 'Number of answers', family: 'Fact families together' };
    function heatmap(D, info) {
        if (!modesFor(D.L)[ui.mode])
            ui.mode = 'class';
        const { L, hq, full, s } = D, fam = ui.mode === 'family', byF = fam && groupBy(hq, 'fact_family_id'), t = s.thresholds, big = L.max > 5 && L.view !== 'pairs';
        const top = Math.max(1, ...[...info.values()].map(x => x.s.observations)), slow = Math.max(1, ...[...info.values()].map(x => x.s.median || 0));
        const cell = (id, label, x) => {
            const { s: v, c } = x;
            let sub, st;
            if (ui.mode === 'class' || fam) {
                sub = c.level ? (L.counting && c.level === 5 ? 'Steady' : SHORT[c.level]) : `n ${v.observations}`;
                st = heatStyle(c.level);
            }
            else {
                const f = ui.mode === 'acc' ? v.accuracy : ui.mode === 'speed' ? (v.median === null ? null : v.median / slow) : v.observations / top;
                sub = ui.mode === 'acc' ? (v.accuracy === null ? '–' : Math.round(v.accuracy * 100) + '%') : ui.mode === 'speed' ? sec(v.median) : v.observations;
                st = f === null ? '' : `--c:${tint('blue', f * 50 + 4)}`;
            }
            return `<button data-act="pick" data-v="${id}" aria-pressed="${ui.pick === id}" style="${st}" aria-label="${label}: ${c.level || ui.mode !== 'class' && !fam ? '' : 'not enough evidence, '}${labelOf(c)}, ${plural(v.observations, 'answer')}">${label}<small>${sub}</small></button>`;
        };
        const famCell = (a, b) => { const id = Core.familyOf(a, b); return cell(id, `${a}, ${b}, ${a + b}`, judge(byF.get(id), t)); };
        let out;
        if (L.counting) {
            const n = Array.from({ length: L.max }, (_, i) => i + 1), cols = L.max > 5 ? ['dice', 'line', 'rows', 'scattered'] : ['dice', 'line', 'scattered'], names = { dice: 'Dice', line: 'Line', rows: 'Fives', scattered: 'Scattered' }, byN = groupBy(hq, 'fact_family_id');
            out = L.formats.map(f => `${L.formats.length > 1 ? `<h3 style="margin-top:14px">${Core.FORMAT_NAMES[f]}</h3>` : ''}<div class="heat" style="grid-template-columns:24px repeat(${cols.length},1fr)"><span></span>${cols.map(c => `<span>${names[c]}</span>`).join('')}${n.map(r => `<span>${r}</span>` + cols.map(c => { const x = info.get(Core.MAKE[f](r, c).expression_id); return x ? cell(Core.MAKE[f](r, c).expression_id, String(r), x) : '<span></span>'; }).join('')).join('')}</div>`).join('')
                + `<h3 style="margin-top:14px">Each number, all together</h3><div class="heat" style="grid-template-columns:repeat(5,1fr)">${n.map(r => cell('number:' + r, String(r), judge(byN.get('number:' + r), t))).join('')}</div>`;
        }
        else if (L.view === 'pairs') {
            const f = [['missing_operand', 'Missing'], ['subtraction', 'Subtract'], ['addition', 'Add']];
            out = fam ? `<div class="heat" style="grid-template-columns:repeat(5,1fr)">${[1, 2, 3, 4, 5].map(a => famCell(a, 10 - a)).join('')}</div>`
                : f.map(([k, name]) => `<p class="small" style="margin:10px 0 4px"><b>${name === 'Missing' ? 'Missing number' : name === 'Add' ? 'Addition' : 'Subtraction'}</b></p><div class="heat" style="grid-template-columns:repeat(5,1fr)">${[0, 1].map(o => [1, 2, 3, 4, 5].map(a => { if (o && a === 5)
                    return '<span></span>'; const e = o ? Core.MAKE[k](10 - a, a) : Core.MAKE[k](a, 10 - a); return cell(e.expression_id, k === 'missing_operand' ? `${e.operand_1} + ?` : Core.text(e).replace(/ /g, ''), info.get(e.expression_id)); }).join('')).join('')}</div>`).join('');
        }
        else if (fam) {
            const n = panels(L)[0].n;
            out = `<p class="small mute">Each cell pools both orders${L.formats.length > 1 ? ' and both operations' : ''}. Numbers shown: part, part, whole.</p><div class="scroll"><div class="heat ${big ? 'big' : ''}" style="grid-template-columns:repeat(${n.length},1fr);min-width:${n.length * 62}px">${n.map(a => n.map(b => b < a ? '<span></span>' : famCell(a, b)).join('')).join('')}</div></div>`;
        }
        else
            out = panels(L).map(p => `${p.title ? `<h3 style="margin-top:14px">${p.title}</h3>` : ''}<p class="small mute" style="margin:0 0 4px">${p.axis}</p><div class="scroll"><div class="heat ${big ? 'big' : ''}" style="grid-template-columns:24px repeat(${p.n.length},1fr);${big ? 'min-width:620px' : ''}"><span>${p.corner}</span>${p.n.map(c => `<span>${c}</span>`).join('')}${p.n.map(r => `<span>${r}</span>` + p.n.map(c => { const e = p.make(r, c); return cell(e.expression_id, Core.text(e).replace(/ /g, ''), info.get(e.expression_id)); }).join('')).join('')}</div></div>`).join('');
        return `<h2>${L.counting ? 'Number by number' : 'Fact by fact'}</h2><div class="row end" style="margin:8px 0 10px"><label class="f">Show<select id="hmode" data-ch="hmode">${Object.entries(modesFor(L)).map(([k, v]) => `<option value="${k}" ${k === ui.mode ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
    <label class="row small" style="min-height:44px"><input type="checkbox" id="hcross" data-ch="hcross" ${ui.cross ? 'checked' : ''}>Count the same ${L.counting ? 'questions' : 'facts'} from other levels</label></div>${out}
    ${ui.mode === 'class' || fam ? `<ul class="legend">${Core.STATUS.map((x, i) => L.counting && (i === 3 || i === 4) ? '' : `<li><i style="${heatStyle(i)}"></i>${i ? `<span><b>${L.counting && i === 5 ? 'Steady' : SHORT[i]}</b>, ${L.counting && i === 5 ? 'consistently accurate' : x.label.toLowerCase()}</span>` : '<span><b>n</b>, not enough evidence yet (answers so far)</span>'}</li>`).join('')}</ul>` : `<p class="small mute" style="margin-top:10px">Deeper blue means ${ui.mode === 'acc' ? 'more accurate' : ui.mode === 'speed' ? 'slower' : 'more answers'}.</p>`}
    <p class="small mute" style="margin-top:8px">${WINDOWS[ui.window]}: ${plural(D.heatRecs.length, 'official session')}${ui.cross ? ' from every level' : ` from Level ${L.number}`}. Provisional categories that describe what was observed, not proof of mastery.</p>`;
    }
    const partner = e => {
        if (e.operation === 'counting')
            return null;
        const [a, b] = e.operation === 'subtraction' ? [e.result, e.operand_2] : [e.operand_2, e.operand_1];
        return a === b ? null : Core.MAKE[Core.formatOf(e)](a, b);
    };
    function detail(D, info) {
        var _a;
        const { full, hq, s, L } = D, t = s.thresholds, C = L.counting;
        if (!ui.pick)
            return `<h3>Pick a ${C ? 'number' : 'fact'}</h3><p class="mute">Tap any cell to see the answers behind it: accuracy, ${C ? 'wrong picks, touching to count' : 'times, wrong choices'} and what’s related.</p>`;
        const fam = /^(family|number):/.test(ui.pick), e = fam ? null : full.find(x => x.expression_id === ui.pick), famId = fam ? ui.pick : e === null || e === void 0 ? void 0 : e.fact_family_id;
        const members = full.filter(x => x.fact_family_id === famId);
        if (!members.length)
            return '<h3>Pick a fact</h3><p class="mute">Tap any cell to see the answers behind it.</p>';
        const mine = hq.filter(q => fam ? q.fact_family_id === famId : q.expression_id === ui.pick).sort((a, b) => b.presented_at_ms - a.presented_at_ms), { s: v, c } = judge(mine, t);
        const wrong = new Map();
        mine.forEach(q => q.attempts.forEach(a => a.correct || wrong.set(a.selected_answer, (wrong.get(a.selected_answer) || 0) + 1)));
        const p = e && partner(e), pv = p && ((_a = info.get(p.expression_id)) === null || _a === void 0 ? void 0 : _a.s);
        let cmp = '';
        if (p && pv && v.observations && pv.observations)
            cmp = `<h3 style="margin-top:16px">In the other order</h3><p>${Core.text(p)}: ${pct(pv.accuracy)} right first try, median ${sec(pv.median)}, from ${plural(pv.observations, 'answer')}. ${v.observations >= t.minObservations && pv.observations >= t.minObservations ? `Any gap may reflect familiarity or chance; it does not show whether ${kid().they} understands that they match.` : 'Too few answers to compare the two.'}</p>`;
        return `<h3 style="font-size:26px">${fam ? (C ? `The number ${famId.slice(7)}` : famId.slice(7).split('-').join(', ') + ' together') : Core.fullText(e)}</h3><p style="margin:8px 0"><span class="tag" style="${heatStyle(c.level)}">${labelOf(c)}</span></p><p class="small">${c.reason}</p>
  <dl class="kv"><dt>Answers</dt><dd>${v.observations}${v.unanswered ? ` (${v.unanswered} more shown, unanswered)` : ''}</dd><dt>Sessions</dt><dd>${v.sessions}</dd><dt>Right first try</dt><dd>${v.correct} of ${v.observations}${v.accuracy === null ? '' : `, ${pct(v.accuracy)}`}</dd><dt>Median correct time</dt><dd>${sec(v.median)}${v.correct >= 4 ? ` <span class="mute" style="font-weight:400">middle half ${(v.q1 / 1000).toFixed(1)} to ${sec(v.q3)}</span>` : ''}</dd>${C && mine.some(q => q.touches) ? `<dt>Touched to count</dt><dd>${mine.filter(q => { var _a; return (_a = Core.touching(q)) === null || _a === void 0 ? void 0 : _a.any; }).length} of ${mine.filter(q => q.touches).length}</dd>` : ''}<dt>Wrong answers picked</dt><dd>${wrong.size ? [...wrong].sort((a, b) => b[1] - a[1]).map(([k, n]) => `${esc(k)}${n > 1 ? ` (${n} times)` : ''}`).join(', ') : 'None'}</dd></dl>${cmp}
  ${members.length > 1 ? `<h3 style="margin-top:16px">${C ? 'The same number elsewhere' : 'Related facts'}</h3><div class="chips">${members.filter(m => m.expression_id !== ui.pick).map(m => { const x = info.get(m.expression_id).s; return `<button data-act="pick" data-v="${m.expression_id}">${Core.text(m)} <span class="mute small">${x.observations ? pct(x.accuracy) + (C ? '' : ', ' + sec(x.median)) : 'not seen'}</span></button>`; }).join('')}</div>` : ''}
  ${mine.length ? `<h3 style="margin-top:16px">Most recent</h3><table>${mine.slice(0, 6).map(q => `<tr><td>${day(q.presented_at_ms)}</td><td>${fam ? Core.text(q) + '<br>' : ''}${attempts(q)}<br><span class="small mute">offered ${q.choices.map(esc).join(', ')}</span></td></tr>`).join('')}</table>` : ''}`;
    }
    const attempts = q => q.attempts.length ? q.attempts.map(a => `${esc(a.selected_answer)} ${a.correct ? '✓' : '✗'} <span class="mute">${sec(a.active_response_ms)}</span>`).join(', then ') : '<span class="mute">not answered</span>';
    function orient(full, info, t) {
        const rows = full.map(e => [e, partner(e)]).filter(([e, p]) => p && e.expression_id < p.expression_id).map(([e, p]) => [e, p, info.get(e.expression_id).s, info.get(p.expression_id).s])
            .filter(([, , a, b]) => Math.min(a.observations, b.observations) >= t.minObservations).sort((x, y) => gap(y) - gap(x)).slice(0, 5);
        return `<div><h3>Same fact, other order</h3><p class="small mute">Largest differences where both orders have at least ${plural(t.minObservations, 'answer')}. A difference may be familiarity or chance.</p>${rows.length ? `<table>${rows.map(([e, p, a, b]) => `<tr><td><button class="link" style="padding:4px 0" data-act="pick" data-v="${e.expression_id}">${Core.text(e)}</button><br>${pct(a.accuracy)}, ${sec(a.median)}</td><td><button class="link" style="padding:4px 0" data-act="pick" data-v="${p.expression_id}">${Core.text(p)}</button><br>${pct(b.accuracy)}, ${sec(b.median)}</td></tr>`).join('')}</table>` : '<p class="mute">Not enough answers yet.</p>'}</div>`;
    }
    const gap = ([, , a, b]) => Math.abs(a.accuracy - b.accuracy) * 10 + Math.abs((a.median || 0) - (b.median || 0)) / 1000;
    /* ---------- Charts ---------- */
    function charts() {
        const { recs } = gather(), rows = [...recs].reverse().map(r => ({ r, s: Core.summarise(r.questions) }));
        const label = x => `${day(x.r.started_at_ms)}: `;
        plot('#c1', rows, x => x.s.accuracy === null ? null : x.s.accuracy * 100, { max: 100, unit: '%', tip: x => label(x) + `${pct(x.s.accuracy)}, ${x.s.correct} of ${x.s.observations}` });
        plot('#c2', rows, x => x.s.median === null ? null : x.s.median / 1000, { unit: ' s', lo: x => x.s.correct >= 4 ? x.s.q1 / 1000 : null, hi: x => x.s.q3 / 1000, tip: x => label(x) + `${sec(x.s.median)} from ${plural(x.s.correct, 'correct first answer')}` });
        plot('#c3', rows, x => x.r.questions_completed / Math.max(1, x.r.actual_duration_ms) * 60000, { unit: '', tip: x => label(x) + `${(x.r.questions_completed / Math.max(1, x.r.actual_duration_ms) * 60000).toFixed(1)} per minute (${x.r.questions_completed} in ${Math.round(x.r.actual_duration_ms / 1000)} s)` });
    }
    function plot(sel, rows, y, o) {
        const el = $(sel);
        if (!el)
            return;
        const W = el.clientWidth, H = 210, l = 44, r = 14, t = 12, b = 28, pts = rows.map((x, i) => ({ x, i, y: y(x) })).filter(p => p.y !== null);
        if (!pts.length) {
            el.innerHTML = '<p class="mute">No answers to plot.</p>';
            return;
        }
        const raw = o.max || Math.max(...pts.map(p => Math.max(p.y, o.hi && o.lo(p.x) !== null ? o.hi(p.x) : 0))), stepv = o.max ? 25 : [.5, 1, 2, 5, 10, 20, 50].find(s => raw / s <= 5) || 100, max = o.max || Math.ceil(raw / stepv) * stepv || 1;
        const X = i => rows.length === 1 ? (l + W - r) / 2 : l + 8 + i * (W - l - r - 16) / (rows.length - 1), Y = v => t + (1 - v / max) * (H - t - b);
        let g = '';
        for (let v = 0; v <= max + 1e-9; v += stepv)
            g += `<line x1="${l}" x2="${W - r}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/><text x="${l - 8}" y="${Y(v) + 4}" text-anchor="end">${+v.toFixed(1)}${o.unit}</text>`;
        const every = Math.max(1, Math.ceil(rows.length / Math.max(2, Math.floor((W - l) / 80))));
        g += rows.map((x, i) => i % every ? '' : `<text x="${X(i)}" y="${H - 6}" text-anchor="${i === 0 && rows.length > 1 ? 'start' : i === rows.length - 1 && rows.length > 1 ? 'end' : 'middle'}">${esc(day(x.r.started_at_ms))}</text>`).join('');
        if (o.lo)
            g += pts.map(p => o.lo(p.x) === null ? '' : `<line x1="${X(p.i)}" x2="${X(p.i)}" y1="${Y(o.lo(p.x))}" y2="${Y(o.hi(p.x))}" stroke="var(--blue)" stroke-width="8" stroke-linecap="round" opacity=".25"/>`).join('');
        g += `<polyline fill="none" stroke="var(--blue)" stroke-width="2" points="${pts.map(p => X(p.i) + ',' + Y(p.y)).join(' ')}"/>` + pts.map(p => `<circle cx="${X(p.i)}" cy="${Y(p.y)}" r="4.500" fill="var(--blue)" stroke="var(--bg)" stroke-width="2"/>`).join('');
        el.innerHTML = `<svg role="img" aria-label="${pts.length} sessions, first ${esc(o.tip(pts[0].x))}; latest ${esc(o.tip(pts[pts.length - 1].x))}. Every value is in History.">${g}</svg><div class="tip" hidden></div>`;
        const tip = el.lastChild;
        const point = ev => {
            const px = (ev.touches ? ev.touches[0].clientX : ev.clientX) - el.getBoundingClientRect().left, p = pts.reduce((a, c) => Math.abs(X(c.i) - px) < Math.abs(X(a.i) - px) ? c : a);
            tip.hidden = false;
            tip.textContent = o.tip(p.x);
            tip.style.left = Math.max(0, Math.min(W - tip.offsetWidth, X(p.i) - tip.offsetWidth / 2)) + 'px';
        };
        el.onpointerleave = el.onmouseleave = () => { tip.hidden = true; };
        el.onpointermove = el.onpointerdown = el.onmousemove = el.onclick = point;
        el.ontouchstart = point;
    }
    let lastW = 0;
    const refreshSize = () => { resizePlay(); const w = $('#view').clientWidth; if (w !== lastW) {
        lastW = w;
        if (ui.screen === 'parent' && ui.tab === 'progress')
            charts();
    } };
    window.addEventListener('resize', refreshSize);
    window.addEventListener('orientationchange', () => setTimeout(refreshSize, 150));
    /* ---------- Parent: history ---------- */
    const END = { target_reached: 'Reached full time', manual_finish: 'Finished early by parent', interrupted: 'Cut off by a reload or closed page' };
    const flags = r => { var _a; return [r.session_status === 'interrupted' ? 'cut off' : r.session_status === 'ended_early' ? 'ended early' : '', ((_a = r.interruptions) === null || _a === void 0 ? void 0 : _a.length) ? 'left the screen' : ''].filter(Boolean).join(', '); };
    function historyView() {
        const all = sorted(), list = all.filter(r => ui.filter === 'all' || (ui.filter === 'official') === Core.isOfficial(r));
        if (!all.length)
            return `<section class="panel"><h2>No sessions for ${esc(kid().name)} yet</h2><p>${Store.phase === 'connecting' ? 'Still loading saved records.' : 'Every session appears here with each question, the choices shown and every tap.'}</p></section>`;
        return `<div class="row end" style="margin-bottom:14px"><label class="f">Show<select id="hfilter" data-ch="hfilter">${[['all', 'All sessions'], ['official', 'Official only'], ['excluded', 'Excluded only']].map(([k, v]) => `<option value="${k}" ${k === ui.filter ? 'selected' : ''}>${v}</option>`).join('')}</select></label><span class="mute" style="line-height:44px">${plural(list.length, 'session')}</span></div>
  <table class="stack" id="hist"><thead><tr>${['Date', 'Level', 'Recorded as', 'Length', 'Completed', 'Right first try', 'Median correct', 'Notes'].map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${list.map(r => {
            const s = Core.summarise(r.questions), ok = Core.isOfficial(r);
            return `<tr class="${ok ? '' : 'out'}"><td data-l="Date"><button class="link" style="padding:2px 0" data-act="open" data-v="${esc(r.session_id)}">${when(r.started_at_ms)}</button></td><td data-l="Level">${lnum(r)}</td><td data-l="Recorded as">${ok ? '' : 'Excluded: '}${Core.CLASSES[r.classification]}${flags(r) ? `<br><span class="small">${flags(r)}</span>` : ''}</td><td data-l="Length">${Math.round(r.actual_duration_ms / 1000)} s</td><td data-l="Completed">${s.completed} of ${s.presented}</td><td data-l="Right first try">${pct(s.accuracy)}</td><td data-l="Median correct">${sec(s.median)}</td><td data-l="Notes">${esc((r.parent_notes || '').slice(0, 120))}${(r.parent_notes || '').length > 120 ? '…' : ''}</td></tr>`;
        }).join('')}</tbody></table>`;
    }
    const QUICK_COUNT = ['Counted aloud', 'One number per object', 'Skipped or double-counted', 'Knew it without counting', 'Knew the last number is how many', 'Mixed up two numerals', 'Distracted', 'Tired', 'Enjoyed it'];
    const QUICK = ['Counted on fingers', 'Quick on small sums', 'Seemed to guess near the end', 'Distracted', 'Tired', 'Noticed the order doesn’t matter', 'Explained by splitting a number', 'Enjoyed it'];
    function sessionView() {
        var _a;
        const r = records().get(ui.open);
        if (!r) {
            ui.open = null;
            return historyView();
        }
        const s = Core.summarise(r.questions), ro = ui.demo ? 'disabled' : '';
        return `<button class="link" data-act="back">All sessions</button><div class="two" style="margin-bottom:26px"><section><h2>${when(r.started_at_ms)}</h2><p>${esc(nameOf(Core.profileOf(r)))}, Level ${lnum(r)}, ${esc(Core.level(r.level_id).name)}. ${END[r.end_reason] || ''}.</p>
    ${((_a = r.interruptions) === null || _a === void 0 ? void 0 : _a.length) ? `<div class="note warn"><span>The app went to the background ${plural(r.interruptions.length, 'time')}, ${Math.round(r.interruptions.reduce((a, x) => a + (Number(x.duration_ms) || 0), 0) / 1000)} s in all. Times are left as recorded; exclude the session if they mislead.</span></div>` : ''}${r.session_status === 'interrupted' ? '<div class="note warn"><span>This session was cut off, and was recovered up to the last answer. You decide whether it counts.</span></div>' : ''}
    <dl class="kv"><dt>Length</dt><dd>${(r.actual_duration_ms / 1000).toFixed(1)} s of ${r.target_duration_ms / 1000} s</dd><dt>Questions</dt><dd>${s.presented} shown, ${s.completed} completed</dd><dt>Right first try</dt><dd>${s.correct} of ${s.observations}, ${pct(s.accuracy)}</dd><dt>Median correct time</dt><dd>${sec(s.median)}</dd></dl></section>
    <section class="panel"><label class="f" style="margin-bottom:12px">Played by<select id="swho" data-ch="swho" ${ro}>${names().map(([k, p]) => `<option value="${k}" ${k === Core.profileOf(r) ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select></label><label class="f">Recorded as<select id="scls" data-ch="scls" ${ro}>${Object.entries(Core.CLASSES).map(([k, v]) => `<option value="${k}" ${k === r.classification ? 'selected' : ''}>${v}</option>`).join('')}</select></label><p class="small mute" id="clsnote" style="margin:6px 0 14px">${esc(clsNote(r))}</p>
    <label class="f">Your notes<textarea id="snotes" rows="3" ${ro} placeholder="What did you notice?">${esc(r.parent_notes)}</textarea></label><div class="chips">${(Core.level(r.level_id).counting ? QUICK_COUNT : QUICK).map(q => `<button data-act="quick" data-v="${esc(q)}" ${ro}>${esc(q)}</button>`).join('')}</div><p class="small mute">Notes save as you type.</p>
    <div class="row"><button class="btn main" data-act="reviewed" ${ro}>Done</button><button class="btn" data-act="copy-session" ${ro}>Copy JSON</button><button class="btn" data-act="export-session" ${ro}>Export</button><button class="btn danger" data-act="del" ${ro}>Delete</button></div></section></div>
  <h3>Every question</h3><table class="stack"><thead><tr>${['No.', 'Question', 'Choices, top to bottom', 'Answers and time for each', 'First answer', 'To finish'].map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${r.questions.map(q => { var _a; return `<tr><td data-l="No.">${esc(q.sequence)} <span class="mute small">round ${esc(q.round)}</span></td><td data-l="Question"><b>${Core.text(q)}</b>${((_a = q.touches) === null || _a === void 0 ? void 0 : _a.length) ? `<br><span class="small mute">touched ${plural(q.touches.length, 'time')}</span>` : ''}${q.interrupted ? '<br><span class="small mute">left the screen</span>' : ''}</td><td data-l="Choices">${q.choices.map(esc).join(', ')}</td><td data-l="Answers">${attempts(q)}</td><td data-l="First answer">${q.first_attempt_correct === null ? 'None' : (q.first_attempt_correct ? 'Right, ' : 'Wrong, ') + sec(q.response_time_ms)}</td><td data-l="To finish">${q.completed ? sec(q.completion_time_ms) : 'Not completed'}</td></tr>`; }).join('')}</tbody></table><p class="small mute" style="margin-top:12px">Session ID ${esc(r.session_id)}. Time for a retry starts when the buttons come back, so the red flash is left out.</p>`;
    }
    const clsNote = r => Core.isOfficial(r) ? `Counts in ${nameOf(Core.profileOf(r))}’s Progress.` : 'Kept here, and left out of everything in Progress.';
    let noteTimer = 0;
    function saveNotes() { clearTimeout(noteTimer); noteTimer = 0; const el = $('#snotes'), r = el && !ui.demo && Store.sessions().get(ui.open); if (r && el.value !== (r.parent_notes || ''))
        Store.annotate(ui.open, { parent_notes: el.value }); }
    /* ---------- Parent: settings ---------- */
    const TH = [['minObservations', 'Answers needed', 1, 100, 1], ['minSessions', 'Sessions needed', 1, 50, 1], ['unreliableBelow', 'Unreliable below (%)', 0, 100, 1], ['developingBelow', 'Developing below (%)', 0, 100, 1], ['effortfulAbove', 'Slow above (seconds)', .5, 30, .1], ['fluentAt', 'Quick at or under (seconds)', .3, 30, .1]];
    const stored = () => `${plural(Store.sessions().size, 'session')} stored: ${names().map(([k, p]) => `${[...Store.sessions().values()].filter(r => Core.profileOf(r) === k).length} for ${p.name}`).join(', ')}.`;
    function settingsView() {
        const s = Store.settings, n = Store.sessions().size;
        return `<div class="stackv"><p id="gversion"><b>Game version ${Core.GAME_VERSION}</b></p><section><h2>Learner profiles</h2><p class="mute">Display names are private to this browser. They do not change the learner identifiers or history.</p><div class="row">${names().map(([k, p]) => `<label class="f">${esc(KIDS[k].name)}<input id="name-${k}" data-ch="name" data-profile="${k}" maxlength="40" autocomplete="off" value="${esc(p.name)}"></label>`).join('')}</div></section><section><h2>Your records</h2><p id="stlong">${esc(Store.status().long)}</p>${Store.waiting && Store.phase === 'ready' ? '<button class="btn" data-act="sync">Try saving again</button>' : ''}
    <p id="space">About ${Store.used()}% of the space is used.${Store.room() === null ? '' : ` There is room for roughly ${plural(Store.room(), 'more session')}.`}</p>
    <p class="mute"><span id="stored">${esc(stored())}</span> An occasional full export is your independent backup.</p>
    <div class="row"><button class="btn main" data-act="export-db">Export everything (JSON)</button><button class="btn" data-act="csv" data-v="sessions">Sessions CSV</button><button class="btn" data-act="csv" data-v="questions">Questions CSV</button><button class="btn" data-act="csv" data-v="attempts">Attempts CSV</button><button class="btn" data-act="import">Import or restore</button></div>
    <p class="small mute" style="margin-top:8px">The CSV tables join on session_id, and on sequence for questions and attempts. They cover both children, named in the profile_id column, and include excluded sessions, marked in the classification column.</p></section>
  <section><h2>Heatmap cut-offs</h2><p class="mute">Provisional defaults, not validated benchmarks. Changing them re-colors both children’s maps and never alters a recorded answer. Counting levels use only the first four.</p><div class="row end">${TH.map(([k, l, a, b, st]) => `<label class="f" style="width:170px">${l}<input type="number" id="th-${k}" data-ch="th" data-k="${k}" min="${a}" max="${b}" step="${st}" value="${s.thresholds[k]}"></label>`).join('')}</div><p id="therr" class="small" role="alert" style="color:var(--bad);margin:8px 0 0"></p><button class="btn" data-act="th-reset" style="margin-top:8px">Restore defaults</button></section>
  <section><h2>Wrong-answer choices</h2><p class="mute">Level 6 is fixed: numbers from 2 to 10, no more than 3 away from the answer. The ranges for the other levels are proposals you can change. Each session records the settings it used.</p>
    ${Core.LEVELS.filter(l => !l.policyLocked).map(l => { const p = Core.levelConfig(l.id, s).policy; return `<details><summary>Level ${l.number}, ${l.name}</summary><div class="pol"><span class="small mute"></span><span class="small mute">Lowest</span><span class="small mute">Highest</span><span class="small mute">Furthest away</span>${l.formats.map(f => `<span>${Core.FORMAT_NAMES[f]}</span>` + [['min', 0, 100], ['max', 1, 200], ['distance', 1, 20]].map(([k, a, b]) => `<input type="number" id="p-${l.id}-${f}-${k}" aria-label="${Core.FORMAT_NAMES[f]} ${k}" data-ch="pol" data-l="${l.id}" data-f="${f}" data-k="${k}" min="${a}" max="${b}" value="${p[f][k]}">`).join('')).join('')}</div></details>`; }).join('')}</section>
  <section><h2>See the dashboard filled in</h2><p class="mute">Shows Progress and History with simulated sessions. It never touches the real records.</p><button class="btn" data-act="demo">${ui.demo ? 'Leave demonstration' : 'Open demonstration'}</button></section>
  <section><h2>Delete everything</h2><p class="mute">Removes every stored session for both children. Settings stay.</p><button class="btn danger" data-act="clear" ${n ? '' : 'disabled'}>Delete all sessions…</button></section>
  <p class="small mute">Record schema ${Core.SCHEMA_VERSION}, curriculum version ${Core.CURRICULUM_VERSION}. No analytics, no advertising, and no answers sent to other services.</p></div>`;
    }
    /* ---------- Dialogs, export and import ---------- */
    const dlg = $('#dlg');
    let out = null, downloads = null, plan = null, previousFocus = null;
    const backdrop = $('#dlg-backdrop');
    Object.defineProperty(dlg, 'open', { get: () => !backdrop.hidden });
    dlg.showModal = () => { previousFocus = document.activeElement; backdrop.hidden = false; $('#parent').setAttribute('aria-hidden', 'true'); document.body.style.overflowY = 'hidden'; dlg.focus(); };
    dlg.close = () => { backdrop.hidden = true; $('#parent').removeAttribute('aria-hidden'); document.body.style.overflowY = ''; dlg.dispatchEvent(new Event('close')); if (previousFocus && document.contains(previousFocus))
        previousFocus.focus(); };
    dlg.addEventListener('keydown', e => { if (e.key === 'Escape')
        dlg.close(); if (e.key === 'Tab') {
        const items = [...dlg.querySelectorAll('button:not(:disabled),input,textarea,select,[tabindex="0"]')];
        if (!items.length)
            return;
        if (e.shiftKey && document.activeElement === items[0]) {
            e.preventDefault();
            items[items.length - 1].focus();
        }
        else if (!e.shiftKey && document.activeElement === items[items.length - 1]) {
            e.preventDefault();
            items[0].focus();
        }
    } });
    const openDlg = h => { dlg.innerHTML = h; if (!dlg.open)
        dlg.showModal(); };
    dlg.addEventListener('close', () => { out = plan = null; if (ui.screen === 'parent')
        render(); });
    function exportDlg(name, data) {
        out = { name, data };
        openDlg(`<h2 id="dlgh">${esc(name)}</h2><p>The complete export, ${(data.length / 1024).toFixed(data.length > 10240 ? 0 : 1)} KB.</p><textarea id="outtext" readonly aria-label="Export contents" spellcheck="false"></textarea><div class="row" style="margin-top:12px"><button class="btn main" data-act="copy-out">Select all to copy</button><button class="btn" data-act="save-file">Download or select</button><button class="btn" data-act="close">Close</button></div><p id="outmsg" role="status" class="small">Use Safari’s Copy command if a download is unavailable.</p>`);
        $('#outtext').value = data;
    }
    const copy = async (t) => { try {
        if (!navigator.clipboard)
            return false;
        await navigator.clipboard.writeText(t);
        return true;
    }
    catch (_a) {
        return false;
    } };
    const stamp = () => { const d = new Date(), p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };
    const database = () => JSON.stringify({ record_type: 'arithmetic_database', schema_version: Core.SCHEMA_VERSION, game_version: Core.GAME_VERSION, exported_at: new Date().toISOString(), settings: Store.settings,
        sessions: [...Store.sessions().values()].sort((a, b) => a.started_at_ms - b.started_at_ms) }, null, 1);
    const importDlg = () => openDlg(`<h2 id="dlgh">Import or restore</h2><p>Choose a JSON export of one session or everything, or paste it. For older named profiles, first set the matching display names in Settings. You’ll see what it holds before anything is added.</p><p><input type="file" id="infile" accept=".json,application/json,text/plain" aria-label="JSON file"></p><textarea id="intext" aria-label="Paste JSON" placeholder="Or paste JSON here" spellcheck="false"></textarea><div class="row" style="margin-top:12px"><button class="btn main" data-act="check">Check it</button><button class="btn" data-act="close">Cancel</button></div><div id="report" role="status"></div>`);
    function checkImport() {
        const raw = $('#intext').value.trim(), el = $('#report');
        if (!raw)
            return el.textContent = 'Choose a file or paste some JSON first.';
        if (['connecting', 'slow', 'lost'].includes(Store.phase))
            return el.textContent = 'Saved records haven’t loaded, so duplicates can’t be checked. Try again when storage is connected.';
        let normalized = raw;
        try {
            const data = JSON.parse(raw), list = Array.isArray(data) ? data : data && data.record_type === 'arithmetic_database' ? data.sessions : [data];
            const resolve = old => { if (hasOwn(KIDS, old))
                return old; const hits = names().filter(([k, p]) => typeof old === 'string' && p.name.toLowerCase() === old.toLowerCase()); return hits.length === 1 ? hits[0][0] : old; };
            if (Array.isArray(list))
                list.forEach(r => { if (r && typeof r === 'object' && r.profile_id !== undefined)
                    r.profile_id = resolve(r.profile_id); });
            if (data && data.settings && data.settings.profiles) {
                const profiles = {};
                Object.entries(data.settings.profiles).forEach(([k, v]) => { const id = resolve(k); if (hasOwn(KIDS, id))
                    profiles[id] = v; });
                data.settings.profiles = profiles;
            }
            normalized = JSON.stringify(data);
        }
        catch (e) { /* Core reports malformed JSON. */ }
        plan = Core.planImport(normalized, Store.sessions());
        if (plan.error)
            return el.innerHTML = `<p style="color:var(--bad)">${esc(plan.error)} Nothing was added.</p>`;
        el.innerHTML = `<ul><li>${plural(plan.fresh.length, 'new session')}</li><li>${plan.duplicates.length} already here, will be skipped</li>
    <li>${plural(plan.conflicts.length, 'conflict')}${plan.conflicts.length ? ': same ID, different answers. The stored version is kept. ' + plan.conflicts.map(c => esc(c.id)).join(', ') : ''}</li><li>${plan.invalid.length} rejected as invalid</li></ul>
    ${plan.invalid.length ? `<details open><summary>What was wrong</summary>${plan.invalid.slice(0, 30).map(i => `<p class="small"><b>${esc(i.id)}</b>: ${i.errors.slice(0, 6).map(esc).join(' ')}${i.errors.length > 6 ? ` And ${i.errors.length - 6} more.` : ''}</p>`).join('')}</details>` : ''}
    ${plan.settings && typeof plan.settings === 'object' ? '<label class="row"><input type="checkbox" id="inset">Also replace my settings with the ones in this file</label>' : ''}
    <button class="btn main" data-act="do-import" style="margin-top:10px">${plan.fresh.length ? 'Add ' + plural(plan.fresh.length, 'session') : 'Finish'}</button><p id="inmsg" role="alert" style="color:var(--bad)"></p>`;
    }
    /* Imported settings are checked field by field, so a damaged file cannot break the app. */
    function cleanSettings(x) {
        var _a, _b;
        const o = {}, num = (v, a, b) => typeof v === 'number' && v >= a && v <= b;
        const src = x.profiles || { learner1: { level: x.level, targetMs: x.targetMs } };
        o.profiles = { ...Store.settings.profiles };
        for (const k of Object.keys(KIDS)) {
            const v = src[k];
            if (v && Core.LEVELS.some(l => l.id === v.level) && [60000, 120000, 180000, 300000].includes(v.targetMs))
                o.profiles[k] = { ...o.profiles[k], level: v.level, targetMs: v.targetMs, ...(typeof v.name === 'string' ? { name: v.name.trim().slice(0, 40) || KIDS[k].name } : {}) };
        }
        if (typeof x.sound === 'boolean')
            o.sound = x.sound;
        if (TH.every(([k, , a, b]) => { var _a; return num((_a = x.thresholds) === null || _a === void 0 ? void 0 : _a[k], a, b); }))
            o.thresholds = fromEntries(TH.map(([k]) => [k, x.thresholds[k]]));
        o.levels = {};
        for (const l of Core.LEVELS) {
            const v = (_a = x.levels) === null || _a === void 0 ? void 0 : _a[l.id];
            if (!v)
                continue;
            const c = o.levels[l.id] = {};
            if (Array.isArray(v.formats))
                c.formats = v.formats.filter(f => l.formats.includes(f));
            c.policy = {};
            for (const f of l.formats) {
                const p = (_b = v.policy) === null || _b === void 0 ? void 0 : _b[f];
                if (p && num(p.min, 0, 100) && num(p.max, 1, 200) && num(p.distance, 1, 20))
                    c.policy[f] = { min: p.min, max: p.max, distance: p.distance };
            }
        }
        return o;
    }
    const confirmDlg = (title, body, act, label, word) => openDlg(`<h2 id="dlgh">${title}</h2><p>${body}</p>${word ? `<label class="f">Type ${word} to confirm<input id="word" autocomplete="off" autocapitalize="characters"></label>` : ''}<div class="row" style="margin-top:14px"><button class="btn" data-act="close">Keep</button><button class="btn danger" data-act="${act}">${label}</button></div><p id="outmsg" role="alert"></p>`);
    /* ---------- Actions ---------- */
    const ACT = {
        parent() { if (ui.player) {
            ui.child = ui.player;
            ui.level = ui.pick = null;
        } ui.tab = 'practice'; show('parent'); },
        child() { saveNotes(); ui.player = ui.child; show('start'); },
        who() { saveNotes(); ui.player = null; show('start'); },
        player(v) { ui.player = v; show('start'); $('#go').focus({ preventScroll: true }); },
        kid(v) { saveNotes(); ui.child = v; ui.level = ui.pick = ui.open = null; render(); },
        'review-last'() { ui.demo = false; ui.level = ui.pick = null; ui.child = Core.profileOf(Store.sessions().get(ui.last)); ui.tab = 'history'; ui.open = ui.last; show('parent'); },
        tab(v) { saveNotes(); ui.tab = v; ui.open = null; render(); scrollTo(0, 0); },
        open(v) { ui.tab = 'history'; ui.open = v; render(); scrollTo(0, 0); },
        back() { saveNotes(); ui.open = null; render(); },
        pick(v) { ui.pick = v; const f = v.startsWith('family:'); if (!v.startsWith('number:') && f !== (ui.mode === 'family'))
            ui.mode = f ? 'family' : 'class'; render(); const d = $('#detail'); if (d.getBoundingClientRect().top > innerHeight - 160 || d.getBoundingClientRect().bottom < 80)
            d.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); },
        demo() { ui.demo = !ui.demo; demo = null; ui.open = ui.pick = null; ui.level = null; if (ui.demo) {
            ui.tab = 'progress';
            ui.window = 'all';
        } render(); scrollTo(0, 0); },
        quick(v) { const el = $('#snotes'); el.value = (el.value.trim() ? el.value.trim().replace(/[.]?$/, '. ') : '') + v + '.'; saveNotes(); },
        reviewed() { saveNotes(); Store.annotate(ui.open, { review_status: 'reviewed' }); ui.open = null; render(); scrollTo(0, 0); },
        async 'copy-session'(v, b) { const r = Store.sessions().get(ui.open), t = JSON.stringify(r, null, 1); if (await copy(t)) {
            b.textContent = 'Copied';
            setTimeout(() => { b.textContent = 'Copy JSON'; }, 1800);
        }
        else
            exportDlg(`${Core.profileOf(r)}-session-${stamp()}.json`, t); },
        'export-session'() { saveNotes(); const r = Store.sessions().get(ui.open); exportDlg(`${Core.profileOf(r)}-session-${r.started_at.slice(0, 10)}-${r.session_id.slice(0, 8)}.json`, JSON.stringify(r, null, 1)); },
        'export-db'() { exportDlg(`arithmetic-${stamp()}.json`, database()); },
        csv(v) { exportDlg(`arithmetic-${v}-${stamp()}.csv`, Core.csv[v]([...Store.sessions().values()])); },
        'save-file'() { if (!Platform.downloadJSON(out.data, out.name))
            Platform.selectText($('#outtext')); $('#outmsg').textContent = 'Download requested if supported. Otherwise select and copy the text.'; },
        'copy-out'() { Platform.selectText($('#outtext')); $('#outmsg').textContent = 'Text selected. Use Safari’s Copy command.'; },
        close() { dlg.close(); }, import: importDlg, check: checkImport, sync() { Store.sync(); }, cross() { ui.cross = true; render(); },
        'do-import'() { var _a; if (!plan)
            return; if (!Store.addAll(plan.fresh)) {
            $('#inmsg').textContent = 'These sessions could not be saved, so nothing was added. There may not be enough space. Your stored sessions have not changed.';
            return;
        } if ((_a = $('#inset')) === null || _a === void 0 ? void 0 : _a.checked)
            Store.set(cleanSettings(plan.settings)); dlg.close(); ui.tab = 'history'; ui.open = null; render(); },
        del() { confirmDlg('Delete this session?', 'Its questions and answers are removed for good. To keep it but not count it, change what it’s recorded as.', 'del-yes', 'Delete session'); },
        async 'del-yes'(v, b) { b.disabled = true; try {
            await Store.remove(ui.open);
            ui.open = null;
            dlg.close();
        }
        catch (e) {
            b.disabled = false;
            $('#outmsg').textContent = e.message || 'It could not be deleted.';
        } },
        clear() { confirmDlg('Delete all sessions?', `This removes ${plural(Store.sessions().size, 'session')}, both learners’, for good. Export everything first if you may want them back.`, 'clear-yes', 'Delete all', 'DELETE'); },
        'clear-yes'() {
            if ($('#word').value.trim().toUpperCase() !== 'DELETE')
                return $('#outmsg').textContent = 'Type DELETE in the box first.';
            if (Store.removeAll())
                dlg.close();
            else
                $('#outmsg').textContent = 'Storage could not be updated, so nothing was deleted.';
        },
        'th-reset'() { Store.set({ thresholds: { ...Core.THRESHOLDS } }); render(); },
    };
    document.addEventListener('click', e => { var _a; const b = e.target.closest('[data-act]'), typing = document.activeElement;
        // A browser may leave the box focused when a button or link is tapped. Leaving it saves what was typed.
        if (typing && typing !== e.target && typing.matches('#view input') && e.target.closest('[data-act],a'))
            typing.blur();
        if (b && !b.disabled)
            (_a = ACT[b.dataset.act]) === null || _a === void 0 ? void 0 : _a.call(ACT, b.dataset.v, b); });
    const levelPatch = (id, change) => { const all = Store.settings.levels; return { levels: { ...all, [id]: { ...all[id], ...change } } }; };
    const TYPED = ['name', 'th', 'pol']; // saved without redrawing the page
    const CH = {
        name(el) { const k = el.dataset.profile; Store.setProfile(k, { name: el.value.trim().slice(0, 40) || KIDS[k].name }); el.value = nameOf(k); $('#stored').textContent = stored(); },
        /* Moving between counting and arithmetic also moves to that group's standard length. */
        level(el) { const L = Core.level(el.value), was = Core.level(Store.settings.profiles[ui.child].level); Store.setProfile(ui.child, { level: L.id, ...(L.standardMs !== was.standardMs ? { targetMs: L.standardMs } : {}) }); ui.level = null; render(); },
        sound(el) { Store.set({ sound: el.checked }); if (el.checked)
            speak('five'); },
        swho(el) { saveNotes(); Store.annotate(ui.open, { profile_id: el.value }); ui.child = el.value; ui.level = ui.pick = null; render(); },
        format(el) { const on = $$('[data-ch=format]:checked').map(x => x.value); if (!on.length)
            el.checked = true;
        else
            Store.set(levelPatch(Store.settings.profiles[ui.child].level, { formats: on })); render(); },
        kind(el) { ui.test = el.value === '1'; render(); },
        len(el) { if (ui.test)
            ui.testMs = +el.value;
        else
            Store.setProfile(ui.child, { targetMs: +el.value }); render(); },
        plevel(el) { ui.level = el.value; ui.pick = null; render(); }, pwin(el) { ui.window = el.value; render(); },
        hmode(el) { const was = ui.mode === 'family'; ui.mode = el.value; if (was !== (ui.mode === 'family'))
            ui.pick = null; render(); }, hcross(el) { ui.cross = el.checked; render(); }, hfilter(el) { ui.filter = el.value; render(); },
        scls(el) { Store.annotate(ui.open, { classification: el.value }); $('#clsnote').textContent = clsNote(Store.sessions().get(ui.open)); },
        th() {
            const v = fromEntries(TH.map(([k]) => [k, $('#th-' + k).valueAsNumber])), bad = TH.find(([k, , a, b]) => !(v[k] >= a && v[k] <= b));
            const msg = bad ? `${bad[1]} must be from ${bad[2]} to ${bad[3]}.` : !Number.isInteger(v.minObservations) || !Number.isInteger(v.minSessions) ? 'Answers and sessions needed must be whole numbers.' : v.unreliableBelow > v.developingBelow ? '“Unreliable below” can’t be higher than “Developing below”.' : v.fluentAt > v.effortfulAbove ? '“Quick” can’t be longer than “Slow”.' : '';
            $('#therr').textContent = msg ? msg + ' Not saved.' : '';
            if (!msg)
                Store.set({ thresholds: v });
        },
        pol(el) {
            const { l, f, k } = el.dataset, v = el.valueAsNumber, cfg = Core.levelConfig(l, Store.settings).policy;
            if (!(Number.isInteger(v) && v >= +el.min && v <= +el.max)) {
                el.value = cfg[f][k];
                return;
            }
            const next = { ...cfg[f], [k]: v };
            if (next.max - next.min < 2) {
                el.value = cfg[f][k];
                return;
            }
            Store.set(levelPatch(l, { policy: { ...cfg, [f]: next } }));
            // Counting levels may narrow the range, so show what will be used.
            const now = Core.levelConfig(l, Store.settings).policy;
            $$('[data-ch=pol]').filter(x => x.dataset.l === l).forEach(x => { x.value = now[x.dataset.f][x.dataset.k]; });
        },
    };
    document.addEventListener('change', async (e) => {
        var _a;
        const k = (_a = e.target.dataset) === null || _a === void 0 ? void 0 : _a.ch;
        if (k) {
            keepView = TYPED.includes(k);
            try {
                CH[k](e.target);
            }
            finally {
                keepView = false;
            }
            return;
        }
        if (e.target.id === 'infile' && e.target.files[0]) {
            const reader = new FileReader();
            reader.onload = () => { $('#intext').value = String(reader.result); checkImport(); };
            reader.onerror = () => { $('#report').textContent = 'Unable to read file. Paste the JSON instead.'; };
            reader.readAsText(e.target.files[0]);
        }
    });
    document.addEventListener('input', e => { if (e.target.id === 'snotes') {
        clearTimeout(noteTimer);
        noteTimer = setTimeout(saveNotes, 700);
    } });
    document.addEventListener('focusout', e => { if (e.target.id === 'snotes')
        saveNotes(); });
    /* A large backup pasted the ordinary way can freeze the box for a long time; setting it directly is instant. */
    document.addEventListener('paste', e => { var _a; const t = e.target.id === 'intext' && ((_a = e.clipboardData) === null || _a === void 0 ? void 0 : _a.getData('text/plain')); if (t && t.length > 20000) {
        e.preventDefault();
        e.target.value = t;
        checkImport();
    } });
    addEventListener('pagehide', saveNotes);
    /* Catch up with sessions and settings saved by another tab. During practice this waits until the session is saved. */
    const catchUp = () => { if (ui.screen !== 'play')
        Store.refresh(); };
    addEventListener('pageshow', e => { if (e.persisted)
        catchUp(); });
    addEventListener('storage', e => { if (!e.key || /:(revision|settings)$/.test(e.key))
        catchUp(); });
    document.addEventListener('visibilitychange', () => { if (!document.hidden)
        catchUp(); });
    // Older iOS Safari shows :active (the pressed look) only when the page listens for touches.
    document.addEventListener('touchstart', () => { }, { passive: true });
    /* ---------- Start up ---------- */
    const left = Store.readDraft();
    if ((_a = left === null || left === void 0 ? void 0 : left.questions) === null || _a === void 0 ? void 0 : _a.length) {
        const r = Core.recoverDraft(left);
        if (!Core.validate(r).length && Store.put(r))
            Store.draft(null);
    }
    else if (left)
        Store.draft(null);
    show('start');
    Store.connect();
}());
