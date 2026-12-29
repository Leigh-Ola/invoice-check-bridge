import {readFile,writeFile} from 'node:fs/promises'
import {extract,model} from './bridge.ts'
const key=process.env.BRIDGE_API_KEY
if(!key || process.env.BRIDGE_FREE_ONLY_APPROVED!=='yes' || process.argv[2]!=='--once'){
  throw Error('Live mode disabled. Read the zero-cost prerequisites in README.md.')
}
const pdf=await readFile('public/balanced.pdf')
await writeFile('.live-attempt',new Date().toISOString(),{flag:'wx'})
const result=await extract(pdf,key,fetch)
console.log({model,result})
