// Testa as partes que protegem os dados: limpeza do que vem de fora, junção entre aparelhos e regra dos batimentos.
// Rode com: npm test
import fs from 'node:fs';
import A from 'node:assert/strict';
const s = fs.readFileSync(new URL('../app.js', import.meta.url), 'utf8');
const cut = (a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i); A.ok(i >= 0 && j > i, a); return s.slice(i, j); };
const code = cut('const AREAS=[', 'const SB_URL') + cut('const pad=', 'const parseDay') + cut('const uid=', 'const PAL') +
  cut('function fresh(){', 'let S=fresh();') + cut('function heartState(r){', 'async function heartCheck') + ';return {clean,merge3,same,fresh,heartState}';
const { clean, merge3, same, fresh, heartState } = new Function(code)();
const D = '2026-12-11';

// código escondido numa cópia colada não passa
const x = '"><img src=x onerror=alert(1)>';
const c = clean({ tasks: [{ id: x, t: x, area: x, size: 'constructor', status: 'today', slot: 'anchor', day: D }, { id: 'b', t: 'b', status: 'today', slot: 'anchor' }, null, 5],
  areas: [{ k: 'c1', n: 'ok', c: 'red;' + x }, { k: x, n: 'n' }], days: { [x]: {}, [D]: { care: [x], mood: x } }, sleep: { bed: x, wind: x }, rem: { anchor: x },
  routines: [{ id: x, t: 'q', dom: x, f: x }], worries: [{ id: x, t: 'w' }], sleepLog: { [D]: x } });
A.ok(!/[<>]/.test([c.tasks[0].id, c.tasks[0].area, c.tasks[0].size, c.areas[0].c, c.sleep.bed, c.rem.anchor, c.routines[0].id, c.worries[0].id].join()));
A.equal(c.areas.length, 1); A.equal(c.tasks.length, 2); A.equal(c.tasks[1].slot, 'maybe'); A.equal(Object.keys(c.days).length, 1);
A.ok(same(clean(c), c));
for (const j of [null, [], 'x', {}]) clean(j);

// dados normais não se perdem
const t = (id, o) => ({ id, t: id, area: 'casa', size: 'pequena', money: false, step: '', status: 'inbox', slot: null, created: '2026-12-10', ...o });
const b = clean({ ...fresh(), tasks: [t('a'), t('b'), t('c')], sleep: { wake: '06:30', bed: '22:00', wind: 0, notify: true, morning: true, sleepOn: false } });
A.equal(b.sleep.wind, 0); A.equal(b.sleep.sleepOn, false);

// dois aparelhos mudam coisas diferentes ao mesmo tempo
const l = structuredClone(b), r = structuredClone(b);
l.tasks[0].status = 'done'; l.tasks[0].doneDay = D; l.tasks.push(t('d')); l.days[D] = { care: ['y'], mood: 'calma' }; l.sleep.bed = '23:15';
r.tasks = r.tasks.filter((i) => i.id !== 'b'); r.tasks[1].t = 'c2'; r.tasks.push(t('e')); r.days[D] = { care: ['x'], energy: 'boa' }; r.sleep.wake = '07:10';
const g = clean(merge3(b, l, r));
A.deepEqual(g.tasks.map((i) => i.id).sort(), ['a', 'c', 'd', 'e']);
A.equal(g.tasks.find((i) => i.id === 'a').status, 'done'); A.equal(g.tasks.find((i) => i.id === 'c').t, 'c2');
A.equal(g.sleep.bed, '23:15'); A.equal(g.sleep.wake, '07:10'); A.equal(g.days[D].mood, 'calma'); A.equal(g.days[D].energy, 'boa');
A.deepEqual(g.days[D].care.sort(), ['x', 'y']);
const w = structuredClone(b); w.tasks = []; A.equal(merge3(b, w, b).tasks.length, 0); A.equal(merge3(b, b, w).tasks.length, 0);
const u = structuredClone(g), v = structuredClone(g); u.days[D].care = ['x']; A.deepEqual(merge3(g, u, v).days[D].care, ['x']);

// batimentos: só "high" com a pessoa parada e bem acima do normal dela
const h = (bs, o) => heartState({ beats: bs.map((v) => ({ bpm: v, active: false })), resting: 62, steps: 10, workout: false, ...o });
A.equal(h([104, 110]), 'high'); A.equal(h([104, 88]), 'calm'); A.equal(h([110]), 'few'); A.equal(h([]), 'nodata'); A.equal(heartState(null), 'nodata');
A.equal(h([110, 112], { steps: 400 }), 'moving'); A.equal(h([110, 112], { workout: true }), 'moving');
A.equal(h([110, 112], { resting: undefined }), 'learning'); A.equal(h([110, 112], { resting: 85 }), 'calm');
A.equal(heartState({ beats: [{ bpm: 120, active: true }, { bpm: 122, active: true }], resting: 60, steps: 0 }), 'few');
console.log('ok: todos os testes passaram');
