import {mkdir,readFile,writeFile,copyFile} from 'node:fs/promises'
import {deepStrictEqual} from 'node:assert'
import {decodeCompletion} from './bridge.ts'
import {samples,fixtures,check} from './check.ts'

// Static Netlify Drop variant. No SDK, API key or live endpoint ships to visitors.
const dir='static-replay/'
await mkdir(dir)
for(const [i,id] of samples.entries()){
  const json=JSON.stringify(fixtures[i])
  const content=i===0?'\x60\x60\x60json\n'+json+'\n\x60\x60\x60':json
  const result=decodeCompletion({choices:[{finish_reason:'stop',message:{content}}]})
  deepStrictEqual(result,check(fixtures[i]))
  await writeFile(dir+id+'.json',JSON.stringify({source:'Offline fixture',...result}))
  await copyFile('public/'+id+'.pdf',dir+id+'.pdf')
}
await copyFile('public/_headers',dir+'_headers')
const page=(await readFile('public/index.html','utf8'))
 .replace("fetch('/.netlify/functions/check?id='+button.value)","fetch('./'+button.value+'.json')")
 .replace('Missing due.', 'Missing due date.')
 .replace('flags.join(\'. \')', "flags.map(f=>f==='Missing due'?'Missing due date':f).join('. ')")
 .replace('Agent-assisted Bridge integration demo', 'Agent-assisted Bridge demo · 13 offline tests passed. The first live response failed validation. The updated parser has only been tested offline.')
if(page.includes('/.netlify/')||!page.includes("button.value+'.json'"))throw Error('Unexpected template')
await writeFile(dir+'index.html',page)
