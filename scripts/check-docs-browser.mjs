// Optional UI check, using Playwright from the caller's installed workspace.
import {createRequire} from 'node:module';
import {mkdir} from 'node:fs/promises';
import assert from 'node:assert/strict';
const {chromium}=createRequire(process.cwd()+'/package.json')('playwright');
const output=new URL('../.local/',import.meta.url);await mkdir(output,{recursive:true});
const browser=await chromium.launch({channel:'msedge',headless:true});
try{
  for(const width of [390,1280]){
    const page=await browser.newPage({viewport:{width,height:900}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
    const response=await page.goto('http://127.0.0.1:18861/docs/',{waitUntil:'networkidle'});assert.equal(response.status(),200);
    await page.locator('.swagger-ui .info .title').waitFor();assert.match(await page.locator('.swagger-ui .info .title').innerText(),/apiRoms/);
    assert.ok(await page.locator('.opblock').count()>20);assert.deepEqual(errors,[]);
    await page.screenshot({path:new URL(`docs-${width}.png`,output).pathname.replace(/^\/(\w:)/,'$1'),fullPage:false});
    console.log('Swagger rendered:',width,'px;',await page.locator('.opblock').count(),'operations');await page.close();
  }
}finally{await browser.close()}
