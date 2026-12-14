import assert from 'node:assert/strict';
import {randomBytes,randomUUID} from 'node:crypto';
import {readFile,writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {MongoClient} from 'mongodb';
import {buildApp} from '../dist/app.js';

if(process.env.MONGO_DB!=='apiroms_test')throw Error('Only the isolated test database is allowed');
const {chromium}=createRequire('/home/dmoir/apiroms-data/tools/package.json')('playwright');
const uri=(await readFile(process.env.MONGODB_URI_FILE,'utf8')).trim(),client=new MongoClient(uri),ownerId=randomUUID(),adminKey=randomBytes(32).toString('hex'),deviceKey=randomBytes(32).toString('hex');
await client.connect();const db=client.db('apiroms_test');
const app=await buildApp({db,ownerId,adminKey,deviceKey});let browser;
try{
 const create=async(name,payload)=>{const r=await app.inject({method:'POST',url:'/api/v1/admin/'+name,headers:{Authorization:'Bearer '+adminKey},payload});assert.equal(r.statusCode,201,r.body);return r.json();};
 const fixture=async(slug,name,description)=>{
  const p=await create('platforms',{slug,name,manufacturer:'Nintendo',extensions:['zip']});
  const g=await create('games',{title:'Aladdin',description,published:true});
  const r=await create('releases',{gameId:g.id,platformId:p.id,edition:'Original',published:true});
  const v=await create('variants',{releaseId:r.id,label:'Original',kind:'original',languageEvidence:'unknown',languages:[]});
  const a=await create('artifacts',{variantId:v.id,format:'zip',byteSize:1024,label:'Aladdin (USA).zip',verification:'unverified'});return {p,a};
 };
 const a=await fixture('ui-cross-nes','NES','Descripcion propia de NES'),b=await fixture('ui-cross-snes','SNES','Descripcion propia de SNES');
 await create('catalog-edits',{artifactId:a.a.id,groupWithArtifactId:b.a.id,separate:false});
 const before=JSON.stringify(await db.collection('artifacts').find({ownerId}).sort({_id:1}).toArray());
 await app.listen({host:'127.0.0.1',port:0});const base='http://127.0.0.1:'+app.server.address().port;
 browser=await chromium.launch({headless:true,args:['--no-sandbox']});const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(base+'/catalog/');await page.getByLabel('Clave de acceso').fill(deviceKey);await page.getByRole('button',{name:'Entrar',exact:true}).click();await page.locator('.console-card').first().waitFor();
 await page.locator('#catalog').click();await page.locator('.game-card').first().click();
 await page.waitForFunction(()=>document.querySelectorAll('.platform-versions').length===2);
 assert.equal(await page.locator('.rom-version').count(),2);assert.equal(await page.locator('.manual-link').count(),1);assert.match(await page.locator(`.platform-versions[data-platform="${a.p.id}"]`).innerText(),/Descripcion propia de NES/);assert.match(await page.locator(`.platform-versions[data-platform="${b.p.id}"]`).innerText(),/Descripcion propia de SNES/);
 await page.screenshot({path:'/home/dmoir/apiroms-data/logs/cross-platform-desktop.png'});
 await page.setViewportSize({width:390,height:844});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 assert.ok(await page.locator('#detail').evaluate(e=>e.getBoundingClientRect().right<=innerWidth+1));await page.screenshot({path:'/home/dmoir/apiroms-data/logs/cross-platform-mobile.png'});
 await page.getByRole('button',{name:'Deshacer unión',exact:true}).click();await page.getByRole('button',{name:'Cancelar',exact:true}).click();assert.equal(await page.locator('.platform-versions').count(),2);
 await page.getByRole('button',{name:'Deshacer unión',exact:true}).click();await page.getByLabel('Clave de administrador').fill('f'.repeat(64));await page.getByRole('button',{name:'Deshacer esta unión',exact:true}).click();await page.waitForFunction(()=>document.querySelector('.catalog-editor [role=status]')?.textContent.includes('credencial'));
 await page.getByLabel('Clave de administrador').fill(adminKey);await page.getByRole('button',{name:'Deshacer esta unión',exact:true}).click();await page.waitForFunction(()=>!document.querySelector('.catalog-editor')&&document.querySelectorAll('.platform-versions').length===1);
 assert.equal(JSON.stringify(await db.collection('artifacts').find({ownerId}).sort({_id:1}).toArray()),before);assert.deepEqual(errors,[]);
 const report={at:new Date().toISOString(),version:'0.8.1',isolatedDatabase:'apiroms_test',existingCrossPlatformLink:true,platformMetadata:true,undo:true,unauthorizedUndoRejected:true,artifactsUnchanged:true,desktop:true,mobile:true,errors};await writeFile('/home/dmoir/apiroms-data/logs/cross-platform-verification.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));
}finally{
 await browser?.close();await app.close();
 for(const collection of await db.listCollections().toArray())await db.collection(collection.name).deleteMany({ownerId});
 await client.close();
}
