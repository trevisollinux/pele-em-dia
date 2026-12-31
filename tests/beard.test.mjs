// Barba e produtos novos do catálogo, sem navegador: node --test tests/beard.test.mjs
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
const code = ['base', 'art', 'catalog', 'picker', 'hair', 'beard', 'back', 'skin', 'suggest', 'facts', 'advise', 'lens'].map(f => readFileSync(new URL(`../public/${f}.js`, import.meta.url), 'utf8'))
const app = vm.runInContext(code.join('\n;') + ';({advice,suggest,stepOf,steps,areaOf,drawingOf,synonyms,labelKinds,catalog,isSuggestion,lookAlike,blank})', context)

test('cada etapa tem ilustração, sinônimos e palavras do rótulo', () => {
  for (const list of [app.drawingOf, app.synonyms, app.labelKinds]) assert.equal(list.length, app.steps.length)
})
test('só quem escolhe a barba recebe as etapas dela, e o app as reconhece como sugestão', () => {
  assert.ok(app.suggest({...app.blank(), area: 6}).flat().every(s => s.area !== 'Barba'))
  for (const beard of [0, 1, 2]) {
    const list = app.suggest({...app.blank(), area: 7, beard}).flat()
    assert.ok(list.length > 1 && list.every(s => s.area === 'Barba' && app.isSuggestion(s)), String(beard))
    for (const s of list) assert.equal(app.advice(app.stepOf(s)).length, 0)
  }
})
test('o rótulo da Cos De BAHA e o da QOD levam ao produto certo', () => {
  const look = (...lines) => app.lookAlike(lines.map(([text, h = 30], i) => ({text, box: [0, i * 100, 900, i * 100 + h]}))).items[0]?.p.name
  const top = [['Cos De', 40], ['BAHA', 70], ['COSMÉTIQUE DE BAHA', 20]]
  assert.equal(look(...top, ['RS', 90], ['RETINOL', 50], ['2.5 SERUM', 50], ['Pure Retinol 2.5% Solution']), 'RS Retinol 2.5 Serum')
  assert.equal(look(...top, ['AZ', 90], ['AZELAIC ACID', 50], ['10 SERUM', 50], ['Azelaic Acid 10%']), 'AZ Azelaic Acid 10 Serum')
  assert.equal(look(...top, ['S4', 90], ['SALICYLIC ACID', 50], ['BHA 4% SERUM', 50]), 'S4 Salicylic Acid BHA 4% Serum')
  assert.equal(look(['QOD', 90], ['BARBER SHOP', 20], ['BÁLSAMO PARA BARBA', 50], ['FORCE', 80], ['BEARD BALM', 40]), 'Bálsamo para Barba Force Beard Balm')
})
test('o catálogo gerado traz tudo o que está em curated.json para as marcas novas', () => {
  const curated = JSON.parse(readFileSync(new URL('../data/curated.json', import.meta.url), 'utf8'))
  for (const brand of ['Cos De BAHA', 'QOD Barber Shop']) {
    const mine = app.catalog.filter(p => p.brand === brand)
    assert.equal(JSON.stringify(mine.map(p => [p.step, p.img, p.name])), JSON.stringify(curated[brand].items.map(p => [p.step, p.img, p.name])))
  }
})
