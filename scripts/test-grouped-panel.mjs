import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
const {chromium}=createRequire('/home/dmoir/apiroms-data/tools/package.json')('playwright');
const root='/home/dmoir/apiroms-data',base='http://100.84.14.87:18861',key=(await readFile(root+'/secrets/api-device-key','utf8')).trim();
const headers={Authorization:'Bearer '+key,'Content-Type':'application/json',Origin:base};
const get=async path=>{const response=await fetch(base+path,{headers});assert.equal(response.status,200);return response.json();};
const started=Date.now(),grouped=await get('/api/v1/catalog/grouped?page=1&limit=24&sort=covers'),elapsed=Date.now()-started;
const files=await get('/api/v1/catalog?page=1&limit=24');assert.equal(grouped.files,files.total);assert.ok(grouped.total<files.total);
const multiple=grouped.items.find(g=>g.versionCount>1);assert.ok(multiple);
const detail=await get('/api/v1/catalog/grouped/'+multiple.id);assert.equal(detail.versions.length,multiple.versionCount);assert.equal(new Set(detail.versions.map(v=>v.id)).size,detail.versions.length);
for(const v of detail.versions){const old=await get('/api/v1/catalog/'+v.id);assert.equal(old.filename,v.filename);}
const access=await fetch(base+'/api/v1/catalog/access',{method:'POST',headers,body:'{}'});assert.equal(access.status,200);const grant=await access.json();
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
try{const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(base+grant.url);await page.locator('.console-card').first().waitFor();await page.locator('#catalog').click();await page.locator('.game-card').first().waitFor({timeout:30000});
 assert.match(await page.locator('#app-version').innerText(),/0\.8\.1/);assert.ok(await page.evaluate(()=>document.querySelector('#title').nextElementSibling.id==='app-version'));assert.equal(await page.locator('#drive-discovery').count(),1);
 assert.equal(await page.locator('#catalog-mode').inputValue(),'games');assert.match(await page.locator('#count').innerText(),/juegos.*ROMs/);
 await page.locator(`[data-artifact="${multiple.id}"]`).click();await page.locator('.rom-version').first().waitFor();assert.equal(await page.locator('.rom-version').count(),detail.versions.length);
 await page.screenshot({path:root+'/logs/grouped-detail-desktop.png'});
 await page.getByRole('button',{name:'Editar ficha',exact:true}).click();await page.locator('.catalog-editor[open]').waitFor();assert.equal(await page.getByLabel('Nombre mostrado',{exact:true}).inputValue(),detail.title);
 await page.getByRole('button',{name:'Cancelar',exact:true}).click();await page.locator('#close').click();
 await page.locator('#filter-toggle').click();await page.locator('#catalog-mode').selectOption('files');await page.waitForFunction(()=>document.querySelector('#count').textContent.includes('archivos'),null,{timeout:60000});
 await page.setViewportSize({width:390,height:844});await page.screenshot({path:root+'/logs/grouped-mobile.png',fullPage:true});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 await page.locator('.game-card').first().click();await page.locator('.rom-version').first().waitFor();await page.getByRole('button',{name:'Editar ficha',exact:true}).click();assert.ok(await page.locator('.catalog-editor').evaluate(e=>e.getBoundingClientRect().right<=innerWidth));await page.screenshot({path:root+'/logs/grouped-editor-mobile.png'});
 assert.deepEqual(errors,[]);const report={at:new Date().toISOString(),files:files.total,games:grouped.total,groupQueryMs:elapsed,multipleVersions:detail.versions.length,desktop:true,mobile:true,errors};await writeFile(root+'/logs/grouped-panel-verification.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));
 await page.unrouteAll({behavior:'wait'});
}finally{await browser.close();}
