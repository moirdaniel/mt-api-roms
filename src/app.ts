import Fastify,{type FastifyRequest,type FastifyReply} from 'fastify';
import swagger from '@fastify/swagger';
import swaggerUi from '@fastify/swagger-ui';
import rateLimit from '@fastify/rate-limit';
import {createHash,randomUUID,timingSafeEqual} from 'node:crypto';
import type {Db,Filter,Document} from 'mongodb';
import {entities,bodySchema,httpField} from './models.js';
import {initializeDatabase,type Stored} from './database.js';
import {cursorDecode,cursorEncode,isId,relativePath,searchLiteral,uuidPattern} from './domain.js';
import type {DownloadManager,TransferJob} from './downloads/manager.js';
import {CatalogSessions,sameLocalOrigin} from './catalog/sessions.js';
import {CatalogService,type Cover} from './catalog/service.js';
import type {FileLayout} from './catalog/organization.js';
import {externalMatches,coverMatches,manualCover} from './catalog/external-matches.js';
import {deletionPreview} from './catalog/deletion-preview.js';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {providerIds,descriptionProviderIds,defaultProviderSettings,defaultDescriptionSettings,readProviderSettings,saveProviderSettings,type ProviderSettings} from './catalog/provider-settings.js';
import {readRomLinks,saveRomLink,sourceInsideRoot,inspectDriveListing} from './catalog/rom-links.js';
import {parseConsoleSources,validateDriveSource,enabledDriveSources,rcloneArgs,verifyDriveStat,type DriveSource} from './downloads/drive-sources.js';
import {driveListing} from './downloads/rclone-reader.js';
import {execFile} from 'node:child_process';import {promisify} from 'node:util';
import {attachmentHeader} from './downloads/filename.js';

export interface AppOptions {db:Db;ownerId:string;adminKey:string;deviceKey:string;initialize?:boolean;logging?:boolean;downloads?:DownloadManager;covers?:Cover[];mediaRoot?:string;layout?:FileLayout[];catalogOrigin?:string}
class Fault extends Error {constructor(public statusCode:number,public code:string,message:string){super(message);}}
const fail=(status:number,code:string,message:string):never=>{throw new Fault(status,code,message);};
const idParams={type:'object',required:['id'],additionalProperties:false,properties:{id:{type:'string',pattern:uuidPattern}}};
const pageQuery={type:'object',additionalProperties:false,properties:{limit:{type:'integer',minimum:1,maximum:60,default:30},cursor:{type:'string',minLength:1,maxLength:1024}}};
const errorSchema={type:'object',additionalProperties:false,required:['error','requestId'],properties:{error:{type:'object',required:['code','message'],properties:{code:{type:'string'},message:{type:'string'}}},requestId:{type:'string'}}};
export function present(doc:Stored,publicAsset=false){
  const {_id,ownerId:_owner,tokenHash:_token,...rest}=doc;
  if(publicAsset)delete rest.storageKey;
  return {id:_id,...rest};
}
export async function buildApp(options:AppOptions){
  if(!isId(options.ownerId)||![options.adminKey,options.deviceKey].every(k=>/^[a-f0-9]{64}$/.test(k))||options.adminKey===options.deviceKey)throw Error('Distinct private lab keys and a valid owner UUID are required');
  if(options.initialize!==false)await initializeDatabase(options.db);
  const {db,ownerId}=options;
  const app=Fastify({logger:options.logging?{redact:['req.headers.authorization','req.headers.cookie','req.url','req.body','res.headers.set-cookie']}:false,bodyLimit:32768,ajv:{customOptions:{removeAdditional:false,coerceTypes:true,useDefaults:true}}});
  const sessions=new CatalogSessions();
  const trustedOrigin=(host:string|undefined,origin:string|undefined)=>sameLocalOrigin(host,origin,options.catalogOrigin);
  const digest=(s:string)=>createHash('sha256').update(s).digest();
  const adminDigest=digest(options.adminKey),deviceDigest=digest(options.deviceKey);
  async function authorize(req:FastifyRequest,admin=false){
    const token=req.headers.authorization;
    if(!token&&!admin&&sessions.valid(req.headers.cookie)){
      if(!['GET','HEAD'].includes(req.method)&&!trustedOrigin(req.headers.host,req.headers.origin))fail(403,'origin_rejected','Origen no permitido');
      return;
    }
    if(!token||!/^Bearer [a-f0-9]{64}$/.test(token))fail(401,'unauthorized','Credencial de API requerida');
    const incoming=digest(token!.slice(7));
    if(timingSafeEqual(incoming,adminDigest))return;
    if(!admin&&timingSafeEqual(incoming,deviceDigest))return;
    fail(admin?403:401,admin?'forbidden':'unauthorized','La credencial no permite esta operacion');
  }
  const admin=async(req:FastifyRequest)=>authorize(req,true);
  const catalog=async(req:FastifyRequest)=>authorize(req,false);
  await app.register(rateLimit,{max:180,timeWindow:60000});
  await app.register(swagger,{openapi:{openapi:'3.0.3',info:{title:'apiRoms',version:'0.3.0',description:'Catalogo personal y descargas verificadas desde Google Drive/rclone o NAS. Rutas por consola. Sin conexion a Aurora.'},components:{securitySchemes:{bearerAuth:{type:'http',scheme:'bearer',description:'Clave local de administrador o dispositivo; no es una sesion del NAS'}}},tags:[{name:'Catalogo'},{name:'Administracion'},{name:'Operacion'},{name:'Descargas'}]}});
  await app.register(swaggerUi,{routePrefix:'/docs',uiConfig:{persistAuthorization:false}});
  app.setErrorHandler((error,_req,reply)=>{
    const e=error as Error&{statusCode?:number;code?:string;validation?:unknown};
    const duplicate=(error as unknown as {code?:number}).code===11000;
    const status=duplicate?409:e.validation?400:e.statusCode&&e.statusCode>=400&&e.statusCode<500?e.statusCode:500;
    const code=duplicate?'duplicate':e.validation?'invalid_request':e instanceof Fault?e.code:status===429?'rate_limited':status<500?'invalid_request':'internal_error';
    const message=duplicate?'Ya existe un registro con esa identidad':e.validation?'Solicitud no valida':e instanceof Fault?e.message:status===429?'Demasiadas solicitudes':status<500?'Solicitud no valida':'Error interno';
    reply.code(status).send({error:{code,message},requestId:reply.request.id});
  });
  app.setNotFoundHandler((req,reply)=>reply.code(404).send({error:{code:'not_found',message:'Ruta no encontrada'},requestId:req.id}));
  app.get('/health/live',{schema:{tags:['Operacion'],summary:'Proceso activo'}},async()=>({ok:true,service:'apiRoms',version:'0.3.0'}));
  app.get('/health/ready',{schema:{tags:['Operacion'],summary:'Conexion a MongoDB'}},async(_req,reply)=>{
    try{await db.command({ping:1},{timeoutMS:2000});return {ok:true};}catch{return reply.code(503).send({ok:false});}
  });
  app.get('/openapi.json',{schema:{hide:true}},async()=>app.swagger());
  const sessionCookie=(value:string,age:number)=>`apiroms_catalog=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${age}`;
  app.post('/catalog/login',{config:{rateLimit:{max:8,timeWindow:60000}},schema:{hide:true,body:{type:'object',additionalProperties:false,required:['key'],properties:{key:{type:'string',pattern:'^[a-f0-9]{64}$'}}}}},async(req,reply)=>{
    if(!trustedOrigin(req.headers.host,req.headers.origin))fail(403,'origin_rejected','Origen no permitido');
    const incoming=digest((req.body as {key:string}).key);if(!timingSafeEqual(incoming,deviceDigest)&&!timingSafeEqual(incoming,adminDigest))fail(401,'unauthorized','Clave de acceso no valida');
    reply.header('Set-Cookie',sessionCookie(sessions.create(),3600)).header('Cache-Control','no-store');return {ok:true};
  });
  app.post('/catalog/logout',{preHandler:catalog,schema:{hide:true,body:{type:'object',additionalProperties:false}}},async(req,reply)=>{
    sessions.remove(req.headers.cookie);reply.header('Set-Cookie',sessionCookie('',0)).header('Cache-Control','no-store');return {ok:true};
  });
  app.post('/api/v1/catalog/access',{preHandler:catalog,schema:{tags:['Catalogo'],security:[{bearerAuth:[]}],summary:'Enlace local de acceso de un solo uso, valido 30 segundos',body:{type:'object',additionalProperties:false}}},async(req,reply)=>{
    if(!trustedOrigin(req.headers.host,req.headers.origin))fail(403,'origin_rejected','Origen no permitido');
    reply.header('Cache-Control','no-store');return {url:'/catalog/enter/'+sessions.access(),expiresIn:30};
  });
  app.get('/catalog/enter/:code',{exposeHeadRoute:false,schema:{hide:true,params:{type:'object',required:['code'],properties:{code:{type:'string',pattern:'^[a-f0-9]{64}$'}}}}},async(req,reply)=>{
    if(!trustedOrigin(req.headers.host,undefined)||!sessions.consumeAccess((req.params as {code:string}).code))fail(401,'expired_access','El acceso caduco; vuelve a iniciar sesion');
    reply.header('Set-Cookie',sessionCookie(sessions.create(),3600)).header('Cache-Control','no-store').header('Referrer-Policy','no-referrer');return reply.redirect('/catalog/',303);
  });
  const staticFiles:Record<string,[string,string]>={
    '/catalog/':['web/consoles.html','text/html; charset=utf-8'],
    '/catalog/app.js':['web/app.js','text/javascript; charset=utf-8'],
    '/catalog/providers.js':['web/providers.js','text/javascript; charset=utf-8'],
    '/catalog/rom-links.js':['web/rom-links.js','text/javascript; charset=utf-8'],
    '/catalog/play':['web/play.html','text/html; charset=utf-8'],
    '/catalog/play-snes':['web/snes.html','text/html; charset=utf-8'],
    '/catalog/play-genesis':['web/genesis.html','text/html; charset=utf-8'],
    '/catalog/play-n64':['web/n64.html','text/html; charset=utf-8'],
    '/catalog/play-gba':['web/gba.html','text/html; charset=utf-8'],
    '/catalog/play-gb':['web/gb.html','text/html; charset=utf-8'],
    '/catalog/play-gbc':['web/gbc.html','text/html; charset=utf-8'],
    '/catalog/play-retro':['web/retro.html','text/html; charset=utf-8'],
    '/catalog/retro.js':['web/retro.js','text/javascript; charset=utf-8'],
    '/catalog/retro-engine.mjs':['web/retro-engine.mjs','text/javascript; charset=utf-8'],
    '/catalog/retro-controls.mjs':['web/retro-controls.mjs','text/javascript; charset=utf-8'],
    '/catalog/retro-systems.mjs':['web/retro-systems.mjs','text/javascript; charset=utf-8'],
    '/catalog/retro-archive.js':['web/retro-archive.js','text/javascript; charset=utf-8'],
    '/catalog/retro.css':['web/retro.css','text/css; charset=utf-8'],
    '/catalog/play-nds':['web/nds.html','text/html; charset=utf-8'],
    '/catalog/nds.js':['web/nds.js','text/javascript; charset=utf-8'],
    '/catalog/nds-core.mjs':['web/nds-core.mjs','text/javascript; charset=utf-8'],
    '/catalog/nds-engine.mjs':['web/nds-engine.mjs','text/javascript; charset=utf-8'],
    '/catalog/nds-input.mjs':['web/nds-input.mjs','text/javascript; charset=utf-8'],
    '/catalog/nds-unpack.js':['web/nds-unpack.js','text/javascript; charset=utf-8'],
    '/catalog/nds-audio-worklet.js':['web/nds-audio-worklet.js','text/javascript; charset=utf-8'],
    '/catalog/vendor/nds/pilas-melonds-core.js':['web/vendor/nds/pilas-melonds-core.js','text/javascript; charset=utf-8'],
    '/catalog/vendor/nds/pilas-melonds-core.wasm':['web/vendor/nds/pilas-melonds-core.wasm','application/wasm'],
    '/catalog/vendor/nds/LICENSE':['web/vendor/nds/LICENSE','text/plain; charset=utf-8'],
    '/catalog/gb.js':['web/gb.js','text/javascript; charset=utf-8'],
    '/catalog/gb-core.mjs':['web/gb-core.mjs','text/javascript; charset=utf-8'],
    '/catalog/gb-unpack.js':['web/gb-unpack.js','text/javascript; charset=utf-8'],
    '/catalog/gba.js':['web/gba.js','text/javascript; charset=utf-8'],
    '/catalog/gba-core.mjs':['web/gba-core.mjs','text/javascript; charset=utf-8'],
    '/catalog/gba-unpack.js':['web/gba-unpack.js','text/javascript; charset=utf-8'],
    '/catalog/online.js':['web/online.js','text/javascript; charset=utf-8'],
    '/catalog/online.css':['web/online.css','text/css; charset=utf-8'],
    '/catalog/n64.js':['web/n64.js','text/javascript; charset=utf-8'],
    '/catalog/n64-core.mjs':['web/n64-core.mjs','text/javascript; charset=utf-8'],
    '/catalog/n64-engine.mjs':['web/n64-engine.mjs','text/javascript; charset=utf-8'],
    '/catalog/n64-input.mjs':['web/n64-input.mjs','text/javascript; charset=utf-8'],
    '/catalog/n64-unpack.js':['web/n64-unpack.js','text/javascript; charset=utf-8'],
    '/catalog/n64-audio-worklet.js':['web/n64-audio-worklet.js','text/javascript; charset=utf-8'],
    '/catalog/genesis.js':['web/genesis.js','text/javascript; charset=utf-8'],
    '/catalog/genesis-core.mjs':['web/genesis-core.mjs','text/javascript; charset=utf-8'],
    '/catalog/genesis-engine.mjs':['web/genesis-engine.mjs','text/javascript; charset=utf-8'],
    '/catalog/genesis-loader.mjs':['web/genesis-loader.mjs','text/javascript; charset=utf-8'],
    '/catalog/genesis-unpack.js':['web/genesis-unpack.js','text/javascript; charset=utf-8'],
    '/catalog/snes.js':['web/snes.js','text/javascript; charset=utf-8'],
    '/catalog/snes-core.mjs':['web/snes-core.mjs','text/javascript; charset=utf-8'],
    '/catalog/snes-unpack.js':['web/snes-unpack.js','text/javascript; charset=utf-8'],
    '/catalog/play.js':['web/play.js','text/javascript; charset=utf-8'],
    '/catalog/play.css':['web/play.css','text/css; charset=utf-8'],
    '/catalog/play-ui.css':['web/play-ui.css','text/css; charset=utf-8'],
    '/catalog/play-core.mjs':['web/play-core.mjs','text/javascript; charset=utf-8'],
    '/catalog/play-video.mjs':['web/play-video.mjs','text/javascript; charset=utf-8'],
    '/catalog/play-audio.mjs':['web/play-audio.mjs','text/javascript; charset=utf-8'],
    '/catalog/nes-audio-worklet.js':['web/nes-audio-worklet.js','text/javascript; charset=utf-8'],
    '/catalog/play-store.mjs':['web/play-store.mjs','text/javascript; charset=utf-8'],
    '/catalog/play-unpack.js':['web/play-unpack.js','text/javascript; charset=utf-8'],
    '/catalog/vendor/jsnes.js':['node_modules/jsnes/dist/jsnes.min.js','text/javascript; charset=utf-8'],
    '/catalog/vendor/fflate.js':['node_modules/fflate/umd/index.js','text/javascript; charset=utf-8'],
    '/catalog/vendor/jsnes-license.txt':['node_modules/jsnes/LICENSE','text/plain; charset=utf-8'],
    '/catalog/app.css':['web/app.css','text/css; charset=utf-8'],
    '/catalog/catalog-details.css':['web/catalog-details.css','text/css; charset=utf-8'],
    '/catalog/themes.css':['web/themes.css','text/css; charset=utf-8'],
    '/catalog/lucide.js':['node_modules/lucide/dist/umd/lucide.min.js','text/javascript; charset=utf-8'],
    '/catalog/consoles.png':['web/consoles.png','image/png'],
  };
  for(const name of ['snes9x.core.js','snes9x.config.js','snes9x.options.js','snes9x.menu.js','engine-specs.js','snes9x.js','snes9x.wasm'])staticFiles['/catalog/vendor/snes/'+name]=['node_modules/@wasm-gaming/snes9x-wasm/dist/snes9x/'+name,name.endsWith('.wasm')?'application/wasm':'text/javascript; charset=utf-8'];
  for(const name of ['mgba.core.js','mgba.config.js','mgba.options.js','mgba.zip.js','engine-specs.js','mgba.js','mgba.wasm'])staticFiles['/catalog/vendor/gba/'+name]=['node_modules/@wasm-gaming/mgba-wasm/dist/mgba/'+name,name.endsWith('.wasm')?'application/wasm':'text/javascript; charset=utf-8'];
  for(const name of ['blastem.sdk.js','blastem.controls.js','blastem.options.js','blastem.video.js','engine-specs.js','blastem.js','blastem.wasm','LICENSE','THIRD_PARTY_NOTICES.md'])staticFiles['/catalog/vendor/genesis/'+name]=['node_modules/@wasm-gaming/blastem-wasm/dist/blastem/'+name,name.endsWith('.wasm')?'application/wasm':name.endsWith('.js')?'text/javascript; charset=utf-8':'text/plain; charset=utf-8'];
  for(const [name,mime]of [['n64wasm.js','text/javascript; charset=utf-8'],['n64wasm.wasm','application/wasm'],['assets.zip','application/zip'],['LICENSE','text/plain; charset=utf-8'],['GPL-LICENSE','text/plain; charset=utf-8'],['SOURCE.json','application/json']])staticFiles['/catalog/vendor/n64/'+name]=['web/vendor/n64/'+name,mime];
  app.get('/catalog/hardware/:name',{schema:{hide:true,params:{type:'object',required:['name'],properties:{name:{type:'string',pattern:'^[a-z0-9]{1,30}\\.png$'}}}}},async(req,reply)=>{
    try{return reply.type('image/png').header('X-Content-Type-Options','nosniff').header('Cache-Control','public, max-age=86400').send(await readFile(resolve('web/hardware',(req.params as {name:string}).name)));}catch{return reply.code(404).send({error:'image_not_found'});}
  });
  app.get('/catalog',{schema:{hide:true}},async(_req,reply)=>reply.redirect('/catalog/'));
  try{const manifest=JSON.parse(await readFile(resolve('web/vendor/retro/manifest.json'),'utf8')) as {version:string;files:{path:string;sha256:string}[]};if(manifest.version!=='4.2.3'||!Array.isArray(manifest.files)||manifest.files.length>1000)throw Error('Invalid retro vendor manifest');for(const item of manifest.files){if(!/^(?:[A-Za-z0-9_-]+\/)*[A-Za-z0-9_.-]+$/.test(item.path)||item.path.includes('..')||!/^[a-f0-9]{64}$/.test(item.sha256))throw Error('Invalid retro vendor file');const suffix=item.path.split('.').at(-1),mime=suffix==='js'?'text/javascript; charset=utf-8':suffix==='css'?'text/css; charset=utf-8':suffix==='json'?'application/json':suffix==='wasm'?'application/wasm':item.path.endsWith('.data')?'application/octet-stream':'text/plain; charset=utf-8';staticFiles['/catalog/vendor/retro/'+item.path]=['web/vendor/retro/'+item.path,mime];}}catch(error){if((error as NodeJS.ErrnoException).code!=='ENOENT')throw error;}
  for(const [route,[file,mime]] of Object.entries(staticFiles))app.get(route,{schema:{hide:true}},async(_req,reply)=>{
    reply.type(mime).header('X-Content-Type-Options','nosniff').header('Referrer-Policy','no-referrer').header('Cache-Control',mime.startsWith('text/')?'no-store':'private, max-age=300');
    if(mime.startsWith('text/html'))reply.header('Content-Security-Policy',route==='/catalog/play-retro'?"default-src 'self'; script-src 'self' 'unsafe-eval' blob:; worker-src 'self' blob:; connect-src 'self' blob:; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'":['/catalog/play-snes','/catalog/play-genesis','/catalog/play-n64','/catalog/play-gba','/catalog/play-gb','/catalog/play-gbc','/catalog/play-nds','/catalog/play-retro'].includes(route)?"default-src 'self'; script-src 'self' 'wasm-unsafe-eval' blob:; worker-src 'self' blob:; connect-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' blob:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'":route==='/catalog/play'?"default-src 'self'; script-src 'self' blob:; worker-src 'self' blob:; connect-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' blob:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'":"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' blob:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'");
    return reply.send(await readFile(resolve(file)));
  });
  const gallery=new CatalogService(db,ownerId,options.downloads,options.covers,options.mediaRoot,options.layout);
  const providerRoot=process.env.PROVIDER_SETTINGS_ROOT;
  const linkContext=async(id:string)=>{if(!providerRoot||!options.mediaRoot||!process.env.CONSOLE_SOURCES_FILE||!process.env.RCLONE_CONFIG_FILE)fail(503,'links_disabled','Revision de origen no habilitada');const file=await gallery.detail(id);if(!file)fail(404,'not_found','Archivo no encontrado');const links=await readRomLinks(providerRoot!),manifest=JSON.parse(await readFile(resolve(options.mediaRoot!,'drive-sources.json'),'utf8')) as DriveSource[],raw=links.items[id]?.source??manifest.find(s=>s.artifactId===id);if(!raw)fail(409,'no_drive_source','Este archivo no tiene un origen Drive revisable');const source=validateDriveSource(raw),settings=parseConsoleSources(JSON.parse(await readFile(process.env.CONSOLE_SOURCES_FILE!,'utf8'))),consoleConfig=settings.consoles.find(c=>c.enabled&&c.key===source.consoleKey);if(!consoleConfig)fail(409,'console_source_disabled','Origen de consola deshabilitado');if(source.byteSize!==file!.byteSize)fail(409,'source_changed','Tamano de origen distinto; requiere revision');return {file:file!,source,settings,roots:consoleConfig!.roots,links};};
  app.get('/api/v1/admin/rom-links/:id',{preHandler:admin,schema:{params:idParams}},async req=>{const c=await linkContext((req.params as {id:string}).id);return {state:c.links.items[c.file.id]?.state??'unknown',checkedAt:c.links.items[c.file.id]?.checkedAt??null,filename:c.file.filename,roots:c.roots.map((r,index)=>({index,label:r.remote+':'+(r.path||'/'),current:sourceInsideRoot(c.source,r)}))};});
  const linkCandidates=new Map<string,{source:DriveSource;expiresAt:number;filename:string}>();let linkScanBusy=false;
  app.post('/api/v1/admin/rom-links/:id/scan',{preHandler:admin,config:{rateLimit:{max:2,timeWindow:60000}},schema:{params:idParams,body:{type:'object',additionalProperties:false,required:['rootIndex'],properties:{rootIndex:{type:'integer',minimum:0,maximum:7}}}}},async req=>{
    if(linkScanBusy)fail(409,'scan_busy','Hay otra revision de carpeta en curso');const c=await linkContext((req.params as {id:string}).id),root=c.roots[(req.body as {rootIndex:number}).rootIndex];if(!root)fail(400,'invalid_root','Carpeta no configurada');linkScanBusy=true;
    try{let files;try{files=await driveListing(root,process.env.RCLONE_CONFIG_FILE!);}catch{if(sourceInsideRoot(c.source,root)){const saved=await saveRomLink(providerRoot!,c.file.id,{state:'offline',reason:'provider_or_access_unavailable',checkedAt:new Date().toISOString(),source:c.source});if(saved)options.downloads?.setSourceLinks(saved);gallery.invalidate();}fail(503,'source_offline','No se pudo listar la fuente; no se marca como perdida');}
      const result=inspectDriveListing(c.source,root,files,c.file.format);if(result.state!=='unknown'||sourceInsideRoot(c.source,root)){const saved=await saveRomLink(providerRoot!,c.file.id,{state:result.state,reason:result.reason,checkedAt:new Date().toISOString(),source:result.source??c.source});if(!saved)return fail(409,'links_busy','Otra actualizacion esta en curso');options.downloads?.setSourceLinks(saved);gallery.invalidate();}
      for(const [token,item] of linkCandidates)if(item.expiresAt<Date.now())linkCandidates.delete(token);
      const candidates=result.candidates.slice(0,50).map(source=>{const token=createHash('sha256').update(randomUUID()).digest('hex');if(linkCandidates.size>=200)fail(429,'candidate_limit','Demasiadas revisiones pendientes');linkCandidates.set(token,{source,expiresAt:Date.now()+300000,filename:c.file.filename});return {token,filename:source.path.split('/').at(-1),path:source.path,byteSize:source.byteSize,evidence:'same_platform_size_md5'};});return {state:result.state,checkedAt:new Date().toISOString(),candidates,identityPreserved:true};
    }finally{linkScanBusy=false;}
  });
  app.post('/api/v1/admin/rom-links/:id/confirm',{preHandler:admin,config:{rateLimit:{max:6,timeWindow:60000}},schema:{params:idParams,body:{type:'object',additionalProperties:false,required:['token','filename'],properties:{token:{type:'string',pattern:'^[a-f0-9]{64}$'},filename:{type:'string',minLength:1,maxLength:255}}}}},async req=>{
    const id=(req.params as {id:string}).id,body=req.body as {token:string;filename:string},candidate=linkCandidates.get(body.token);if(!candidate||candidate.expiresAt<Date.now()||candidate.source.artifactId!==id||candidate.filename!==body.filename)fail(409,'expired_candidate','Candidato caducado o confirmacion distinta');const c=await linkContext(id),source=candidate!.source;if(source.md5!==c.source.md5||source.byteSize!==c.source.byteSize||!enabledDriveSources([source],c.settings).length)fail(409,'source_changed','El origen cambio; revisa de nuevo');
    try{const result=await promisify(execFile)('rclone',rcloneArgs('stat',source,process.env.RCLONE_CONFIG_FILE!),{maxBuffer:1024*1024,timeout:60000});verifyDriveStat(JSON.parse(result.stdout),source);}catch{fail(409,'candidate_changed','No se pudo verificar nuevamente el archivo; no se cambio el enlace');}
    const saved=await saveRomLink(providerRoot!,id,{state:'available',checkedAt:new Date().toISOString(),reason:'confirmed_same_size_md5',source});if(!saved)return fail(409,'links_busy','Otra actualizacion esta en curso');options.downloads?.setSourceLinks(saved);gallery.invalidate();linkCandidates.delete(body.token);return {id,state:'available',identityPreserved:true,romWrites:0};
  });
  app.get('/api/v1/catalog/description-settings',{preHandler:catalog},async(_req,reply)=>{
    reply.header('Cache-Control','no-store');const data=providerRoot?await readProviderSettings(providerRoot,'descriptions'):{revision:0,platforms:{} as Record<string,ProviderSettings>};
    const coversPath='../scripts/lib/missing-covers.mjs',descriptionsPath='../scripts/lib/descriptions.mjs',reviewedPath='../scripts/lib/reviewed-metadata.mjs';
    const {coverPlatformKey}=await import(coversPath),{descriptionPlatformNames}=await import(descriptionsPath),{reviewedMetadataKey}=await import(reviewedPath);
    const rows=await db.collection<Stored>('platforms').find({ownerId,enabled:true},{projection:{name:1}}).sort({name:1}).toArray();
    const states:Record<string,unknown>={};try{const c=JSON.parse(await readFile('/provider-cache/wikimedia-cooldown.json','utf8'));states.wikimedia={paused:c.nextAttemptAt>Date.now(),nextAttemptAt:c.nextAttemptAt,status:c.status,apiCode:c.apiCode};}catch{states.wikimedia={paused:false};}
    let worker:Record<string,unknown>={};if(options.mediaRoot)try{const m=JSON.parse(await readFile(resolve(options.mediaRoot,'metadata.json'),'utf8')),p=m.taskPauses?.descriptions;worker={phase:p?'waiting':m.progress?.phase,newCovers:m.progress?.descriptionQueries??0,settingsRevision:m.descriptionSettingsRevision??0,updatedAt:m.progress?.updatedAt,problem:p?.problem??null,nextAttemptAt:p?.nextAttemptAt??null};}catch{}
    states.gametdb={paused:false,cached:true};return {revision:data.revision,writable:!!providerRoot,states,worker,platforms:rows.map(p=>{const name=String(p.name),key=coverPlatformKey(name)??reviewedMetadataKey(name),supported=[...(descriptionPlatformNames[key]?['wikidata','wikipedia']:[]),...(['GameCube','Wii'].includes(name)?['gametdb']:[])];return {id:p._id,name,supported,settings:data.platforms[name]??defaultDescriptionSettings()};})};
  });
  app.put('/api/v1/admin/description-settings/:id',{preHandler:admin,schema:{params:idParams,body:{type:'object',additionalProperties:false,required:['revision','enabled','maxPerBatch','intervalSeconds','providers'],properties:{revision:{type:'integer',minimum:0},enabled:{type:'boolean'},maxPerBatch:{type:'integer',minimum:1,maximum:20},intervalSeconds:{type:'integer',minimum:7,maximum:60},providers:{type:'object',additionalProperties:false,required:[...descriptionProviderIds],properties:Object.fromEntries(descriptionProviderIds.map(k=>[k,{type:'boolean'}]))}}}}},async(req,reply)=>{
    if(!providerRoot)fail(503,'settings_disabled','Configuracion no habilitada');const p=await db.collection<Stored>('platforms').findOne({_id:(req.params as {id:string}).id,ownerId,enabled:true});if(!p)fail(404,'not_found','Consola no encontrada');const {revision,...settings}=req.body as ProviderSettings&{revision:number};if(settings.providers.wikipedia&&!settings.providers.wikidata)fail(400,'identity_required','Wikipedia requiere Wikidata para verificar juego y consola');const next=await saveProviderSettings(providerRoot!,String(p!.name),settings,revision,'descriptions');if(next===null)fail(409,'settings_changed','La configuracion cambio; actualiza antes de guardar');reply.header('Cache-Control','no-store');return {revision:next,applies:'next-batch'};
  });
  app.get('/api/v1/catalog/provider-settings',{preHandler:catalog},async(_req,reply)=>{
    reply.header('Cache-Control','no-store');const data=providerRoot?await readProviderSettings(providerRoot):{revision:0,platforms:{} as Record<string,ProviderSettings>};
    const modulePath='../scripts/lib/missing-covers.mjs';const {coverRepository}=await import(modulePath);
    const platforms=await db.collection<Stored>('platforms').find({ownerId,enabled:true},{projection:{name:1}}).sort({name:1}).toArray();
    const states:Record<string,unknown>={};for(const family of ['github','github-api','gametdb'])try{const c=JSON.parse(await readFile(resolve('/provider-cache',family+'-cooldown.json'),'utf8'));states[family]={nextAttemptAt:c.nextAttemptAt,status:c.status,paused:c.nextAttemptAt>Date.now()};}catch{states[family]={paused:false};}
    let worker:Record<string,unknown>={};if(options.mediaRoot)try{const w=JSON.parse(await readFile(resolve(options.mediaRoot,'cover-task.json'),'utf8'));worker={phase:w.phase,newCovers:w.newCovers,settingsRevision:w.settingsRevision??0,updatedAt:w.updatedAt,problem:w.problem??null};}catch{}
    return {revision:data.revision,writable:!!providerRoot,states,worker,platforms:platforms.map(p=>{const name=String(p.name),supported=[...(coverRepository(name)?['libretro']:[]),...(['GameCube','Wii','PlayStation 3','PS3'].includes(name)?['gametdb']:[]),...(name==='MAME'?['mame2003','mame2010','mame2015']:[])];return {id:p._id,name,supported,settings:data.platforms[name]??defaultProviderSettings()};})};
  });
  app.put('/api/v1/admin/provider-settings/:id',{preHandler:admin,schema:{params:idParams,body:{type:'object',additionalProperties:false,required:['revision','enabled','maxPerBatch','intervalSeconds','providers'],properties:{revision:{type:'integer',minimum:0},enabled:{type:'boolean'},maxPerBatch:{type:'integer',minimum:1,maximum:12},intervalSeconds:{type:'integer',minimum:7,maximum:60},providers:{type:'object',additionalProperties:false,required:[...providerIds],properties:Object.fromEntries(providerIds.map(k=>[k,{type:'boolean'}]))}}}}},async(req,reply)=>{
    if(!providerRoot)fail(503,'settings_disabled','Configuracion no habilitada');const p=await db.collection<Stored>('platforms').findOne({_id:(req.params as {id:string}).id,ownerId,enabled:true});if(!p)fail(404,'not_found','Consola no encontrada');
    const {revision,...settings}=req.body as ProviderSettings&{revision:number};const next=await saveProviderSettings(providerRoot!,String(p!.name),settings,revision);if(next===null)fail(409,'settings_changed','La configuracion cambio; actualiza antes de guardar');reply.header('Cache-Control','no-store');return {revision:next,applies:'next-batch'};
  });
  const previewDeletion=async(id:string)=>{const file=await gallery.detail(id);if(!file)fail(404,'not_found','Archivo no encontrado');const group=await gallery.groupedDetail(id);let sources=[];if(options.mediaRoot){const bytes=await readFile(resolve(options.mediaRoot,'drive-sources.json'));if(bytes.length>32*1024*1024)fail(409,'manifest_invalid','Manifiesto no valido');sources=JSON.parse(bytes.toString());if(!Array.isArray(sources))fail(409,'manifest_invalid','Manifiesto no valido');}return deletionPreview(file!,sources,group?.versions??[]);};
  app.get('/api/v1/admin/rom-deletions/:id/preview',{preHandler:admin,config:{rateLimit:{max:6,timeWindow:60000}},schema:{tags:['Administracion'],params:idParams}},req=>previewDeletion((req.params as {id:string}).id));
  app.post('/api/v1/admin/rom-deletions/:id/confirm',{preHandler:admin,schema:{tags:['Administracion'],params:idParams,body:{type:'object',additionalProperties:false,required:['filename','fingerprint'],properties:{filename:{type:'string',minLength:1,maxLength:255},fingerprint:{type:'string',pattern:'^[a-f0-9]{64}$'}}}}},async req=>{const plan=await previewDeletion((req.params as {id:string}).id),body=req.body as {filename:string;fingerprint:string};if(body.filename!==plan.filename||body.fingerprint!==plan.fingerprint)fail(409,'preview_changed','El archivo o la confirmacion cambiaron. Revisa de nuevo.');fail(409,plan.blockedReason,'Eliminacion bloqueada: Google Drive permanece en solo lectura. No se borro ningun registro ni archivo.');});
  app.addHook('onResponse',(req,reply,done)=>{if(!['GET','HEAD'].includes(req.method)&&req.url.startsWith('/api/v1/admin/')&&reply.statusCode<400)gallery.invalidate();done();});
  app.get('/api/v1/catalog/manual-covers/:token',{preHandler:catalog,config:{rateLimit:{max:20,timeWindow:60000}},schema:{hide:true,params:{type:'object',required:['token'],properties:{token:{type:'string',pattern:'^[a-f0-9]{64}$'}}}}},async(req,reply)=>{try{return reply.type('image/png').header('X-Content-Type-Options','nosniff').header('Cache-Control','private, max-age=3600').send(await manualCover((req.params as {token:string}).token));}catch{return reply.code(503).send({error:{code:'provider_paused',message:'Portada no disponible; vuelve a buscar mas tarde.'},requestId:req.id});}});
  app.get('/api/v1/catalog/cover-matches',{preHandler:catalog,config:{rateLimit:{max:4,timeWindow:60000}},schema:{querystring:{type:'object',additionalProperties:false,required:['q','platformId'],properties:{q:{type:'string',minLength:1,maxLength:100},platformId:{type:'string',pattern:uuidPattern}}}}},async(req)=>{const q=req.query as {q:string;platformId:string};const p=await db.collection<Stored>('platforms').findOne({_id:q.platformId,ownerId,enabled:true});if(!p)fail(404,'not_found','Consola no encontrada');return coverMatches(q.q,String(p!.name));});
  app.get('/api/v1/catalog/external-matches',{preHandler:catalog,config:{rateLimit:{max:4,timeWindow:60000}},schema:{tags:['Catalogo'],querystring:{type:'object',additionalProperties:false,required:['q','platformId'],properties:{q:{type:'string',minLength:1,maxLength:100},platformId:{type:'string',pattern:uuidPattern}}}}},async(req,reply)=>{
    const q=req.query as {q:string;platformId:string};const platform=await db.collection<Stored>('platforms').findOne({_id:q.platformId,ownerId,enabled:true});if(!platform)fail(404,'not_found','Consola no encontrada');
    try{return await externalMatches(q.q,String(platform!.name));}catch{return reply.code(503).send({error:{code:'provider_paused',message:'Proveedor no disponible o en pausa. Conservamos la ficha actual.'},requestId:req.id});}
  });
  const galleryQuery={type:'object',additionalProperties:false,properties:{q:{type:'string',maxLength:100},platformId:{type:'string',pattern:uuidPattern},platformGroup:{type:'string',enum:['sega16']},status:{type:'string',enum:['all','available','downloaded','missing','offline','unknown'],default:'all'},metadata:{type:'string',enum:['all','covered','described','missing-cover','missing-description'],default:'all'},page:{type:'integer',minimum:1,maximum:1000,default:1},limit:{type:'integer',minimum:1,maximum:48,default:24},sort:{type:'string',enum:['title','covers'],default:'covers'}}};
  app.get('/api/v1/catalog/summary',{preHandler:catalog,schema:{tags:['Catalogo'],security:[{bearerAuth:[]}],summary:'Recuentos reales por consola y estado de archivos'}},()=>gallery.summary());
  app.get('/api/v1/catalog/downloads',{preHandler:catalog,schema:{tags:['Catalogo'],security:[{bearerAuth:[]}],summary:'Transferencias con titulo y consola visibles'}},async()=>({items:await gallery.jobs()}));
  app.get('/api/v1/catalog/grouped',{preHandler:catalog,schema:{tags:['Catalogo'],security:[{bearerAuth:[]}],summary:'Juegos agrupados con varias ROMs; conserva los IDs de archivo',querystring:galleryQuery}},req=>gallery.grouped(req.query as {page:number;limit:number}));
  app.get('/api/v1/catalog/grouped/:id',{preHandler:catalog,schema:{tags:['Catalogo'],security:[{bearerAuth:[]}],summary:'Ficha agrupada con todas las versiones y sus descargas independientes',params:idParams}},async req=>{const result=await gallery.groupedDetail((req.params as {id:string}).id);if(!result)fail(404,'not_found','Juego no encontrado');return result;});
  app.get('/api/v1/catalog',{preHandler:catalog,schema:{tags:['Catalogo'],security:[{bearerAuth:[]}],summary:'Catalogo visual paginado; una entrada por archivo',querystring:galleryQuery}},req=>gallery.list(req.query as {page:number;limit:number;platformId?:string;q?:string;status?:string;sort?:string}));
  app.get('/api/v1/catalog/covers/:alias',{preHandler:catalog,config:{rateLimit:{max:600,timeWindow:60000}},schema:{tags:['Catalogo'],security:[{bearerAuth:[]}],summary:'Portada local con asociacion verificada',params:{type:'object',required:['alias'],properties:{alias:{type:'string',pattern:'^[a-f0-9]{64}$'}}}}},async(req,reply)=>{
    const variant=(req.query as {variant?:string}).variant;
    if(variant!==undefined&&!['thumbnail','detail'].includes(variant))return fail(400,'invalid_variant','Variante de imagen no valida');
    const image=await gallery.cover((req.params as {alias:string}).alias,variant as 'thumbnail'|'detail'|undefined);if(!image)fail(404,'not_found','Portada no disponible');
    reply.header('Cache-Control','private, max-age=3600').header('ETag','"'+image!.etag+'"').header('X-Content-Type-Options','nosniff');if(req.headers['if-none-match']==='"'+image!.etag+'"')return reply.code(304).send();return reply.type(image!.mime).send(image!.bytes);
  });
  app.get('/api/v1/catalog/:id',{preHandler:catalog,schema:{tags:['Catalogo'],security:[{bearerAuth:[]}],summary:'Ficha de archivo y disponibilidad real',params:idParams}},async req=>{
    const item=await gallery.detail((req.params as {id:string}).id);if(!item)fail(404,'not_found','Archivo no encontrado');return item;
  });
  app.get('/api/v1/capabilities',{preHandler:catalog,schema:{tags:['Operacion'],security:[{bearerAuth:[]}],summary:'Capacidades reales de esta version'}},async()=>({catalog:true,metadataAdministration:true,downloads:!!options.downloads,preparations:false,oauth:false,devicePairing:false,mediaContent:false,auroraIntegration:false,database:'mongodb'}));
  const responseFor=(name:string,publicAsset=false)=>({type:'object',properties:{id:{type:'string',pattern:uuidPattern},version:{type:'integer'},createdAt:{type:'string',format:'date-time'},updatedAt:{type:'string',format:'date-time'},...Object.fromEntries(Object.entries(entities[name].properties).filter(([k])=>!publicAsset||k!=='storageKey').map(([k,v])=>[k,httpField(v)]))}});
  const errors={400:errorSchema,401:errorSchema,403:errorSchema,404:errorSchema,409:errorSchema,412:errorSchema,422:errorSchema,428:errorSchema,429:errorSchema};
  async function owned(name:string,id:string){return db.collection<Stored>(name).findOne({_id:id,ownerId},{maxTimeMS:2000});}
  async function references(name:string,data:Record<string,unknown>,existing?:Stored){
    const merged={...existing,...data};
    if(name==='catalogEdits'&&merged.groupWithArtifactId){
      if(merged.groupWithArtifactId===merged.artifactId)fail(422,'invalid_reference','No se puede unir un archivo consigo mismo');
      const a=await gallery.detail(String(merged.artifactId)),b=await gallery.detail(String(merged.groupWithArtifactId));
      if(!a||!b)fail(422,'invalid_reference','Las versiones deben estar visibles en esta biblioteca');
    }
    for(const [field,target] of Object.entries(entities[name].refs??{})){
      const value=merged[field];if(value!=null&&!await owned(target,String(value)))fail(422,'invalid_reference','Referencia inexistente o fuera de esta biblioteca');
    }
    if(name==='variants'){
      if(merged.kind==='original'&&merged.baseVariantId)fail(422,'invalid_variant','Una variante original no tiene variante base');
      if(merged.kind==='translation'||merged.kind==='mod'){
        const base=merged.baseVariantId?await owned('variants',String(merged.baseVariantId)):null;
        if(!base||base.kind!=='original'||base.releaseId!==merged.releaseId)fail(422,'invalid_variant','Traducciones y mods requieren una variante original de la misma edicion');
      }
      if(merged.languageEvidence==='verified'&&(!(merged.languages instanceof Array)||!merged.languages.length))fail(422,'invalid_language','Indica los idiomas confirmados');
    }
    if(name==='libraries'){
      const seen=new Set<string>();
      for(const root of (merged.roots??[]) as {accountId:string;folderId:string}[]){
        if(!await owned('sourceAccounts',root.accountId))fail(422,'invalid_reference','Origen no encontrado');
        const key=root.accountId+'/'+root.folderId;if(seen.has(key))fail(422,'duplicate_root','Carpeta repetida');seen.add(key);
      }
    }
    try{
      if(name==='sourceLocations')relativePath(String(merged.relativePath));
      if(name==='assets')relativePath(String(merged.storageKey));
      if(name==='artifactParts')relativePath(String(merged.filename));
    }catch{fail(422,'unsafe_path','Ruta relativa no valida');}
  }
  async function visibleRelease(id:string){
    const release=await owned('releases',id);
    if(!release?.published)fail(404,'not_found','Edicion no encontrada');
    const game=await owned('games',String(release!.gameId)),platform=await owned('platforms',String(release!.platformId));
    if(!game?.published||!platform?.enabled)fail(404,'not_found','Edicion no encontrada');
    return release!;
  }
  async function visibleVariant(id:string){const variant=await owned('variants',id);if(!variant)fail(404,'not_found','Variante no encontrada');await visibleRelease(String(variant!.releaseId));return variant!;}
  function pagination(req:FastifyRequest,name:string,filter:Record<string,unknown>={}){
    const q=req.query as {limit?:number;cursor?:string;q?:string;platformId?:string};
    const scope=digest(JSON.stringify([ownerId,name,filter,q.q??'',q.platformId??''])).toString('hex');
    let after:string|undefined;
    try{if(q.cursor)after=cursorDecode(q.cursor,scope);}catch{fail(400,'invalid_cursor','Cursor no valido para este filtro');}
    return {limit:q.limit??30,scope,match:{ownerId,...filter,...(after?{_id:{$gt:after}}:{})}};
  }
  function envelope(rows:Stored[],limit:number,scope:string){
    const extra=rows.length>limit,items=rows.slice(0,limit);
    return {items:items.map(d=>present(d)),nextCursor:extra?cursorEncode(items.at(-1)!._id,scope):null,limit};
  }
  const pageResponse=(name:string)=>({type:'object',properties:{items:{type:'array',items:responseFor(name)},nextCursor:{type:['string','null']},limit:{type:'integer'}}});
  for(const [name,entity] of Object.entries(entities)){
    if(!entity.writable)continue;
    const prefix='/api/v1/admin/'+name.replace(/[A-Z]/g,c=>'-'+c.toLowerCase());
    const common={tags:['Administracion'],security:[{bearerAuth:[]}]};
    app.get(prefix,{preHandler:admin,schema:{...common,summary:'Listar '+name+' de la biblioteca administrada',querystring:pageQuery,response:{200:pageResponse(name),...errors}}},async req=>{
      const p=pagination(req,name);const rows=await db.collection<Stored>(name).find(p.match).sort({_id:1}).limit(p.limit+1).maxTimeMS(2000).toArray();return envelope(rows,p.limit,p.scope);
    });
    app.get(prefix+'/:id',{preHandler:admin,schema:{...common,summary:'Consultar '+name,params:idParams,response:{200:responseFor(name),...errors}}},async(req,reply)=>{
      const doc=await owned(name,(req.params as {id:string}).id);if(!doc)fail(404,'not_found','Registro no encontrado');reply.header('ETag','"'+doc!.version+'"');return present(doc!);
    });
    app.post(prefix,{preHandler:admin,schema:{...common,summary:'Crear metadatos de '+name,body:bodySchema(name),response:{201:responseFor(name),...errors}}},async(req,reply)=>{
      const body=req.body as Record<string,unknown>;await references(name,body);
      const now=new Date();const doc={...body,_id:randomUUID(),ownerId,createdAt:now,updatedAt:now,version:1} as Stored;
      await db.collection<Stored>(name).insertOne(doc);reply.code(201).header('Location',prefix+'/'+doc._id).header('ETag','"1"');return present(doc);
    });
    if(!Object.keys(bodySchema(name,true).properties).length)continue;
    app.patch(prefix+'/:id',{preHandler:admin,schema:{...common,summary:'Editar '+name+' con control de version',params:idParams,body:bodySchema(name,true),headers:{type:'object',properties:{'if-match':{type:'string',pattern:'^"[1-9][0-9]*"$'}}},response:{200:responseFor(name),...errors}}},async(req,reply)=>{
      const header=req.headers['if-match'];if(typeof header!=='string')fail(428,'version_required','Usa If-Match con la version actual');
      const version=Number(header!.slice(1,-1));if(!Number.isSafeInteger(version))fail(400,'invalid_version','Version no valida');
      const id=(req.params as {id:string}).id,old=await owned(name,id);if(!old)fail(404,'not_found','Registro no encontrado');
      const body=req.body as Record<string,unknown>;await references(name,body,old!);
      const result=await db.collection<Stored>(name).findOneAndUpdate({_id:id,ownerId,version},{$set:{...body,updatedAt:new Date()},$inc:{version:1}},{returnDocument:'after'});
      if(!result)fail(412,'version_conflict','El registro cambio; vuelve a cargarlo');reply.header('ETag','"'+result!.version+'"');return present(result!);
    });
  }
  const publicCommon={tags:['Catalogo'],security:[{bearerAuth:[]}]};
  app.get('/api/v1/platforms',{preHandler:catalog,schema:{...publicCommon,summary:'Consolas habilitadas',querystring:pageQuery,response:{200:pageResponse('platforms'),...errors}}},async req=>{
    const p=pagination(req,'platforms',{enabled:true});const rows=await db.collection<Stored>('platforms').find(p.match).sort({_id:1}).limit(p.limit+1).maxTimeMS(2000).toArray();return envelope(rows,p.limit,p.scope);
  });
  app.get('/api/v1/platforms/:id',{preHandler:catalog,schema:{...publicCommon,summary:'Ficha de consola habilitada',params:idParams,response:{200:responseFor('platforms'),...errors}}},async req=>{
    const platform=await owned('platforms',(req.params as {id:string}).id);if(!platform?.enabled)fail(404,'not_found','Consola no encontrada');return present(platform!);
  });
  app.get('/api/v1/games',{preHandler:catalog,schema:{...publicCommon,summary:'Catalogo publicado, busqueda literal y filtro de consola',querystring:{...pageQuery,properties:{...pageQuery.properties,q:{type:'string',minLength:1,maxLength:100},platformId:{type:'string',pattern:uuidPattern}}},response:{200:pageResponse('games'),...errors}}},async req=>{
    const q=req.query as {q?:string;platformId?:string};const p=pagination(req,'games',{published:true});
    const match=p.match as Filter<Stored>;if(q.q)match.title={$regex:searchLiteral(q.q),$options:'i'};
    const pipeline:Document[]=[{$match:match}];
    if(q.platformId){
      const platform=await owned('platforms',q.platformId);if(!platform?.enabled)return envelope([],p.limit,p.scope);
      pipeline.push({$lookup:{from:'releases',let:{game:'$_id'},pipeline:[{$match:{ownerId,published:true,platformId:q.platformId,$expr:{$eq:['$gameId','$$game']}}},{$limit:1}],as:'_releases'}},{$match:{'_releases.0':{$exists:true}}},{$unset:'_releases'});
    }
    pipeline.push({$sort:{_id:1}},{$limit:p.limit+1});const rows=await db.collection<Stored>('games').aggregate<Stored>(pipeline,{maxTimeMS:2000}).toArray();return envelope(rows,p.limit,p.scope);
  });
  app.get('/api/v1/games/:id',{preHandler:catalog,schema:{...publicCommon,summary:'Ficha de juego publicado',params:idParams,response:{200:responseFor('games'),...errors}}},async(req,reply)=>{
    const game=await owned('games',(req.params as {id:string}).id);if(!game?.published)fail(404,'not_found','Juego no encontrado');reply.header('ETag','"'+game!.version+'"');return present(game!);
  });
  app.get('/api/v1/games/:id/releases',{preHandler:catalog,schema:{...publicCommon,summary:'Ediciones publicadas en consolas habilitadas',params:idParams,querystring:pageQuery,response:{200:pageResponse('releases'),...errors}}},async req=>{
    const id=(req.params as {id:string}).id,game=await owned('games',id);if(!game?.published)fail(404,'not_found','Juego no encontrado');
    const p=pagination(req,'releases',{gameId:id,published:true});
    const rows=await db.collection<Stored>('releases').aggregate<Stored>([{$match:p.match},{$lookup:{from:'platforms',let:{platform:'$platformId'},pipeline:[{$match:{ownerId,enabled:true,$expr:{$eq:['$_id','$$platform']}}},{$limit:1}],as:'_platform'}},{$match:{'_platform.0':{$exists:true}}},{$unset:'_platform'},{$sort:{_id:1}},{$limit:p.limit+1}],{maxTimeMS:2000}).toArray();return envelope(rows,p.limit,p.scope);
  });
  for(const [path,name,parentField,parentCheck] of [
    ['/api/v1/releases/:id/variants','variants','releaseId',visibleRelease],
    ['/api/v1/variants/:id/artifacts','artifacts','variantId',visibleVariant],
  ] as const){
    app.get(path,{preHandler:catalog,schema:{...publicCommon,summary:name==='variants'?'Variantes de una edicion':'Archivos declarados; no implica descarga disponible',params:idParams,querystring:pageQuery,response:{200:pageResponse(name),...errors}}},async req=>{
      const id=(req.params as {id:string}).id;await parentCheck(id);const p=pagination(req,name,{[parentField]:id});
      const rows=await db.collection<Stored>(name).find(p.match).sort({_id:1}).limit(p.limit+1).maxTimeMS(2000).toArray();return envelope(rows,p.limit,p.scope);
    });
  }
  app.get('/api/v1/artifacts/:id',{preHandler:catalog,schema:{...publicCommon,summary:'Metadatos del archivo, sin URL de origen ni estado instalado',params:idParams,response:{200:responseFor('artifacts'),...errors}}},async req=>{
    const artifact=await owned('artifacts',(req.params as {id:string}).id);if(!artifact)fail(404,'not_found','Archivo no encontrado');await visibleVariant(String(artifact!.variantId));return present(artifact!);
  });
  app.get('/api/v1/releases/:id',{preHandler:catalog,schema:{...publicCommon,summary:'Ficha de edicion publicada',params:idParams,response:{200:responseFor('releases'),...errors}}},async req=>present(await visibleRelease((req.params as {id:string}).id)));
  app.get('/api/v1/variants/:id',{preHandler:catalog,schema:{...publicCommon,summary:'Ficha de variante, region e idioma declarado',params:idParams,response:{200:responseFor('variants'),...errors}}},async req=>present(await visibleVariant((req.params as {id:string}).id)));
  app.get('/api/v1/assets/:id',{preHandler:catalog,schema:{...publicCommon,summary:'Metadatos de imagen publicada; contenido binario aun no disponible',params:idParams,response:{200:responseFor('assets',true),...errors}}},async req=>{
    const id=(req.params as {id:string}).id,asset=await owned('assets',id);
    const game=await db.collection<Stored>('games').findOne({ownerId,published:true,coverAssetId:id},{maxTimeMS:2000});
    const platform=await db.collection<Stored>('platforms').findOne({ownerId,enabled:true,iconAssetId:id},{maxTimeMS:2000});
    if(!asset||(!game&&!platform))fail(404,'not_found','Imagen no publicada');return present(asset!,true);
  });
  if(options.downloads){
    const downloads=options.downloads;
    async function downloadable(id:string){
      const artifact=await owned('artifacts',id);if(!artifact)fail(404,'not_found','Archivo no encontrado');
      await visibleVariant(String(artifact!.variantId));return artifact!;
    }
    downloads.setVisibilityCheck(async id=>{
      const artifact=await downloadable(id);if(!downloads.availability(id,Number(artifact.byteSize)).available)throw Error('source_changed');
    });
    const schema={tags:['Descargas'],security:[{bearerAuth:[]}]};
    const jobSchema={type:'object',properties:{id:{type:'string'},artifactId:{type:'string'},sourceProvider:{type:'string',enum:['gdrive','nas','unknown']},state:{type:'string'},bytesDone:{type:'integer'},totalBytes:{type:'integer'},percent:{type:'number'},sha256:{type:['string','null']},errorCode:{type:['string','null']},createdAt:{type:'string',format:'date-time'},updatedAt:{type:'string',format:'date-time'}}};
    const jobView=(j:TransferJob)=>({id:j._id,artifactId:j.artifactId,sourceProvider:downloads.providerFor(j),state:j.state,bytesDone:j.bytesDone,totalBytes:j.totalBytes,percent:j.state==='ready'?100:Math.min(99.9,j.totalBytes?100*j.bytesDone/j.totalBytes:0),sha256:j.sha256,errorCode:j.errorCode,createdAt:j.createdAt,updatedAt:j.updatedAt});
    async function transfer<T>(fn:()=>Promise<T>):Promise<T>{
      try{return await fn();}catch(error){
        const code=(error as Error).message;
        const allowed=['source_unavailable','source_changed','file_too_large','budget_exceeded','queue_full','idempotency_conflict','not_cancellable','not_ready','worker_unavailable','cache_invalid'];
        if(!allowed.includes(code))throw error;
        return fail(code==='file_too_large'?413:409,code,'Descarga no disponible: '+code);
      }
    }
    app.get('/api/v1/artifacts/:id/download-availability',{preHandler:catalog,schema:{...schema,summary:'Disponibilidad por fuente: Google Drive habilitado o NAS preparado',params:idParams,response:{200:{type:'object',properties:{available:{type:'boolean'},reason:{type:['string','null']},maxFileBytes:{type:'integer'},preferredSource:{type:['string','null']},sources:{type:'array',items:{type:'string'}}}},...errors}}},async req=>{
      const id=(req.params as {id:string}).id;const artifact=await downloadable(id);return downloads.availability(id,Number(artifact.byteSize));
    });
    app.post('/api/v1/downloads',{preHandler:catalog,schema:{...schema,summary:'Encolar copia Drive o NAS a cache local verificada, con idempotencia',body:{type:'object',additionalProperties:false,required:['artifactId','idempotencyKey'],properties:{artifactId:{type:'string',pattern:uuidPattern},idempotencyKey:{type:'string',pattern:'^[A-Za-z0-9_-]{8,100}$'}}},response:{202:jobSchema,413:errorSchema,...errors}}},async(req,reply)=>{
      const body=req.body as {artifactId:string;idempotencyKey:string};const artifact=await downloadable(body.artifactId);
      const available=downloads.availability(body.artifactId,Number(artifact.byteSize));if(available.reason==='source_changed')fail(409,'source_changed','El origen cambio respecto al catalogo');
      const job=await transfer(()=>downloads.enqueue(body.artifactId,body.idempotencyKey));reply.code(202).header('Location','/api/v1/downloads/'+job._id);return jobView(job);
    });
    app.get('/api/v1/downloads',{preHandler:catalog,schema:{...schema,summary:'Ultimas 50 transferencias del propietario',response:{200:{type:'object',properties:{items:{type:'array',items:jobSchema}}},...errors}}},async()=>({items:(await downloads.list()).map(jobView)}));
    app.get('/api/v1/downloads/storage',{preHandler:catalog,schema:{...schema,summary:'Espacio y limites reales de la cache local, sin rutas privadas',response:{200:{type:'object',properties:{usedBytes:{type:'integer'},freeBytes:{type:'integer'},limitBytes:{type:'integer'},reserveBytes:{type:'integer'},maxFileBytes:{type:'integer'},workerAvailable:{type:'boolean'}}},...errors}}},async()=>transfer(()=>downloads.storage()));
    app.get('/api/v1/downloads/:id',{preHandler:catalog,schema:{...schema,summary:'Progreso persistente; consultar cada 2 segundos',params:idParams,response:{200:jobSchema,...errors}}},async req=>{
      const job=await downloads.get((req.params as {id:string}).id);if(!job)fail(404,'not_found','Transferencia no encontrada');return jobView(job!);
    });
    app.post('/api/v1/downloads/:id/cancel',{preHandler:catalog,schema:{...schema,summary:'Cancelar solo la copia local; nunca modifica el NAS',params:idParams,body:{type:'object',additionalProperties:false},response:{200:{type:'object',properties:{ok:{type:'boolean'}}},...errors}}},async req=>{
      await transfer(()=>downloads.cancel((req.params as {id:string}).id));return {ok:true};
    });
    app.get('/api/v1/downloads/:id/content',{preHandler:catalog,schema:{...schema,summary:'Contenido listo; revalida SHA-256 antes de servir bytes',params:idParams,response:{200:{description:'Copia verificada',content:{'application/octet-stream':{schema:{type:'string',format:'binary'}}}},...errors}}},async(req,reply)=>{
      const id=(req.params as {id:string}).id,job=await downloads.get(id);if(!job)fail(404,'not_found','Transferencia no encontrada');
      const artifact=await downloadable(job!.artifactId);const content=await transfer(()=>downloads.content(id));
      reply.type('application/octet-stream').header('Content-Length',String(content.job.totalBytes)).header('Content-Disposition',attachmentHeader(String(artifact.label),String(artifact.format))).header('ETag','"'+content.job.sha256+'"').header('X-Checksum-SHA256',content.job.sha256!).header('Cache-Control','private, no-store').header('X-Content-Type-Options','nosniff');return reply.send(content.stream);
    });
  }
  return app;
}
