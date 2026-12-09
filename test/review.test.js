const test = require('node:test')
const assert = require('node:assert/strict')
const { batches,parse,review } = require('../src/review')

test('chaque ligne est incluse, y compris les très longues et les lignes vides', () => {
  const text='a\r\n'+'z'.repeat(650)+'\n\nfin\n'
  const files=[{id:0,path:'nested/file',text}]
  const restored=[]
  for(const p of batches(files,200).flat()) {
    p.lines.forEach((v,i)=>{const n=p.start+i-1; restored[n]=(restored[n]||'')+v})
  }
  assert.deepEqual(restored,text.split(/\r\n|\n/))
})

test('une dépendance entre lots pointe sur deux emplacements réels', async () => {
  const files=[0,1].map(id=>({id,path:id+'/file.dart',text:'a'.repeat(65)}))
  const locations=files.map(f=>({file:f.id,start:1,end:1}))
  const finding={topic:'relations',title:'Cycle',reason:'A et B se référencent.',suggestion:'Inverser le couplage.',locations}
  let comparisons=0
  const report=await review(files,async (_,prompt)=>{
    const rows=JSON.parse(prompt.split('\n').at(-1))
    if (rows[0].detail) {
      comparisons++
      return JSON.stringify({evaluable:['relations'],findings:[finding],facts:[]})
    }
    const p=rows[0]
    return JSON.stringify({evaluable:['clean'],findings:[],facts:[{file:p.file,start:1,end:1,detail:'Dépend de l’autre fichier.'}]})
  },()=>{},new AbortController().signal,200)
  assert.equal(comparisons,1)
  assert.deepEqual(report.findings,[finding])
  assert.throws(()=>parse(JSON.stringify({evaluable:[],facts:[],findings:[{...finding,locations:[locations[0]]}]}),locations))
  assert.throws(()=>parse(JSON.stringify({evaluable:[],facts:[{file:99,start:1,end:1,detail:'X'}],findings:[]}),locations))
})
