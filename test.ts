import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {check,fixtures,samples} from './check.ts'
import {extract} from './bridge.ts'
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
 assert.equal(body.model,'gemini-3.5-flash-lite')
 assert.equal(body.messages[0].content[1].file.file_data,'data:application/pdf;base64,'+pdf.toString('base64'))
 assert.equal(result.status,expected)
})
