import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {check,fixtures,samples} from './check.ts'
import {extract,decodeCompletion} from './bridge.ts'
import handler from './netlify/functions/check.ts'
const pdf=await readFile('public/balanced.pdf')
for(const [i,id] of samples.entries())test(id,async()=>{
  const r=await handler(new Request('https://demo.invalid/?id='+id))
  const result=await r.json()
  assert.equal(result.status,['matched','review','review'][i])
  assert.equal(result.sum,[1650075,1000000,920075][i])
  assert.deepEqual(result.flags,[[],['Missing due'],['Total differs from line items']][i])
})
test('reject unknown samples and uploads',async()=>{
  assert.equal((await handler(new Request('https://demo.invalid/?id=secret'))).status,404)
  assert.equal((await handler(new Request('https://demo.invalid/',{method:'POST'}))).status,405)
})
test('missing fields and malformed amounts',()=>{
 for(const key of Object.keys(fixtures[0]))assert.equal(check({...fixtures[0],[key]:null}).status,'review')
 for(const total of [-1,1.2,Infinity,'2'])assert.equal(check({...fixtures[0],total}).status,'model-error')
})
for(const expected of ['matched','provider-error','transport-error','model-error'])test('Bridge mock '+expected,async()=>{
 let calls=0, url='', body:any
 const result=await extract(pdf,'fake',async(input,init)=>{
   calls++;url=String(input);body=JSON.parse(String(init?.body))
   if(expected==='transport-error')throw Error('timeout')
   if(expected==='provider-error')return Response.json({error:{message:'busy'}},{status:429})
   const content=expected==='matched'?JSON.stringify(fixtures[0]):'bad json'
   return Response.json({choices:[{finish_reason:'stop',message:{content}}]})
 })
 assert.equal(calls,1)
 assert.equal(url,'https://wekoya-api.wekoya.tech/v1/chat/completions')
 assert.deepEqual(body.response_format,{type:'json_object'})
 assert.equal(body.model,'gemini-3.5-flash-lite')
 assert.equal(body.messages[0].content[1].file.file_data,'data:application/pdf;base64,'+pdf.toString('base64'))
 assert.equal(result.status,expected)
})

const complete=(content:unknown,finish_reason='stop',refusal:string|null=null)=>
  ({choices:[{finish_reason,message:{content,refusal}}]})
const fence=(json:string)=>'\x60\x60\x60json\r\n'+json+'\r\n\x60\x60\x60'
const valid=JSON.stringify(fixtures[0])
test('plain and single fenced JSON are equivalent',()=>{
  assert.deepEqual(decodeCompletion(complete(fence(valid))),check(fixtures[0]))
  assert.equal(decodeCompletion(complete(valid)).status,'matched')
})
test('preserve review for missing date and arithmetic discrepancy',()=>{
  for(const f of fixtures.slice(1)){
    assert.deepEqual(decodeCompletion(complete(fence(JSON.stringify(f)))),check(f))
  }
})
test('classify failures without echoing model content',()=>{
  for(const [payload,stage] of [
    [null,'envelope'],[{choices:[]},'envelope'],[complete(123),'envelope'],
    [complete(valid,'length'),'incomplete'],[complete(valid,'stop','refused'),'refusal'],
    [complete(null),'empty'],[complete('  '),'empty'],[complete('not JSON'),'json'],
    [complete('This is '+valid),'json'],[complete(fence(valid)+fence(valid)),'json'],
    [complete(valid+valid),'json'],[complete('{}'),'schema']
  ] as const)assert.deepEqual(decodeCompletion(payload),{status:'model-error',stage})
})
test('fences cannot bypass strict invoice validation',()=>{
  for(const patch of [{total:'1650075'},{currency:'USD'},{lines:[{total:10}]},{due:'2027-02-30'},{extra:1},{total:1.5}]){
    const body=fence(JSON.stringify({...fixtures[0],...patch}))
    assert.deepEqual(decodeCompletion(complete(body)),{status:'model-error',stage:'schema'})
  }
})
