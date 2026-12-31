// Regras das sugestões de produtos, sem navegador: node --test tests/advise.test.mjs
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {test} from 'node:test'
import vm from 'node:vm'

const el = () => ({addEventListener() {}, querySelector: () => null, style: {}, dataset: {}})
const context = vm.createContext({
  document: {...el(), querySelector: el, documentElement: el()},
  localStorage: {getItem: () => null},
  state: {profile: null, products: [], plan: [[], []]},
  pictures: {}, photoOk: () => false,
})
const code = ['base', 'art', 'catalog', 'picker', 'hair', 'beard', 'back', 'skin', 'suggest', 'facts', 'advise'].map(f => readFileSync(new URL(`../public/${f}.js`, import.meta.url), 'utf8'))
const {advice, suggest, stepOf, plain, blank} = vm.runInContext(code.join('\n;') + ';({advice,suggest,stepOf,plain,blank})', context)

const profiles = []
for (const skin of [null, 0, 1, 2, 3, 4, 5]) for (const goal of [0, 1]) for (const gentle of [false, true]) profiles.push({...blank(), area: 2, skin, bodySkin: skin, goal, gentle, sensitive: gentle, bodySensitive: gentle})
for (const hair of [0, 1, 2, 3, 4]) for (const scalp of [0, 1, 2, 3, 4]) for (const strands of [[], [0], [2]]) profiles.push({...blank(), area: 3, hair, scalp, strands, washDays: [0, 2, 4]})
const each = check => {
  for (const p of profiles) for (const s of suggest(p).flat()) check(p, s, advice(stepOf(s), s.turn, p))
}

const small = ['Máscara', 'Tônico', 'Área dos olhos', 'Óleo capilar']
test('as etapas principais têm 2 ou 3 produtos, com prós e uma marca por vez', () => each((p, s, list) => {
  const at = `${s.step} ${s.turn || ''} ${JSON.stringify(p)}`
  assert.ok(list.length <= 3 && (list.length > 1 || small.includes(s.step)), list.length + ' sugestões: ' + at)
  assert.ok(list.every(x => x.pros.length && x.pros.length < 4 && x.cons.length < 3 && x.step === stepOf(s)), at)
  assert.equal(new Set(list.map(x => x.brand)).size, list.length, at)
}))

test('rosto e corpo sem ácidos, retinoides, antiacne, infantil ou ureia no rosto', () => each((p, s, list) => {
  if (s.area === 'Cabelo') return
  for (const x of list) {
    const name = plain(x.name)
    assert.doesNotMatch(name, /salicil|glicol|mandel|retin|antiacne|peeling|clareador|infantil|\bkids\b/, x.name)
    if (s.step === 'Hidratação') assert.doesNotMatch(name, /ureia|urea|limpeza|espuma/, x.name)
    if (s.step.startsWith('Proteção')) assert.ok(+/(?:fps|spf) ?(\d+)/.exec(name)[1] >= 50, x.name)
  }
}))

test('nada contrário ao tipo de pele', () => {
  for (const step of [0, 2, 3]) {
    for (const x of advice(step, '', {area: 0, skin: 1})) assert.doesNotMatch(plain(x.name), /oleosidade|matte|toque seco|lavanda/, x.name)
    for (const x of advice(step, '', {area: 0, skin: 3})) assert.doesNotMatch(plain(x.name), /pele seca|nutri/, x.name)
  }
  assert.ok(!advice(5, '', {area: 1, bodySkin: 3}).some(x => /aquaphor/i.test(x.name)))
  // Pele sensível não recebe perfume, e cada prós é um fato lido da loja.
  for (const step of [0, 2, 3]) for (const x of advice(step, '', {area: 0, skin: 4})) assert.ok(!x.has.includes('F') && !x.has.includes('S'), x.name)
  for (const step of [0, 2, 3, 5]) for (const skin of [0, 1, 2, 3, 4]) for (const x of advice(step, '', {area: 2, skin, bodySkin: skin})) {
    assert.equal(x.pros.includes('Sem perfume') && !x.has.includes('f'), false, x.name)
    assert.equal(x.pros.concat(x.cons).some(t => t.includes('perfume')) && x.has.includes('f') && x.cons.some(t => t.includes('perfume')), false, x.name)
  }
})

test('a máscara segue o tratamento do cronograma', () => {
  const only = {H: /hidrat|hydr|moistur/, N: /nutri|oil|oleo|karite/, R: /reconstr|repar|repair|bond|querat|kerat|protein/}
  for (const [turn, words] of Object.entries(only)) {
    const list = advice(13, turn, {area: 3, hair: 2, washDays: [0]})
    assert.ok(list.length >= 2, turn)
    for (const x of list) assert.match(plain(x.name), words, turn + ' ' + x.name)
  }
  for (const x of [...advice(13, 'H'), ...advice(13, 'N')]) assert.doesNotMatch(plain(x.name), /reconstru|keratin|protein/, x.name)
})
