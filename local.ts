import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {samples} from './check.ts'
import handler from './netlify/functions/check.ts'
createServer(async(req,res)=>{
  try{
    const url=new URL(req.url!,'http://localhost')
    if(url.pathname==='/.netlify/functions/check'){
      const r=await handler(new Request(url,{method:req.method}))
      res.writeHead(r.status,{'Content-Type':'application/json'}).end(await r.text())
      return
    }
    const path=url.pathname==='/'?'/index.html':url.pathname
    if(!['/index.html',...samples.map(s=>'/'+s+'.pdf')].includes(path)){
      res.writeHead(404).end();return
    }
    const body=await readFile('public'+path)
    res.writeHead(200,{'Content-Type':path.endsWith('.pdf')?'application/pdf':'text/html; charset=utf-8'}).end(body)
  }catch{res.writeHead(500).end()}
}).listen(4137,'127.0.0.1',()=>console.log('http://127.0.0.1:4137'))
