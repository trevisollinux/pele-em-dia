import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'

const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8')
test('as etapas do servidor seguem a ordem do app',()=>{
 const kinds=read('server/photos.py').match(/KINDS = \(([\s\S]*?)\n\)/)[1].match(/"\w+"/g)
 const steps=read('public/base.js').match(/const steps=\[([\s\S]*?)\]\]\n/)[1].match(/^ \['/gm)
 assert.equal(kinds.length,steps.length)
})
