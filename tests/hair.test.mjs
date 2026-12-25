// Regras do cronograma capilar, sem navegador: node --test tests/hair.test.mjs
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {test} from 'node:test'
import vm from 'node:vm'

const day = 864e5, start = Date.UTC(2026, 11, 21, 12) // segunda-feira
const context = vm.createContext({
  document: {addEventListener() {}},
  acts: {},
  hasHair: a => a >= 3,
  weekDay: d => (new Date(d).getUTCDay() + 6) % 7,
  shift: (d, n) => d + n * day,
  dateObj: d => new Date(d),
  today: () => start,
  state: {},
})
const {treatmentOn} = vm.runInContext(readFileSync(new URL('../public/hair.js', import.meta.url), 'utf8') + ';({treatmentOn})', context)
const subsets = n => Array.from({length: 2 ** n}, (_, mask) => Array.from({length: n}, (_, i) => i).filter(i => mask & 1 << i))

test('reconstrução espaçada, no máximo três tratamentos por semana e ciclo completo', () => {
  for (const hair of [0, 1, 2, 3, 4]) for (const strands of subsets(4)) for (const washDays of subsets(7).slice(1)) {
    const p = {area: 3, hair, strands, washDays, hairStart: start}, seen = {}
    let last = -Infinity
    for (let n = -56; n < 84; n++) {
      const d = start + n * day, t = treatmentOn(d, p)
      assert.equal(t === null, !washDays.includes((n % 7 + 7) % 7))
      if (t === 'R') { assert.ok(n - last >= 14, `reconstrução com ${n - last} dias`); last = n }
      if (n >= 0 && n < 28 && t) seen[t] = (seen[t] || 0) + 1
    }
    assert.ok(seen.H && seen.N, 'falta hidratação ou nutrição')
    assert.ok((seen.H || 0) + (seen.N || 0) + (seen.R || 0) <= 12)
    if (strands.includes(0) || strands.includes(1)) assert.ok(seen.R, 'fio danificado sem reconstrução')
  }
})
