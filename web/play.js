import {CORE_VERSION,MAX_DOWNLOAD,isNes,validateCartridge,validateSave,saveKey} from './play-core.mjs';
import {readSave,writeSave} from './play-store.mjs';
import {connectPresentation} from './play-video.mjs';
import {connectAudio} from './play-audio.mjs';
const $=id=>document.getElementById(id),id=new URLSearchParams(location.search).get('rom'),abort=new AbortController();
let game,rom,sha,emulator,playing=false,muted=false,gain,audioNode,padId='',restored=false;
let cleanupVideo=()=>{};
let cleanupAudio=()=>{};
const icons=()=>window.lucide?.createIcons();icons();
const symbol=(id,name)=>{$(id).replaceChildren();const i=document.createElement('i');i.dataset.lucide=name;$(id).append(i);icons();};
const notice=text=>$('save-status').textContent=text;
function phase(title,message='',value=0){$('phase').textContent=title;$('message').textContent=message;$('progress').value=value;}
function problem(e){phase('No se pudo iniciar',e.message||'Intenta abrir la ficha nuevamente.');$('overlay').hidden=false;$('progress').hidden=true;if(e.auth)$('signin').hidden=false;}
async function request(path,options={}){const r=await fetch(path,{credentials:'same-origin',signal:abort.signal,...options,headers:{'Content-Type':'application/json',...options.headers}});if(r.status===401||r.redirected){const e=Error('Tu sesion caduco. Vuelve a entrar al catalogo.');e.auth=true;throw e;}if(!r.ok){let message='No se pudo completar la solicitud.';try{message=(await r.json()).error?.message||message;}catch{}throw Error(message);}return r.json();}
const digest=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))).map(n=>n.toString(16).padStart(2,'0')).join('');
async function download(job){
 const r=await fetch('/api/v1/downloads/'+job.id+'/content',{credentials:'same-origin',signal:abort.signal});if(!r.ok||r.redirected)throw Error('La copia no esta disponible o la sesion caduco.');
 const expected=r.headers.get('X-Checksum-SHA256');if(!/^[a-f0-9]{64}$/.test(expected??''))throw Error('La copia no tiene verificacion de integridad.');
 const reader=r.body.getReader(),chunks=[];let bytes=0;try{while(true){const next=await reader.read();if(next.done)break;bytes+=next.value.length;if(bytes>MAX_DOWNLOAD)throw Error('La ROM supera el limite de esta beta.');chunks.push(next.value);phase('Cargando ROM','Copia verificada del catalogo',Math.min(99,100*bytes/game.byteSize));}}finally{reader.releaseLock();}
 const all=new Uint8Array(bytes);let offset=0;for(const chunk of chunks){all.set(chunk,offset);offset+=chunk.length;}if(bytes!==game.byteSize||await digest(all)!==expected)throw Error('La copia no paso la verificacion de integridad.');return all;
}
function unpack(bytes){return new Promise((resolve,reject)=>{const worker=new Worker('/catalog/play-unpack.js'),timer=setTimeout(()=>finish(Error('El ZIP no pudo abrirse a tiempo.')),10000);const finish=(error,data)=>{clearTimeout(timer);worker.terminate();error?reject(error):resolve(new Uint8Array(data));};worker.onmessage=e=>finish(e.data.error?Error(e.data.error):null,e.data.bytes);worker.onerror=()=>finish(Error('No se pudo abrir el ZIP.'));worker.postMessage(bytes.buffer,[bytes.buffer]);});}
async function prepare(){
 if(!window.isSecureContext||!crypto.subtle)throw Error('Abre esta vista desde https://api-roms.moir.cl para jugar con conexion segura.');
 if(!/^[a-f0-9-]{36}$/i.test(id??''))throw Error('Selecciona una ROM desde su ficha.');
 game=await request('/api/v1/catalog/'+id);if(!isNes(game))throw Error('Esta vista admite NES en formato .nes o un ZIP con una sola ROM, hasta 8 MiB.');
 $('title').textContent=game.title;$('filename').textContent=game.filename;document.title=game.title+' · Jugar NES · apiRoms';
 if(game.cover){$('cover').src=game.cover.url+'?variant=thumbnail';$('cover').alt=game.title;$('cover').hidden=false;}
 $('change-rom').disabled=false;let job;if(game.download)job={id:game.download.id,state:'ready'};
 else{phase('Cargando juego','');job=await request('/api/v1/downloads',{method:'POST',body:JSON.stringify({artifactId:id,idempotencyKey:'nesplay_'+crypto.randomUUID()})});}
 const deadline=Date.now()+300000;while(job.state!=='ready'){if(['failed','cancelled'].includes(job.state))throw Error('No se pudo preparar la ROM: '+(job.errorCode??job.state));if(Date.now()>deadline)throw Error('La carga sigue en curso. Vuelve a abrir el juego en unos minutos.');phase('Cargando juego',job.state==='verifying'?'Verificando integridad':'',job.totalBytes?100*job.bytesDone/job.totalBytes:0);await new Promise(r=>setTimeout(r,2000));job=await request('/api/v1/downloads/'+job.id);}
 let bytes=await download(job);if(game.format==='zip'){phase('Abriendo ROM');bytes=await unpack(bytes);}rom=validateCartridge(bytes);sha=await digest(rom);
 $('rom-download').href='/api/v1/downloads/'+job.id+'/content';$('rom-download').download=game.filename;$('rom-download').hidden=false;
 phase('ROM lista',game.filename,100);$('runtime-state').textContent='Lista para jugar';$('progress').hidden=true;$('start').hidden=false;
 try{restored=!!await readSave(saveKey(sha,'auto'));if(restored)$('start').lastChild.textContent='Continuar partida';}catch(e){notice(e.message);}
}
function release(){if(!emulator)return;for(let p=1;p<=2;p++)for(let b=0;b<10;b++)emulator.nes.buttonUp(p,b);}
function audioGain(){if(!emulator)return;const speakers=emulator._speakers;if(speakers?.node&&speakers.node!==audioNode){audioNode=speakers.node;gain=speakers.audioCtx.createGain();audioNode.disconnect();audioNode.connect(gain);gain.connect(speakers.audioCtx.destination);}if(gain)gain.gain.value=muted?0:1;}
function detachGain(){if(audioNode&&gain){try{audioNode.disconnect();gain.disconnect();const ctx=emulator?._speakers.audioCtx;if(ctx&&ctx.state!=='closed')audioNode.connect(ctx.destination);}catch{}}audioNode=null;gain=null;}
function playButton(name,icon){symbol('pause',icon);const label=document.createElement('span');label.textContent=name;$('pause').append(label);$('pause').title=$('pause').ariaLabel=name;}
function start(){if(!emulator||playing)return;emulator.start();playing=true;$('stage').classList.remove('is-paused');$('overlay').hidden=true;$('runtime-state').textContent='En juego';$('runtime-state').dataset.state='playing';playButton('Pausar','pause');$('screen').focus({preventScroll:true});setTimeout(audioGain,120);}
function pause(save=true,reason='Pausa manual'){if(!emulator)return;emulator.stop();playing=false;release();playButton('Continuar','play');$('stage').classList.add('is-paused');$('runtime-state').textContent='En pausa';$('runtime-state').dataset.state='paused';phase('En pausa',reason);$('progress').hidden=true;$('start').hidden=false;$('start').lastChild.textContent='Continuar';$('overlay').hidden=false;if(save)void persist('auto',false);}
function envelope(){return {format:'apiroms-nes-save',version:1,core:CORE_VERSION,romSha256:sha,artifactId:id,title:game.title,savedAt:new Date().toISOString(),frame:Array.from(emulator._screen.buf32),state:emulator.nes.toJSON()};}
async function persist(slot,notify=true){if(!emulator)return true;try{await writeSave(saveKey(sha,slot),envelope());if(notify)notice('Guardado local · '+new Date().toLocaleTimeString('es-CL',{hour:'2-digit',minute:'2-digit'}));return true;}catch(e){notice(e.message);return false;}}
async function restore(value){validateSave(value,sha);pause(false);const previous=emulator.nes.toJSON();try{emulator.nes.fromJSON(value.state);}catch{emulator.nes.fromJSON(previous);throw Error('Guardado incompatible. La partida actual se conservo.');}if(value.frame){emulator._screen.setBuffer(value.frame);emulator._screen.writeBuffer();}release();notice('Partida cargada · '+new Date(value.savedAt).toLocaleString('es-CL'));}
$('start').onclick=async()=>{try{
 if(!emulator){emulator=new jsnes.Browser({container:$('screen'),onError:()=>{pause(false,'El núcleo detuvo la emulación');notice('Este juego no es compatible con el nucleo NES actual.');},onBatteryRamWrite:()=>{}});const stop=emulator.stop.bind(emulator);emulator.stop=()=>{detachGain();stop();};cleanupVideo=connectPresentation(emulator,()=>playing);cleanupAudio=connectAudio(emulator,()=>playing,message=>$('audio-state').textContent=message);installKeyboard();emulator.nes.loadROM(rom);for(const control of ['pause','reset','mute','save','load','export','import','nes-start','nes-select'])$(control).disabled=false;if(restored){const saved=await readSave(saveKey(sha,'auto'));if(saved)await restore(saved);}}
 start();$('screen').focus();
}catch(e){problem(e);}};
$('pause').onclick=()=>playing?pause():start();
function pulse(button){if(!emulator)return;if(!playing)start();emulator.nes.buttonDown(1,button);setTimeout(()=>emulator?.nes.buttonUp(1,button),180);$('screen').focus({preventScroll:true});}
$('nes-start').onclick=()=>pulse(jsnes.Controller.BUTTON_START);$('nes-select').onclick=()=>pulse(jsnes.Controller.BUTTON_SELECT);
$('screen').addEventListener('pointerdown',()=>{$('screen').focus({preventScroll:true});});
$('reset').onclick=()=>{if(!confirm('¿Reiniciar el juego? Los guardados locales se conservan.'))return;pause(false);emulator.nes.loadROM(rom);start();};
$('mute').onclick=()=>{muted=!muted;audioGain();symbol('mute',muted?'volume-x':'volume-2');$('mute').title=$('mute').ariaLabel=muted?'Activar sonido':'Silenciar';};
$('fullscreen').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await $('stage').requestFullscreen();}catch{notice('Pantalla completa no disponible en este navegador.');}};
new ResizeObserver(()=>emulator?.fitInParent()).observe($('screen'));
$('pixels').onchange=()=>$('stage').classList.toggle('smooth',!$('pixels').checked);
$('save').onclick=()=>persist($('slot').value);
$('load').onclick=async()=>{try{const value=await readSave(saveKey(sha,$('slot').value));if(!value)throw Error('Esta ranura no tiene una partida guardada.');if(!confirm('¿Cargar esta partida?'))return;await restore(value);}catch(e){notice(e.message);}};
$('export').onclick=()=>{pause();const value=envelope(),url=URL.createObjectURL(new Blob([JSON.stringify(value)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='apiroms-nes-'+sha.slice(0,12)+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);notice('Guardado exportado');};
$('import').onclick=()=>{pause();$('save-file').click();};
$('save-file').onchange=async()=>{try{const file=$('save-file').files[0];if(!file)return;if(file.size>8*1024*1024)throw Error('El guardado es demasiado grande.');const value=validateSave(JSON.parse(await file.text()),sha);if(!confirm('¿Importar esta partida para la ROM seleccionada?'))return;await restore(value);await persist($('slot').value);}catch(e){notice(e.message);}finally{$('save-file').value='';}};
const controls=[['Arriba',4],['Abajo',5],['Izquierda',6],['Derecha',7],['A',0],['B',1],['Start',3],['Select',2]];
let cancelBinding=()=>{};
function bindings(){const root=$('bindings');root.replaceChildren();for(const [name,buttonId] of controls){const row=document.createElement('div');row.className='binding-row';const label=document.createElement('span');label.textContent=name;const button=document.createElement('button');button.type='button';const current=Object.entries(emulator?.keyboard.keys??{}).find(([,v])=>v[0]===1&&v[1]===buttonId);button.textContent=current?.[1][2]??'Sin asignar';button.onclick=()=>{cancelBinding();button.textContent='…';const bind=e=>{e.preventDefault();e.stopImmediatePropagation();const keys={...emulator.keyboard.keys};for(const [code,v] of Object.entries(keys))if(v[0]===1&&v[1]===buttonId)delete keys[code];keys[e.keyCode]=[1,buttonId,e.key];emulator.keyboard.setKeys(keys);cancelBinding();bindings();};cancelBinding=()=>document.removeEventListener('keydown',bind,true);document.addEventListener('keydown',bind,true);};row.append(label,button);root.append(row);}}
$('controls').onclick=()=>{if(!emulator){notice('Los controles estaran disponibles al iniciar el juego.');return;}pause();bindings();$('control-dialog').showModal();};
$('defaults').onclick=()=>{cancelBinding();localStorage.removeItem('keys');emulator.keyboard.loadKeys();bindings();};
$('control-dialog').addEventListener('close',()=>{cancelBinding();release();});
function gamepads(){if(!emulator)return;try{const pad=Array.from(navigator.getGamepads?.()??[]).find(p=>p&&p.connected);if(!pad){if(padId){release();padId='';emulator.gamepad.gamepadConfig=null;}$('pad-status').textContent='Teclado';return;}if(padId!==pad.id){release();padId=pad.id;const mapping=[[0,0],[1,1],[8,2],[9,3],[12,4],[13,5],[14,6],[15,7]].filter(([code])=>code<pad.buttons.length).map(([code,buttonId])=>({type:'button',code,buttonId}));for(const [code,value,buttonId]of [[0,-1,6],[0,1,7],[1,-1,4],[1,1,5]])if(code<pad.axes.length)mapping.push({type:'axis',code,value,buttonId});emulator.gamepad.gamepadConfig={playerGamepadId:[null,null],configs:{[pad.id]:{buttons:mapping}}};}$('pad-status').textContent=pad.mapping==='standard'?'Mando conectado · P1':'Mando no estandar · Revisar botones';}catch{$('pad-status').textContent='Mando no disponible';}}
setInterval(()=>{gamepads();audioGain();},500);
setInterval(()=>{if(playing)void persist('auto',false);},30000);
let cleanupKeyboard=()=>{};
function installKeyboard(){const pairs=[['keydown','handleKeyDown'],['keyup','handleKeyUp'],['keypress','handleKeyPress']],listeners=[];for(const [type,method]of pairs){document.removeEventListener(type,emulator.keyboard[method]);const listener=event=>{if(type==='keyup'){emulator.keyboard[method](event);return;}const tag=document.activeElement?.tagName;if(!playing||document.querySelector('dialog[open]')||['INPUT','TEXTAREA','SELECT','BUTTON','A','SUMMARY'].includes(tag))return;emulator.keyboard[method](event);};document.addEventListener(type,listener);listeners.push([type,listener]);}cleanupKeyboard=()=>listeners.forEach(([type,listener])=>document.removeEventListener(type,listener));}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing)pause(true,'La pestaña quedó en segundo plano');});window.addEventListener('blur',release);
window.addEventListener('pagehide',()=>{void persist('auto',false);abort.abort();cleanupKeyboard();cleanupVideo();emulator?.destroy();cleanupAudio();});
window.addEventListener('gamepaddisconnected',()=>{release();padId='';if(emulator)emulator.gamepad.gamepadConfig=null;});
let pickerPage=1,pickerSequence=0,pickerTimer,pickerAbort;
async function pickerLoad(){
 if(!game)return;const sequence=++pickerSequence;pickerAbort?.abort();pickerAbort=new AbortController();$('picker-status').textContent='Cargando catálogo…';$('picker-prev').disabled=$('picker-next').disabled=true;
 const query=new URLSearchParams({platformId:game.platform.id,page:String(pickerPage),limit:'12',status:$('picker-filter').value});const search=$('picker-search').value.trim();if(search)query.set('q',search);
 try{const data=await request('/api/v1/catalog?'+query,{signal:pickerAbort.signal});if(sequence!==pickerSequence)return;$('picker-games').replaceChildren();for(const file of data.items.filter(isNes)){const button=document.createElement('button');button.type='button';button.className='picker-game';button.dataset.rom=file.id;button.disabled=file.id===id||!(file.download||file.availability.available);if(file.cover){const img=document.createElement('img');img.src=file.cover.url+'?variant=thumbnail';img.alt='';img.loading='lazy';img.decoding='async';button.append(img);}else{const icon=document.createElement('i');icon.dataset.lucide='gamepad-2';button.append(icon);}const text=document.createElement('span'),title=document.createElement('strong'),filename=document.createElement('small'),status=document.createElement('small');title.textContent=file.title;filename.textContent=file.filename;status.textContent=file.id===id?'Juego actual':file.download?'Preparado para jugar':'Preparar al abrir';text.append(title,filename,status);button.append(text);button.onclick=async()=>{button.disabled=true;if(!await persist('auto',false)){$('picker-status').textContent='No se pudo guardar la partida actual. Expórtala antes de cambiar.';button.disabled=false;return;}location.assign('/catalog/play?rom='+encodeURIComponent(file.id));};$('picker-games').append(button);}$('picker-status').textContent=data.total+' ROMs · '+($('picker-games').children.length?'Selecciona un juego':'Sin ROMs compatibles en esta página');$('picker-page').textContent=pickerPage+' / '+Math.max(1,Math.ceil(data.total/12));$('picker-prev').disabled=pickerPage<=1;$('picker-next').disabled=pickerPage*12>=data.total;icons();}catch(e){if(e.name!=='AbortError')$('picker-status').textContent=e.message;}
}
$('change-rom').onclick=()=>{if(emulator)pause(true,'Selector de juegos abierto');$('rom-picker').showModal();pickerPage=1;void pickerLoad();};
$('picker-close').onclick=()=>$('rom-picker').close();$('rom-picker').addEventListener('close',()=>{clearTimeout(pickerTimer);pickerAbort?.abort();});
$('picker-search').oninput=()=>{clearTimeout(pickerTimer);pickerTimer=setTimeout(()=>{pickerPage=1;void pickerLoad();},300);};$('picker-filter').onchange=()=>{pickerPage=1;void pickerLoad();};
$('picker-prev').onclick=()=>{pickerPage--;void pickerLoad();};$('picker-next').onclick=()=>{pickerPage++;void pickerLoad();};
await prepare().catch(problem);
