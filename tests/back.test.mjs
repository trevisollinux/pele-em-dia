// Rotina das costas, sem navegador: node --test tests/back.test.mjs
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
const app = vm.runInContext(code.join('\n;') + ';({advice,suggest,stepOf,areaOf,isSuggestion,blank,backTypes,backTips,withPlace,hasBack,hasFace,hasBody,places,shelf,exampleFor,state,plain})', context)
const each = check => {for (const gentle of [false, true]) app.backTypes.forEach((_, backSkin) => check({...app.blank(), area: 15, backSkin, gentle}, backSkin))}

test('a área das costas não muda as que já estavam gravadas', () => {
  for (let area = 0; area < 15; area++) assert.ok(!app.hasBack(area), String(area))
  const both = app.withPlace(0, 4)
  assert.ok(app.hasBack(both) && app.hasFace(both) && !app.hasBody(both))
  assert.deepEqual([...app.shelf].sort(), [...app.places].sort())
})
test('só quem escolhe as costas recebe as etapas delas, e o app as reconhece como sugestão', () => {
  assert.ok(app.suggest({...app.blank(), area: 14, skin: 0, bodySkin: 3, beard: 0}).flat().every(s => s.area !== 'Costas'))
  each(p => {
    const list = app.suggest(p).flat()
    assert.equal(list.map(s => s.step).join(), 'Limpeza das costas,Hidratação das costas')
    assert.ok(list.every(s => s.area === 'Costas' && app.isSuggestion(s)))
  })
  assert.equal(app.backTips.length, app.backTypes.length)
})
test('cada etapa tem 2 ou 3 produtos, sem perfume conhecido para espinhas e pele sensível', () => each((p, type) => {
  for (const s of app.suggest(p).flat()) {
    const list = app.advice(app.stepOf(s), '', p), at = `${s.step} ${type} ${p.gentle}`
    assert.ok(list.length === 2 || list.length === 3, at)
    assert.equal(new Set(list.map(x => x.brand)).size, list.length, at)
    for (const x of list) {
      assert.ok(x.area === 'Costas' && x.step === app.stepOf(s) && x.pros.length, at)
      assert.doesNotMatch(app.plain(x.name), /salicil|glicol|retin|antiacne|peeling|esfolia|fleur/, x.name)
      if (type === 0 || type === 2 || p.gentle) assert.ok(!x.has.includes('F'), x.name)
      if (/facial/i.test(x.name) && !/corpo/i.test(x.name) && s.step.startsWith('Limpeza')) assert.ok(x.cons.includes('Feito para o rosto'), x.name)
    }
  }
}))
test('um produto do corpo pode entrar no lugar do exemplo das costas quando não há exemplo no corpo', () => {
  const example = (id, step, name) => ({id, step, name, brand: '', area: step.includes('costas') ? 'Costas' : 'Corpo'})
  app.state.products = [example('c', 'Hidratação das costas', 'Loção leve sem óleo')]
  app.state.plan = [[], ['c']]
  assert.equal(app.exampleFor({step: 5, name: 'Loção'})?.id, 'c')
  assert.equal(app.exampleFor({step: 6, name: 'Protetor'}), undefined)
  app.state.products.push(example('b', 'Hidratação corporal', 'Loção hidratante'))
  app.state.plan[1].push('b')
  assert.equal(app.exampleFor({step: 5, name: 'Loção'})?.id, 'b')
})
