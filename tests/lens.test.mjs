import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import vm from 'node:vm'

const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')
const clean=read('picker.js').match(/^const clean=.*$/m)[0]
// Um catálogo pequeno, com vizinhos fáceis de confundir. Os textos dos rótulos vieram de fotos de verdade.
const rows=[['CeraVe',0,'Gel de Limpeza Antiacne para Pele Oleosa Acne Control'],['CeraVe',2,'Loção Hidratante'],['CeraVe',5,'Creme para Mãos'],
 ['La Roche-Posay',2,'Creme Multirreparador Cicaplast Baume B5'],['La Roche-Posay',3,'Protetor Solar Anthelios Airlicium FPS 30'],['La Roche-Posay',3,'Protetor Solar Anthelios Airlicium FPS 70'],
 ['Principia',3,'Protetor Solar PS-01 FPS 60'],['Principia',1,'Sérum GR-2 Granactive Retinoide'],['Creamy',2,'Calming Cream'],['Natura',1,'Chronos Derma Sérum'],['Neutrogena',2,'Hidratante Facial Hydro Boost Water Gel'],['Neutrogena',3,'Protetor Solar Facial Sun Fresh Hydro Boost FPS 50'],['Cetaphil',2,'Loção Hidratante']]
const box={catalog:rows.map(([brand,step,name])=>({brand,step,name}))}
vm.createContext(box)
vm.runInContext(`${clean}\n${read('lens.js')}\nglobalThis.look=lookAlike`,box)
// Cada linha é o texto e a altura da letra na foto.
const look=(...lines)=>{const r=box.look(lines.map(([text,h=30],i)=>({text,box:[0,i*100,900,i*100+h]})));return {brand:r.brand,names:r.items.map(x=>x.p.name)}}

test('acha pelo rótulo, mesmo em outra língua',()=>{
 assert.equal(look(['CeraVe',90],['Acne',60],['Control',60],['Cleanser',60],['2% SALICYLIC ACID ACNE TREATMENT']).names[0],rows[0][2])
 assert.equal(look(['LAROCHE-POSAY',50],['CICAPLAST BAUME B5+',60],['BAUME ULTRA RÉPARATEUR APAISANT']).names[0],rows[3][2])
})
test('aceita letra trocada e código escrito de outro jeito',()=>{
 assert.equal(look(['La Roche Posay'],['CICAPIAST',60]).names[0],rows[3][2])
 assert.equal(look(['PRINCIPIA',60],['PS 01',40],['SPF 60',40]).names[0],rows[6][2])
})
test('confere o número do FPS',()=>{
 for(const n of ['30','70'])assert.match(look(['LA ROCHE-POSAY'],['ANTHELIOS',60],['AIRLICIUM'],['FPS',50],[n,80],['UVA UVB']).names[0],new RegExp(n+'$'))
})
test('o texto grande vale mais que a letra miúda',()=>{
 assert.equal(look(['CeraVe',90],['Creme',60],['para Mãos',60],['loção hidratante, limpeza, acne, control, oleosa',12]).names[0],rows[2][2])
})
test('palavra comum não vira marca',()=>{
 assert.equal(look(['ULTRA FACIAL CREAM'],['natural']).brand,'')
 assert.deepEqual(look(['Cetaphil',90]),{brand:'Cetaphil',names:[]})
 assert.deepEqual(look(['xyzzy']),{brand:'',names:[]})
})
test('protetor vem antes do hidratante da mesma linha',()=>{
 const line=[['Neutrogena',50],['Hydro',90],['Boost',90],['water gel lotion',40]]
 assert.match(look(...line,['sunscreen',40],['50',80]).names[0],/FPS 50$/)
 assert.match(look(...line).names[0],/Water Gel$/)
})
