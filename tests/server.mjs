import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {createServer} from 'node:http'
import intelligence from '../api/intelligence.js'
import health from '../api/health.js'
const root=fileURLToPath(new URL('../public/',import.meta.url))
const config=JSON.parse(fs.readFileSync(new URL('../vercel.json',import.meta.url)))
const routes=['/',...config.rewrites.map(x=>x.source)]
const server=createServer(async(req,res)=>{
 const pathname=new URL(req.url,'http://localhost').pathname
 for(const {key,value} of config.headers[0].headers)res.setHeader(key,value)
 if(['/api/health','/api/intelligence'].includes(pathname)){
 res.status=n=>{res.statusCode=n;return res}
 res.json=o=>{res.setHeader('Content-Type','application/json');res.end(JSON.stringify(o))}
 let body=''
 for await(const chunk of req){body+=chunk;if(body.length>512)return res.status(413).json({error:'Size limit'})}
 try{req.body=JSON.parse(body||'{}')}catch{return res.status(400).json({error:'Invalid JSON'})}
 return (pathname.endsWith('health')?health:intelligence)(req,res)
 }
 const file=path.join(root,routes.includes(pathname)?'index.html':pathname)
 if(!file.startsWith(root)||!fs.statSync(file,{throwIfNoEntry:false})?.isFile()){res.writeHead(404);return res.end()}
 res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.json':'application/json'})[path.extname(file)]+'; charset=utf-8')
 fs.createReadStream(file).pipe(res)
})
server.listen(Number(process.env.PORT||4173),'127.0.0.1',()=>console.log('ProcureShield ready'))
