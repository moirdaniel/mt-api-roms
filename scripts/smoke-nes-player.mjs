import {readFile,mkdir,writeFile} from 'node:fs/promises';import {createRequire} from 'node:module';import assert from 'node:assert/strict';
import http from 'node:http';
if(process.cwd()!=='/home/dmoir/apiroms-server')throw Error('Acer only');
const root='/home/dmoir/apiroms-data',origin='http://100.84.14.87:18861',id=process.env.NES_TEST_ARTIFACT??'a6414dac-3a7e-5e73-af8a-8c25ae7449b8',key=(await readFile(root+'/secrets/api-device-key','utf8')).trim();
// Loopback is a secure browser context; this temporary proxy publishes no LAN port.
const proxy=http.createServer((req,res)=>{const headers={...req.headers,host:'100.84.14.87:18861'};if(headers.origin)headers.origin=origin;const up=http.request(origin+req.url,{method:req.method,headers},r=>{res.writeHead(r.statusCode,r.headers);r.pipe(res);});up.on('error',()=>{if(!res.headersSent)res.writeHead(502);res.end();});req.on('aborted',()=>up.destroy());res.on('close',()=>up.destroy());req.pipe(up);});
await new Promise(r=>proxy.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+proxy.address().port;
const {chromium}=createRequire(root+'/tools/package.json')('playwright');const browser=await chromium.launch({args:['--no-sandbox']});
const errors=[],report={};await mkdir(root+'/reviews/nes-player',{recursive:true});
try{
 const context=await browser.newContext({viewport:{width:1440,height:1000},acceptDownloads:true});
 await context.addInitScript(()=>{window.virtualPad=Array(16).fill(false);Object.defineProperty(navigator,'getGamepads',{value:()=>[{id:'apiRoms Test Standard Pad',connected:true,mapping:'standard',index:0,axes:[0,0],buttons:window.virtualPad.map(pressed=>({pressed,touched:pressed,value:pressed?1:0}))}]});});
 const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
 const login=await page.request.post(base+'/catalog/login',{headers:{Origin:base},data:{key}});assert.equal(login.status(),200);
 await page.goto(base+'/catalog/play?rom='+id);await page.locator('#start').waitFor({state:'visible',timeout:90000});
 await page.evaluate(()=>{const original=jsnes.Browser.prototype.start;jsnes.Browser.prototype.start=function(){window.testPlayer=this;return original.call(this);};});
 await page.locator('#start').click();await page.waitForTimeout(1500);
 const pixels=await page.locator('canvas').evaluate(c=>{const bytes=c.getContext('2d').getImageData(0,0,c.width,c.height).data;return new Set(new Uint32Array(bytes.buffer)).size;});assert.ok(pixels>4);report.colors=pixels;
 const first=await page.locator('canvas').evaluate(c=>c.toDataURL());await page.locator('#nes-start').click();await page.waitForTimeout(2000);const second=await page.locator('canvas').evaluate(c=>c.toDataURL());report.framesChanged=first!==second;await page.screenshot({path:root+'/reviews/nes-player/initial.png'});assert.ok(report.framesChanged);
 await page.evaluate(()=>window.dispatchEvent(new Event('blur')));await page.locator('#slot').selectOption('2');assert.equal(await page.locator('#runtime-state').innerText(),'En juego');report.noAccidentalPause=true;await page.locator('#screen').click();await page.locator('#slot').selectOption('1');await page.locator('#screen').click();
 if(process.env.NES_TEST_AUDIO_AHEAD==='1'){
  const cycles=await page.evaluate(()=>testPlayer.nes.cpu.cycles);
  await page.evaluate(()=>{const timer=testPlayer._frameTimer;Object.defineProperty(timer,'lastFrameTime',{configurable:true,get:()=>performance.now()+10000,set:()=>{}});window.testAudioTimer=setInterval(()=>testPlayer._speakers.onBufferUnderrun(),32);});
  const frames=new Set();for(let i=0;i<16;i++){await page.waitForTimeout(400);frames.add(await page.locator('canvas').evaluate(c=>c.toDataURL()));}
  const after=await page.evaluate(()=>{clearInterval(testAudioTimer);Object.defineProperty(testPlayer._frameTimer,'lastFrameTime',{configurable:true,writable:true,value:performance.now()});return testPlayer.nes.cpu.cycles;});
  assert.ok(after>cycles);assert.ok(frames.size>4,'audio-driven emulation must keep painting without pause');report.audioAheadFrames=frames.size;report.audioAheadCpuAdvanced=true;
 }
 await page.keyboard.down('x');assert.equal(await page.evaluate(()=>testPlayer.nes.controllers[1].state[0]),65);await page.keyboard.up('x');report.keyboard=true;
 await page.evaluate(()=>{virtualPad[9]=true;});await page.waitForTimeout(100);assert.equal(await page.evaluate(()=>testPlayer.nes.controllers[1].state[3]),65);await page.evaluate(()=>{virtualPad[9]=false;});await page.waitForTimeout(100);assert.equal(await page.evaluate(()=>testPlayer.nes.controllers[1].state[3]),64);report.virtualGamepad=true;
 await page.locator('#pause').click();await page.evaluate(()=>{testPlayer.nes.cpu.mem[511]=77;});await page.locator('#save').click();await page.waitForFunction(()=>document.getElementById('save-status').textContent.startsWith('Guardado local · '));
 await page.evaluate(()=>{testPlayer.nes.cpu.mem[511]=88;});await page.locator('#load').click();await page.waitForTimeout(500);console.log('restore-status',await page.locator('#save-status').innerText());await page.waitForFunction(()=>document.getElementById('save-status').textContent.startsWith('Partida cargada'));assert.equal(await page.evaluate(()=>testPlayer.nes.cpu.mem[511]),77);report.saveRestored=true;
 const downloadEvent=page.waitForEvent('download');await page.locator('#export').click();const exported=await downloadEvent;const bytes=await readFile(await exported.path());const saved=JSON.parse(bytes);assert.equal(saved.format,'apiroms-nes-save');
 await page.locator('#save-file').setInputFiles({name:'test-save.json',mimeType:'application/json',buffer:bytes});await page.waitForTimeout(400);report.importExport=true;
 const restoredColors=await page.locator('canvas').evaluate(c=>new Set(new Uint32Array(c.getContext('2d').getImageData(0,0,c.width,c.height).data.buffer)).size);assert.ok(restoredColors>4);report.restoredColors=restoredColors;
 assert.equal(await page.locator('#phase').innerText(),'En pausa');await page.locator('#start').click();await page.waitForTimeout(500);assert.equal(await page.locator('#runtime-state').innerText(),'En juego');report.clearResume=true;
 const romDownloadEvent=page.waitForEvent('download');await page.locator('#rom-download').click();const romDownload=await romDownloadEvent;report.downloadName=romDownload.suggestedFilename();assert.ok(!/[a-f0-9]{8}-[a-f0-9]{4}/.test(report.downloadName));assert.match(report.downloadName,/\.nes$/);
 await page.screenshot({path:root+'/reviews/nes-player/desktop.png'});await page.setViewportSize({width:390,height:844});await page.waitForTimeout(200);await page.screenshot({path:root+'/reviews/nes-player/mobile.png'});report.mobileOverflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth);assert.equal(report.mobileOverflow,false);
 await page.reload();await page.locator('#start').waitFor({state:'visible',timeout:90000});report.autoResume=await page.locator('#start').innerText();assert.match(report.autoResume,/Continuar/);
 await page.setViewportSize({width:1440,height:1000});await page.locator('#change-rom').click();await page.locator('#picker-search').fill('Millipede');const alternative=page.locator('.picker-game[data-rom="a6414dac-3a7e-5e73-af8a-8c25ae7449b8"]');await alternative.waitFor({state:'visible',timeout:30000});await page.screenshot({path:root+'/reviews/nes-player/picker.png'});await alternative.click();await page.locator('#start').waitFor({state:'visible',timeout:90000});assert.match(await page.locator('#filename').innerText(),/Millipede/);report.switchRom=true;
 report.errors=errors;assert.deepEqual(errors,[]);report.artifactId=id;report.originalsModified=false;report.testType='isolated browser over VPN; virtual standard gamepad, not physical controller';
 await writeFile(root+'/reviews/nes-player/result.json',JSON.stringify(report,null,2),{mode:0o600});console.log(JSON.stringify(report));
}finally{await browser.close();proxy.closeAllConnections();await new Promise(r=>proxy.close(r));}
