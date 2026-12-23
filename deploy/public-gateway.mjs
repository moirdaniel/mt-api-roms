import http from 'node:http';
export const publicOrigin='https://api-roms.moir.cl';
const emails=new Set(['moirdaniel@gmail.com','daniel@moir.cl']);
export function permitted(method,path,origin,email){
 if(!emails.has(email))return 403;
 if(!['GET','HEAD','POST','PUT','PATCH','DELETE'].includes(method))return 405;
 if(!['GET','HEAD'].includes(method)&&origin!==publicOrigin)return 403;
 if(!(path==='/'||path==='/catalog'||path.startsWith('/catalog/')||path.startsWith('/api/v1/')))return 404;
 return 200;
}
export function createGateway(){return http.createServer((req,res)=>{
 const url=new URL(req.url??'/','http://gateway');
 const decision=permitted(req.method??'GET',url.pathname,req.headers.origin,String(req.headers['cf-access-authenticated-user-email']??'').toLowerCase());
 const security={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Cross-Origin-Resource-Policy':'same-origin','Strict-Transport-Security':'max-age=86400'};
 if(decision!==200){res.writeHead(decision,security);res.end('Acceso no disponible');return;}
 if(url.pathname==='/'){res.writeHead(302,{...security,Location:'/catalog/'});res.end();return;}
 const headers={...req.headers,host:'100.84.14.87:18861'};
 if(headers.origin===publicOrigin)headers.origin='http://100.84.14.87:18861';
 delete headers['cf-access-jwt-assertion'];delete headers['cf-access-authenticated-user-email'];delete headers.referer;
 // The private API keeps its existing session checks and receives no Access cookies.
 headers.cookie=(headers.cookie??'').split(';').filter(c=>c.trim().startsWith('apiroms_catalog=')).join(';');
 const upstream=http.request({hostname:'apiroms-server-api-1',port:8080,path:url.pathname+url.search,method:req.method,headers,timeout:120000},response=>{
  const outgoing={...response.headers,...security,'Cache-Control':response.headers['cache-control']??'private, no-store'};
  delete outgoing['access-control-allow-origin'];
  if(outgoing['set-cookie'])outgoing['set-cookie']=outgoing['set-cookie'].map(c=>/;\s*Secure(?:;|$)/i.test(c)?c:c+'; Secure');
  if(outgoing.location?.startsWith('http://100.84.14.87:18861'))outgoing.location=outgoing.location.replace('http://100.84.14.87:18861',publicOrigin);
  res.writeHead(response.statusCode??502,outgoing);response.pipe(res);
 });
 upstream.on('timeout',()=>upstream.destroy());upstream.on('error',()=>{if(!res.headersSent)res.writeHead(502,security);res.end();});
 req.on('aborted',()=>upstream.destroy());res.on('close',()=>upstream.destroy());req.pipe(upstream);
});}
if(process.env.APIROMS_PUBLIC_GATEWAY==='1')createGateway().listen(8080,'0.0.0.0');
