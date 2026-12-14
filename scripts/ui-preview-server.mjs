import http from 'node:http';import {readFile} from 'node:fs/promises';
if(process.cwd()!=='/home/dmoir/apiroms-server')throw Error('Acer preview only');
const upstream='http://100.84.14.87:18861',origin='http://127.0.0.1:18863';
const files={'/catalog/':['web/consoles.html','text/html'],'/catalog/app.js':['web/app.js','text/javascript'],'/catalog/app.css':['web/app.css','text/css'],'/catalog/themes.css':['web/themes.css','text/css'],'/catalog/catalog-details.css':['web/catalog-details.css','text/css'],'/catalog/lucide.js':['node_modules/lucide/dist/umd/lucide.min.js','text/javascript']};
http.createServer(async(req,res)=>{const path=new URL(req.url,origin).pathname;
 try{if(req.method==='GET'&&files[path]){const [file,type]=files[path];res.writeHead(200,{'Content-Type':type+'; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(await readFile(file));return;}
 const headers={...req.headers,host:'100.84.14.87:18861'};if(headers.origin===origin)headers.origin=upstream;
 const proxy=http.request(upstream+req.url,{method:req.method,headers},response=>{res.writeHead(response.statusCode,response.headers);response.pipe(res);});proxy.on('error',()=>{res.writeHead(502);res.end('Preview upstream unavailable');});req.pipe(proxy);
 }catch{res.writeHead(500);res.end('Preview unavailable');}
}).listen(18863,'127.0.0.1',()=>console.log('Isolated UI preview listening on Acer loopback'));
