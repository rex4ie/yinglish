const http = require('node:http')
const fs = require('node:fs')
const api = require('./api/youtube')
http.createServer((req,res)=>{
  const path = new URL(req.url,'http://localhost').pathname
  if(path === '/api/youtube') return api(req,res)
  const file = path === '/' ? 'index.html' : path.slice(1)
  const type = {'index.html':'text/html','style.css':'text/css','app.js':'text/javascript','icon.svg':'image/svg+xml'}[file]
  if(typeof type !== 'string') return res.writeHead(404).end()
  res.setHeader('Content-Type',type+'; charset=utf-8')
  fs.createReadStream('docs/'+file).pipe(res)
}).listen(4173,'127.0.0.1')
