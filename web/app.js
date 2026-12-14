'use strict';
const $=id=>document.getElementById(id),fmt=n=>Number(n).toLocaleString('es-CL'),state={summary:null,brand:'Todas',platform:'',page:1,total:0,sequence:0};
const navigation=document.querySelector('header nav'),menuButton=document.createElement('button');menuButton.type='button';menuButton.id='menu-toggle';menuButton.className='icon';menuButton.setAttribute('aria-label','Alternar menú');navigation.id='main-navigation';menuButton.setAttribute('aria-controls',navigation.id);menuButton.innerHTML='<i data-lucide="menu"></i>';navigation.before(menuButton);
const mobileMenu=matchMedia('(max-width:760px)');let menuCollapsed=false,mobileOpen=false;try{menuCollapsed=localStorage.getItem('apiroms-menu-collapsed')==='true';}catch{}
for(const b of navigation.querySelectorAll('button')){b.title=b.textContent.trim();b.setAttribute('aria-label',b.title);}
function renderMenu(){document.body.classList.toggle('sidebar-collapsed',!mobileMenu.matches&&menuCollapsed);document.body.classList.toggle('mobile-menu-open',mobileMenu.matches&&mobileOpen);menuButton.setAttribute('aria-expanded',String(mobileMenu.matches?mobileOpen:!menuCollapsed));menuButton.title=mobileMenu.matches?(mobileOpen?'Cerrar menú':'Abrir menú'):(menuCollapsed?'Expandir menú':'Reducir menú');}
menuButton.onclick=()=>{if(mobileMenu.matches)mobileOpen=!mobileOpen;else{menuCollapsed=!menuCollapsed;try{localStorage.setItem('apiroms-menu-collapsed',String(menuCollapsed));}catch{}}renderMenu();};
navigation.addEventListener('click',event=>{if(mobileMenu.matches&&event.target.closest('button')){mobileOpen=false;renderMenu();menuButton.focus();}});
document.addEventListener('keydown',event=>{if(event.key==='Escape'&&mobileOpen){mobileOpen=false;renderMenu();menuButton.focus();}});mobileMenu.addEventListener('change',()=>{mobileOpen=false;renderMenu();});renderMenu();
const transferKey=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('');
const icon=name=>{const i=document.createElement('i');i.dataset.lucide=name;return i;};
function icons(){lucide.createIcons({icons:lucide.icons});}
function markNavigation(){for(const id of ['home','catalog','activity-nav']){if($(id).classList.contains('active'))$(id).setAttribute('aria-current','page');else $(id).removeAttribute('aria-current');}}
function el(tag,text,cls){const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;}
function hardware(name){const n=name.toLowerCase().replace(/[^a-z0-9]/g,'');const aliases={nes:'nes',snes:'snes',n64:'n64',gamecube:'gc',gc:'gc',wii:'wii',wiiu:'wiiu',switch:'switch',gb:'gb',gbc:'gbc',gba:'gba',nds:'nds',ds:'nds','3ds':'3ds',ps1:'psx',psx:'psx',ps2:'ps2',ps3:'ps3',ps4:'ps4',psp:'psp',psvita:'psvita',vita:'psvita',genesis:'genesis',megadrive:'genesis',dreamcast:'dreamcast',saturn:'saturn',mastersystem:'mastersystem',gamegear:'gamegear',xbox:'xbox',xbox360:'xbox360',neogeo:'neogeo',neogeocd:'neogeocd',arcade:'arcade',atari2600:'atari2600',atari7800:'atari7800',lynx:'lynx','3do':'3do',pcengine:'pcengine',segacd:'segacd',sega32x:'sega32x',ngp:'ngp',ngpc:'ngpc',wonderswan:'wonderswan',wonderswancolor:'wonderswancolor',colecovision:'colecovision',intellivision:'intellivision',vectrex:'vectrex'};if(aliases[n])return aliases[n];return [['supernintendo','snes'],['nintendo64','n64'],['nintendogamecube','gc'],['gameboyadvance','gba'],['gameboycolor','gbc'],['gameboy','gb'],['nintendods','nds'],['nintendo3ds','3ds'],['playstation2','ps2'],['playstation3','ps3'],['playstation4','ps4'],['playstationportable','psp'],['playstation','psx'],['segagenesis','genesis'],['segadreamcast','dreamcast'],['nintendoentertainment','nes']].find(([a])=>n.includes(a))?.[1]??null;}
const hardwareBase=hardware;
const originalImage=image;image=(src,alt,cls)=>originalImage(src.includes('/catalog/hardware/')?src+'?rev=20261209b':src,alt,cls);
const reviewedHardware={segasaturn:'saturn',neogeopocketcolor:'ngpc',mame:'arcade',pcenginecd:'pcenginecd',supergrafx:'supergrafx',gx4000:'gx4000',msx2:'msx2',sharpx68000:'x68000',zx81:'zx81',zxspectrum:'zxspectrum',odyssey2:'odyssey2',sg1000:'sg1000',segamodel2:'model2',segamodel3:'model3',openbor:'openbor',pico8:'pico8'};
hardware=name=>{
 const n=name.toLowerCase().replace(/[^a-z0-9]/g,'');
 const extra={amiga1200:'amiga1200',amstradcpc:'amstradcpc',amstardcpc:'amstradcpc',atari5200:'atari5200',atarijaguar:'atarijaguar',atarilinx:'atarilynx',atarilynx:'atarilynx',atomiswave:'atomiswave',c20:'c20',cdi:'cdi',commodore64:'c64',comodore64:'c64',familydisk:'fds',fbneo:'fbneo',gameandwatch:'gameandwatch',n3ds:'3ds',naomi:'naomi',nintendoswitch:'switch',nintendoswitch2:'switch2',virtualboy:'virtualboy',psvita:'psvita',pokemini:'pokemini'};
 return n==='segamegadrivegenesis'?'genesis':reviewedHardware[n]??extra[n]??hardwareBase(name);
};
const consoleFamilies={
 Nintendo:['nes','snes','n64','gc','wii','wiiu','switch','switch2','virtualboy','gb','gbc','gba','nds','3ds','fds','gameandwatch','pokemini'],
 Sega:['genesis','dreamcast','saturn','mastersystem','gamegear','segacd','sega32x','sg1000'],
 Sony:['psx','ps2','ps3','ps4','ps5','psp','psvita'],Microsoft:['xbox','xbox360'],
 Atari:['atari2600','atari5200','atari7800','atarijaguar','atarilynx','lynx'],
 'Neo Geo':['neogeo','neogeocd','ngp','ngpc'],Arcade:['arcade','fbneo','mame','atomiswave','naomi','model2','model3'],
 NEC:['pcengine','pcenginecd','supergrafx'],Bandai:['wonderswan','wonderswancolor'],
 Ordenadores:['amiga1200','amstradcpc','c20','c64','msx2','x68000','zx81','zxspectrum'],Motores:['openbor','pico8']
};
function maker(name){const key=hardware(name);return Object.entries(consoleFamilies).find(([,keys])=>keys.includes(key))?.[0]??'Otras';}
async function api(path,options={}){const r=await fetch(path,{cache:'no-store',...options,headers:{'Content-Type':'application/json',...options.headers}});if(r.status===401){if(!$('login').open)$('login').showModal();throw Error('Sesión requerida');}if(!r.ok){const b=await r.json().catch(()=>({}));throw Error(b.error?.message??'No se pudo cargar la colección');}return r.json();}
function error(e){$('error').textContent=e.message;$('error').hidden=false;}
function image(src,alt,cls){const img=el('img');img.src=src;img.alt=alt;img.loading='lazy';if(cls)img.className=cls;img.addEventListener('error',()=>{img.replaceWith(icon('gamepad-2'));icons();},{once:true});return img;}
function renderConsoles(){const query=$('system-search').value.trim().toLowerCase(),order=['nes','snes','n64','gc','wii','wiiu','gb','gbc','gba','nds','3ds','switch','switch2'];const platforms=state.summary.platforms.filter(p=>(state.brand==='Todas'||maker(p.name)===state.brand)&&p.name.toLowerCase().includes(query)).sort((a,b)=>{const rank=p=>{const i=order.indexOf(hardware(p.name));return i<0?100:i;};return rank(a)-rank(b)||a.name.localeCompare(b.name);});$('console-grid').replaceChildren(...platforms.map(p=>{const b=el('button',undefined,'console-card');b.dataset.platform=p.id;b.setAttribute('aria-label',`${p.name}, ${fmt(p.count)} archivos catalogados`);const art=el('div',undefined,'hardware'),key=hardware(p.name);art.append(el('span',maker(p.name),'maker'),key?image(`/catalog/hardware/${key}.png`,p.name):icon('gamepad-2'));const copy=el('div',undefined,'card-copy');copy.append(el('strong',p.name),el('small',`${fmt(p.count)} archivos`),icon('arrow-up-right'));const coverage=el('div',undefined,'console-coverage');for(const [name,count,symbol]of [['Portadas',p.covered??0,'image'],['Descripciones',p.described??0,'align-left']]){const metric=el('span');metric.title=`${name}: ${fmt(count)} de ${fmt(p.count)}`;metric.setAttribute('aria-label',metric.title);metric.append(icon(symbol),document.createTextNode((p.count?Math.round(count/p.count*100):0)+'%'));coverage.append(metric);}b.append(art,copy,coverage);b.onclick=()=>openCatalog(p.id);return b;}));if(!platforms.length)$('console-grid').append(el('p','Sin consolas para este filtro.'));icons();}
function nav(catalog){$('systems').hidden=catalog;$('library').hidden=!catalog;$('activity-view').hidden=true;$('activity-nav').classList.remove('active');$('catalog').classList.toggle('active',catalog);$('home').classList.toggle('active',!catalog);markNavigation();$('title').textContent=catalog?(state.summary?.platforms.find(p=>p.id===state.platform)?.name??'Todos los juegos'):'Tus consolas';$('view-heading').textContent=catalog?'Juegos y versiones':'Explorar consolas';$('error').hidden=true;}
function openCatalog(id='',metadata='all'){if(!state.summary)return;state.platform=id;state.page=1;$('platform').value=id;$('search').value='';$('status').value='all';$('metadata-filter').value=metadata;nav(true);loadGames();}
function size(n){return n>=1073741824?(n/1073741824).toFixed(2)+' GB':n>=1048576?(n/1048576).toFixed(1)+' MB':Math.ceil(n/1024)+' KB';}
async function loadGames({background=false}={}){
 updateFilterCount();
 const seq=++state.sequence,position=scrollY,focused=document.activeElement?.closest('[data-artifact]')?.dataset.artifact;$('busy').hidden=false;$('error').hidden=true;
 const q=new URLSearchParams({page:String(state.page),limit:'24',sort:'covers',status:$('status').value});
 q.set('metadata',$('metadata-filter').value);
 if(state.platform==='sega16')q.set('platformGroup','sega16');else if(state.platform)q.set('platformId',state.platform);if($('search').value.trim())q.set('q',$('search').value.trim());
 try{const data=await api(($('catalog-mode').value==='games'?'/api/v1/catalog/grouped?':'/api/v1/catalog?')+q);if(seq!==state.sequence)return;state.total=data.total;
  $('count').textContent=$('catalog-mode').value==='games'?`${fmt(data.total)} juegos · ${fmt(data.files)} ROMs`:`${fmt(data.total)} archivos`;$('games').replaceChildren(...data.items.map(gameCard));
  if(!data.items.length)$('games').append(el('p','Sin archivos para este filtro.'));
  $('page').textContent=`${state.page} / ${Math.max(1,Math.ceil(data.total/24))}`;$('previous').disabled=state.page===1;$('next').disabled=state.page*24>=data.total;icons();state.pendingRefresh=false;
  if(background){if(focused)$('games').querySelector(`[data-artifact="${focused}"]`)?.focus({preventScroll:true});scrollTo({top:position,behavior:'instant'});}
 }catch(e){if(seq===state.sequence)error(e);}finally{if(seq===state.sequence)$('busy').hidden=true;}
}
const languageNames=new Intl.DisplayNames(['es'],{type:'language'});
const detailsStyle=document.createElement('link');detailsStyle.rel='stylesheet';detailsStyle.href='/catalog/catalog-details.css';document.head.append(detailsStyle);
const themeStyle=document.createElement('link');themeStyle.rel='stylesheet';themeStyle.href='/catalog/themes.css';document.head.append(themeStyle);
const themes=el('select');themes.id='theme';themes.setAttribute('aria-label','Tema visual');themes.title='Tema visual';
for(const [value,label]of [['black','Negro'],['retro','Retro'],['future','Futurista'],['light','Blanco']])themes.append(new Option(label,value));
let savedTheme='black';try{savedTheme=localStorage.getItem('apiroms-theme')??'black';}catch{}
if(!['black','retro','future','light'].includes(savedTheme))savedTheme='black';themes.value=savedTheme;document.documentElement.dataset.theme=savedTheme;
themes.onchange=()=>{document.documentElement.dataset.theme=themes.value;try{localStorage.setItem('apiroms-theme',themes.value);}catch{}};
$('logout').before(themes);
const views=el('div',undefined,'view-options');views.setAttribute('aria-label','Vista de juegos');
for(const [mode,symbol,label]of [['grid','grid-2x2','Cuadrícula'],['list','list','Lista']]){const b=el('button',undefined,'icon');b.append(icon(symbol));b.title=label;b.setAttribute('aria-label',label);b.setAttribute('aria-pressed',String(mode==='grid'));b.onclick=()=>{$('games').classList.toggle('list-view',mode==='list');for(const child of views.children)child.setAttribute('aria-pressed',String(child===b));};views.append(b);}
$('library').querySelector('.tools').append(views);
const metadataFilter=el('select');metadataFilter.id='metadata-filter';metadataFilter.setAttribute('aria-label','Metadatos del juego');
for(const [value,label]of [['all','Todos los metadatos'],['covered','Con portada'],['described','Con descripción'],['missing-cover','Sin portada'],['missing-description','Sin descripción']])metadataFilter.append(new Option(label,value));
metadataFilter.onchange=()=>{state.page=1;loadGames();};views.before(metadataFilter);
const refreshButton=el('button',undefined,'icon');refreshButton.id='refresh-catalog';refreshButton.title='Actualizar catálogo';refreshButton.setAttribute('aria-label','Actualizar catálogo');refreshButton.append(icon('refresh-cw'));views.after(refreshButton);
const detailRefresh=el('button',undefined,'icon detail-refresh');detailRefresh.title='Actualizar ficha';detailRefresh.setAttribute('aria-label','Actualizar ficha');detailRefresh.append(icon('refresh-cw'));detailRefresh.onclick=()=>state.detailId&&detail(state.detailId);$('close').before(detailRefresh);
$('detail').addEventListener('close',()=>{state.detailId=null;if(state.pendingRefresh&&!$('library').hidden)loadGames({background:true});});
document.querySelector('.private').replaceChildren(icon('lock-keyhole'),document.createTextNode('Privado · Acer'));
document.querySelector('footer').lastElementChild.textContent='apiRoms · Acer · 0.8.1';
const buildVersion=el('p','Versión 0.8.1','build-version');buildVersion.id='app-version';$('title').after(buildVersion);
const catalogMode=el('select');catalogMode.id='catalog-mode';catalogMode.setAttribute('aria-label','Agrupación del catálogo');catalogMode.append(new Option('Juegos agrupados','games'),new Option('Todos los archivos','files'));catalogMode.onchange=()=>{state.page=1;loadGames();};views.before(catalogMode);
const metadataPanel=el('details',undefined,'metadata-progress');metadataPanel.id='metadata-progress';
const metadataSummary=el('summary','Progreso de metadatos'),metadataStatus=el('p'),metadataTable=el('table'),metadataUpdated=el('span',undefined,'metadata-updated');
const tableHead=el('thead'),headRow=el('tr');for(const title of ['Consola','Portadas','Descripciones','Pendientes'])headRow.append(el('th',title));tableHead.append(headRow);const metadataBody=el('tbody');metadataTable.append(tableHead,metadataBody);
const tableScroll=el('div',undefined,'metadata-scroll');tableScroll.append(metadataTable);metadataPanel.append(metadataSummary,metadataStatus,tableScroll);$('systems').before(metadataPanel);
const scanPanel=el('details',undefined,'metadata-progress');scanPanel.id='drive-discovery';const scanSummary=el('summary','Detección automática · Google Drive'),scanStatus=el('p'),scanTable=el('table'),scanHead=el('tr'),scanBody=el('tbody');for(const label of ['Consola','Archivos vistos','Nuevos','Por revisar','Diferidos'])scanHead.append(el('th',label));const scanHeader=el('thead');scanHeader.append(scanHead);scanTable.append(scanHeader,scanBody);const scanScroll=el('div',undefined,'metadata-scroll');scanScroll.append(scanTable);scanPanel.append(scanSummary,scanStatus,scanScroll);metadataPanel.after(scanPanel);
metadataStatus.after(metadataUpdated);
const titleAudit=el('details'),titleAuditSummary=el('summary','Nombres verificados por consola'),titleAuditBody=el('tbody'),titleAuditTable=el('table'),titleAuditHead=el('tr');for(const label of ['Consola','Nombres verificados','Por revisar'])titleAuditHead.append(el('th',label));const titleAuditHeader=el('thead');titleAuditHeader.append(titleAuditHead);titleAuditTable.append(titleAuditHeader,titleAuditBody);const titleAuditScroll=el('div',undefined,'metadata-scroll');titleAuditScroll.append(titleAuditTable);titleAudit.append(titleAuditSummary,titleAuditScroll);
const activityView=el('section');activityView.id='activity-view';activityView.hidden=true;activityView.append(metadataPanel,scanPanel,titleAudit);$('library').after(activityView);
$('activity-nav').onclick=()=>{$('systems').hidden=$('library').hidden=true;activityView.hidden=false;for(const id of ['home','catalog'])$(id).classList.remove('active');$('activity-nav').classList.add('active');markNavigation();$('title').textContent='Actividad';$('view-heading').textContent='Estado de la biblioteca';metadataPanel.open=true;};
const toolbar=$('library').querySelector('.tools'),filterPanel=el('div',undefined,'filter-drawer');filterPanel.id='catalog-filters';filterPanel.hidden=true;
for(const [id,label]of [['status','Estado'],['metadata-filter','Metadatos'],['catalog-mode','Agrupación']]){const wrapper=el('label',label);wrapper.append($(id));filterPanel.append(wrapper);}
const filterButton=el('button',undefined,'icon');filterButton.id='filter-toggle';filterButton.title='Mostrar filtros';filterButton.setAttribute('aria-label','Mostrar filtros');filterButton.setAttribute('aria-controls','catalog-filters');filterButton.setAttribute('aria-expanded','false');filterButton.append(icon('sliders-horizontal'));filterButton.onclick=()=>{filterPanel.hidden=!filterPanel.hidden;filterButton.setAttribute('aria-expanded',String(!filterPanel.hidden));};
const resetFilters=el('button',undefined,'icon');resetFilters.id='reset-filters';resetFilters.title='Limpiar filtros';resetFilters.setAttribute('aria-label','Limpiar filtros');resetFilters.append(icon('filter-x'));resetFilters.onclick=()=>{$('search').value='';$('status').value='all';$('metadata-filter').value='all';$('catalog-mode').value='games';state.page=1;loadGames();};
function updateFilterCount(){const active=$('status').value!=='all'||$('metadata-filter').value!=='all'||$('catalog-mode').value!=='games';filterButton.classList.toggle('has-filters',active);resetFilters.hidden=!active&&!$('search').value;}
const toolbarActions=el('div',undefined,'toolbar-actions');toolbarActions.append(views,refreshButton,filterButton,resetFilters);toolbar.append(toolbarActions);toolbar.after(filterPanel);
function renderMetadata(data){
 const stats=[['layers','Archivos',data.total],['gamepad-2','Consolas',displayPlatforms(data.platforms).length],['image','Portadas',data.covered],['align-left','Descripciones',data.described??0]];
 $('collection-stats').replaceChildren(...stats.map(([symbol,label,value])=>{const item=el('div',undefined,'collection-stat'),copy=el('div');copy.append(el('span',label),el('strong',fmt(value)));item.append(icon(symbol),copy);return item;}));
 const queueState=data.metadataProgress?.queue,paused=data.metadataProgress?.taskPauses?.descriptions;const status=$('collection-status');status.replaceChildren(icon(queueState?.phase==='running'?'loader-circle':'clock-3'),document.createTextNode(queueState?.phase==='running'?(data.metadataProgress?.phase==='covers'?'Portadas en proceso':'Descripciones en proceso'):'Cola '+({paused:'en espera',complete:'completada',stopped:'detenida'}[queueState?.phase]??'pendiente')));status.dataset.state=queueState?.phase??'idle';if(paused)status.title='Descripciones en espera del proveedor';
 const scan=data.discovery;scanStatus.textContent=scan?({scanning:'Buscando archivos nuevos',importing:'Incorporando fichas nuevas',complete:'Último escaneo completo',partial:'Escaneo parcial; algunas consolas no respondieron',failed:'Escaneo detenido; inventario conservado'}[scan.phase]??'Estado pendiente')+' · Cada 2 horas · '+new Date(scan.updatedAt).toLocaleString('es-CL'):'Primer escaneo pendiente';
 scanBody.replaceChildren(...(scan?.consoles??[]).map(c=>{const row=el('tr');row.append(el('th',c.key+(c.phase==='provider_unavailable'?' · Sin conexión':'')));for(const field of ['listed','added','review','deferred'])row.append(el('td',fmt(c[field])));return row;}));
 metadataSummary.textContent=`Metadatos · ${fmt(data.covered)} portadas · ${fmt(data.described??0)} descripciones`;
 const phases={covers:'Importando portadas',descriptions:'Consultando descripciones',paused:'Lote pausado',idle:'Sin lote activo','batch-complete':'Lote terminado; quedan pendientes sin coincidencia confirmada'};
 const problems={storage_budget:'Espacio insuficiente: requiere revisión manual.',provider_rate_limit:'Límite del proveedor: se respeta su pausa antes de reintentar.',provider_unavailable:'Proveedor no disponible: recuperación automática con espera progresiva.',worker_error:'Error del worker: requiere revisión manual.'};
 metadataStatus.textContent=(phases[data.metadataProgress?.phase]??'Sin lote activo')+(problems[data.metadataProgress?.problem]?' · '+problems[data.metadataProgress.problem]:'');
 const queue=data.metadataProgress?.queue;
 if(queue)metadataStatus.textContent+=' · '+({waiting:'Siguiente tanda en cola',running:'Cola automática · tanda '+queue.batch,complete:'Revisión automática terminada',paused:'Cola pausada para revisión',stopped:'Cola detenida'}[queue.phase]??'');
 if(data.metadataProgress?.taskPauses?.descriptions)metadataStatus.textContent+=' · Descripciones en espera del proveedor';if(data.metadataProgress?.taskPauses?.covers)metadataStatus.textContent+=' · Portadas en espera del proveedor';
 const recovery=data.metadataProgress?.recovery;
 if(recovery){metadataStatus.textContent+=' · Recuperación: '+({busy:'otro proceso activo; sin duplicar tareas',waiting:'esperando al proveedor',running:'ejecutando revisión',blocked:'requiere intervención manual',complete:'última revisión terminada'}[recovery.phase]??recovery.phase);if(recovery.problem)metadataStatus.textContent+=' · Motivo: '+(problems[recovery.problem]??recovery.problem);if(recovery.apiCode)metadataStatus.textContent+=' ('+recovery.apiCode+')';if(recovery.nextAttemptAt)metadataStatus.textContent+=' · Próximo intento no antes de '+new Date(recovery.nextAttemptAt).toLocaleString('es-CL');}
 metadataUpdated.textContent='Consultado: '+new Date().toLocaleTimeString('es-CL');
 if(data.metadataProgress?.covers){const c=data.metadataProgress.covers;metadataStatus.textContent+=' · Portadas independientes: '+({running:'descargando',pending:'siguiente tanda pendiente',waiting:'en pausa por proveedor',blocked:'requiere revisión',complete:'revisión terminada'}[c.phase]??c.phase)+' · '+fmt(c.newCovers)+' nuevas en esta ejecución';if(c.problem)metadataStatus.textContent+=' · '+c.problem;if(c.nextAttemptAt)metadataStatus.textContent+=' · Reintento no antes de '+new Date(c.nextAttemptAt).toLocaleString('es-CL');}
 if(data.metadataProgress?.titles){const t=data.metadataProgress.titles;metadataStatus.textContent+=` · Nombres: ${fmt(t.matched)} verificados · ${fmt(t.pending)} pendientes de revisión`;titleAuditBody.replaceChildren(...(t.platforms??[]).map(p=>{const row=el('tr');row.append(el('th',p.name),el('td',fmt(p.matched)),el('td',fmt(p.pending)));return row;}));}
 metadataBody.replaceChildren(...displayPlatforms(data.platforms).map(p=>{const row=el('tr');row.append(el('th',p.name));for(const [type,count]of [['covered',p.covered??0],['described',p.described??0]]){const cell=el('td'),meter=el('progress'),link=el('button',`${fmt(count)} / ${fmt(p.count)}`,'coverage-link');link.setAttribute('aria-label',`${p.name}: ver juegos ${type==='covered'?'con portada':'con descripción'}`);link.onclick=()=>{metadataPanel.open=false;openCatalog(p.id,type);};meter.max=Math.max(1,p.count);meter.value=count;meter.setAttribute('aria-label',`${p.name}: ${count} de ${p.count}`);cell.append(link,meter);row.append(cell);}row.append(el('td',`${fmt(Math.max(0,p.count-(p.covered??0)))} portadas · ${fmt(Math.max(0,p.count-(p.described??0)))} textos`));return row;}));
 $('covers').textContent=`${fmt(data.covered)} portadas · ${fmt(data.described??0)} descripciones`;
}
async function pollMetadata(force=false){
 if(state.polling||!state.summary||$('login').open||document.hidden&&!force)return;
 state.polling=true;try{const data=await api('/api/v1/catalog/summary'),revision=data.total+':'+data.covered+':'+data.described,changed=revision!==state.metadataRevision;renderMetadata(data);state.metadataRevision=revision;state.summary={...data,platforms:displayPlatforms(data.platforms)};renderConsoles();$('totals').textContent=`${fmt(state.summary.platforms.length)} plataformas · ${fmt(data.total)} archivos catalogados`;
  if(force&&state.detailId){await detail(state.detailId);state.pendingRefresh=true;}
  else if((changed||force)&&!$('library').hidden){if($('detail').open||document.activeElement===$('search'))state.pendingRefresh=true;else await loadGames({background:true});}
 }catch(e){if(force)error(e);}finally{state.polling=false;}
}
refreshButton.onclick=()=>pollMetadata(true);setInterval(()=>pollMetadata(),10000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)pollMetadata();});
function languageLabel(code){try{return languageNames.of(code)??code;}catch{return code;}}
function languages(g){const declared=g.languages??[],hint=g.filenameLanguages??[];return {codes:declared.length?declared:hint,evidence:declared.length?g.languageEvidence:hint.length?'filename':'unknown'};}
function gameCard(g){
 const b=el('button',undefined,'game-card');b.title=g.title;b.dataset.artifact=g.id;
 const poster=el('div',undefined,'poster');
 if(g.cover)poster.append(image(g.cover.url,g.title));
 else{poster.classList.add('missing-cover');poster.append(icon('image'),el('span','Portada pendiente'));}
 const copy=el('div',undefined,'game-copy'),lang=languages(g);
 copy.append(el('small',g.platforms?.map(p=>p.name).join(' · ')||g.platform.name,'game-platform'),el('strong',g.title));
 const badges=el('div',undefined,'badges');badges.append(el('span',g.format.toUpperCase(),'badge'),el('span',size(g.byteSize),'game-size'));
 if(g.description)badges.append(el('span','Descripción','badge'));
 if(g.versionCount)badges.append(el('span',`${g.versionCount} ROM${g.versionCount===1?'':'s'}`,'badge'));
 copy.append(badges,el('small',lang.codes.length?lang.codes.map(languageLabel).join(' · ')+(lang.evidence==='filename'?' · Según nombre':''):'Idioma sin confirmar','game-language'));
 const status=el('small',g.state==='downloaded'?'Descargado y verificado':g.state==='available'?'Disponible':'Catalogado','game-state '+g.state);
 b.append(poster,copy,status);b.onclick=()=>detail(g.id);return b;
}
function metadataList(entries){const dl=el('dl',undefined,'metadata-grid');for(const [label,value]of entries){const item=el('div');item.append(el('dt',label),el('dd',value));dl.append(item);}return dl;}
async function detail(id){
 state.detailId=id;
 try{
  const g=await api('/api/v1/catalog/grouped/'+id),lang=languages(g),aside=el('aside',undefined,'detail-aside'),content=el('div',undefined,'detail-main');
  if(g.cover)aside.append(image(g.cover.url,g.title,'detail-art'),el('small',g.cover.attribution,'attribution'));
  else aside.append(icon('image'),el('p','Portada pendiente'));
  const title=el('h2',g.title);title.id='detail-title';
  const badge=el('span',g.platformVersions?.length>1?`${g.platformVersions.length} plataformas · ${g.versions.length} ROMs`:g.platform.name+' · '+g.format.toUpperCase(),'console-label');
  content.append(badge,title);
  const editButton=el('button',undefined,'edit-game');editButton.append(icon('pencil'),document.createTextNode('Editar ficha'));editButton.onclick=()=>editGame(g);content.append(editButton);
  const mergeButton=el('button',undefined,'edit-game merge-game');mergeButton.append(icon('combine'),document.createTextNode('Unir con otro juego'));mergeButton.onclick=()=>mergeGame(g);content.append(mergeButton);
  if(g.versions){content.append(el('h3',`Versiones y archivos (${g.versions.length})`));for(const platform of g.platformVersions??[{platform:g.platform,versions:g.versions}]){const section=el('section',undefined,'platform-versions');section.dataset.platform=platform.platform.id;section.append(el('h4',platform.platform.name));if(g.platformVersions?.length>1){const metadata=el('div',undefined,'platform-summary');if(platform.cover)metadata.append(image(platform.cover.url,platform.title,'platform-cover'));const copy=el('div');copy.append(el('strong',platform.title),el('p',platform.description||'Descripción pendiente','platform-description'));metadata.append(copy);section.append(metadata);}const versions=el('div',undefined,'rom-versions');for(const v of platform.versions){const row=el('div',undefined,'rom-version'),text=el('div'),lang=languages(v);row.dataset.artifact=v.id;text.append(el('strong',v.filename),el('small',`${v.platform.name} · ${v.format.toUpperCase()} · ${size(v.byteSize)}`),el('small',lang.codes.length?lang.codes.map(languageLabel).join(', ')+' · '+(lang.evidence==='verified'?'Verificado':'Según nombre'):'Idioma sin confirmar'));
   if(/\bdis[ck]\s*\d/i.test(v.filename))text.append(el('small','Parte de una edición multidisco; puede requerir los otros discos.'));
   const remove=el('button',undefined,'icon');remove.type='button';remove.title='Revisar eliminación de este archivo';remove.setAttribute('aria-label','Revisar eliminación de '+v.filename);remove.append(icon('trash-2'));remove.onclick=()=>reviewDeletion(v);text.append(remove);
   const actions=el('div',undefined,'rom-actions'),select=el('button',undefined,'icon');select.title='Ver este archivo';select.setAttribute('aria-label','Ver '+v.filename);select.append(icon('file-search'));select.disabled=v.id===id;select.onclick=()=>detail(v.id);actions.append(select);
   if(v.download){const link=el('a','Descargar');link.href='/api/v1/downloads/'+v.download.id+'/content';actions.append(link);}else{const prepare=el('button',v.availability.available?'Preparar':'No disponible');prepare.disabled=!v.availability.available;prepare.onclick=async()=>{prepare.disabled=true;try{const job=await api('/api/v1/downloads',{method:'POST',body:JSON.stringify({artifactId:v.id,idempotencyKey:transferKey()})});prepare.textContent='En cola';watchTransfer(job.id,prepare);}catch(e){prepare.disabled=false;error(e);}};actions.append(prepare);}row.append(text,actions);versions.append(row);}section.append(versions);content.append(section);}}
  if(g.manualLinks?.length){content.append(el('h3','Uniones manuales'));const links=el('div',undefined,'manual-links');for(const link of g.manualLinks){const source=g.versions.find(v=>v.id===link.artifactId),target=g.versions.find(v=>v.id===link.groupWithArtifactId);if(!source||!target)continue;const row=el('div',undefined,'manual-link'),copy=el('div');copy.append(el('strong',source.platform.name+' ↔ '+target.platform.name),el('small',source.filename+' ↔ '+target.filename));const undo=el('button');undo.append(icon('unlink'),document.createTextNode('Deshacer unión'));undo.onclick=()=>unlinkGame(g,link);row.append(copy,undo);links.append(row);}content.append(links);}
  const facts=el('div',undefined,'detail-facts');facts.append(el('span',size(g.byteSize)),el('span',lang.codes.length?lang.codes.map(languageLabel).join(', '):'Idioma sin confirmar'));content.append(facts);
  content.append(el('h3','Descripción'),el('p',g.description||'No hay una descripción registrada para este juego en apiRoms.',g.description?'description':'description pending'));
  if(g.descriptionSource){const source=el('p',undefined,'description-source'),link=el('a',g.descriptionSource.provider);link.href=g.descriptionSource.url;link.target='_blank';link.rel='noopener noreferrer';source.append(link,document.createTextNode(' · '+g.descriptionSource.license+' · '+(g.descriptionSource.language==='es'?'Español':'Inglés')));content.append(source);}
  if(g.genres?.length){const genres=el('div',undefined,'badges');for(const genre of g.genres)genres.append(el('span',genre,'badge'));content.append(genres);}
  content.append(el('h3','Edición y archivo'),metadataList([
   ['Tamaño exacto',fmt(g.byteSize)+' bytes'],['Idioma',lang.codes.length?lang.codes.map(languageLabel).join(', '):'Sin confirmar'],
   ['Evidencia del idioma',lang.evidence==='verified'?'Verificado':lang.evidence==='filename'?'Indicado en el nombre; no comprobado en el juego':'Sin evidencia registrada'],
   ['Región',g.regions?.join(', ')||'Sin confirmar'],['Desarrollador',g.developer||'Sin registrar'],['Distribuidor',g.publisher||'Sin registrar'],['Lanzamiento',g.releaseDate||'Sin registrar'],['Revisión',g.revision||'Sin registrar']
  ]));
  const file=el('div',undefined,'file-block');file.append(icon('file-archive'),el('code',g.filename));content.append(file);
  content.append(el('h3','Disponibilidad'),el('p',g.state==='downloaded'?'Copia descargada y verificada en la caché local.':g.availability.available?'Archivo disponible para preparar desde una fuente configurada.':g.availability.reason==='file_too_large'?'El tamaño supera el límite de descarga configurado.':'Archivo catalogado; no hay una descarga habilitada para esta copia.'));
  if(g.download?.sha256){const hash=el('div',undefined,'hash-block');hash.append(el('small','SHA-256 de la copia descargada'),el('code',g.download.sha256));content.append(hash);}
  if(!g.versions&&g.alternatives?.length){content.append(el('h3','Opciones Genesis / Mega Drive'));const options=el('div',undefined,'related-files');for(const file of g.alternatives){const button=el('button');button.append(el('strong',file.platform),el('span',file.filename),el('small',size(file.byteSize)+' · '+(file.identity==='same-checksum'?'Mismo SHA-256':file.identity==='selected'?'Archivo seleccionado':'Coincidencia de título; identidad sin verificar')));button.disabled=file.id===id;button.onclick=()=>$('detail').close()||detail(file.id);options.append(button);}content.append(options);}
  if(g.package){content.append(el('h3','Carpeta: '+g.package.folder));const files=el('div',undefined,'related-files');for(const f of g.package.files){const b=el('button');b.append(el('strong',f.filename),el('small',size(f.byteSize)+' · '+(f.role==='possible-update'?'Posible actualización (según nombre)':f.role==='possible-dlc'?'Posible DLC (según nombre)':'Tipo sin confirmar')));b.disabled=f.id===id;b.onclick=()=>{$('detail').close();detail(f.id);};files.append(b);}content.append(files);}
  $('detail-content').replaceChildren(aside,content);if(!$('detail').open)$('detail').showModal();icons();
 }catch(e){error(e);}
}
async function watchTransfer(id,button){
 while(button.isConnected){try{const job=await api('/api/v1/downloads/'+id);button.textContent=`${Math.floor(100*job.bytesDone/Math.max(1,job.totalBytes))}% · ${job.state}`;if(['ready','failed','cancelled'].includes(job.state)){if(job.state==='ready'&&state.detailId)await detail(state.detailId);return;}}catch(e){error(e);return;}await new Promise(r=>setTimeout(r,2000));}
}
function reviewDeletion(file){
 const modal=el('dialog',undefined,'catalog-editor'),form=el('form'),title=el('h2','Eliminar una ROM'),status=el('p','Solo se revisará el archivo seleccionado. No se borra nada al abrir esta ventana.'),key=el('input'),label=el('label','Clave de administrador'),review=el('button','Revisar alcance'),close=el('button','Cancelar'),result=el('section');key.type='password';key.required=true;key.autocomplete='off';key.setAttribute('aria-label','Clave de administrador');label.append(key);review.type='submit';close.type='button';close.onclick=()=>modal.close();form.append(title,el('strong',file.filename),status,label,review,result,close);
 form.onsubmit=async event=>{event.preventDefault();review.disabled=true;result.replaceChildren();try{const p=await api('/api/v1/admin/rom-deletions/'+file.id+'/preview',{headers:{Authorization:'Bearer '+key.value}});key.value='';result.append(el('h3','Archivo seleccionado'),el('p',p.filename+' · '+size(p.byteSize)));for(const location of p.locations)result.append(el('p','Google Drive: '+location.path),el('small','ID de archivo: '+location.fileId));result.append(el('h3','Versiones que se conservarán'));for(const v of p.otherVersions)result.append(el('p',v.filename));if(!p.otherVersions.length)result.append(el('p','No hay otras versiones en esta ficha.'));result.append(el('p','Las partidas no forman parte del borrado.'),el('p','Eliminación bloqueada: Drive está en solo lectura. No se ha borrado nada.'));const confirm=el('button','Eliminar archivo de Drive y dato de apiRoms');confirm.type='button';confirm.disabled=true;confirm.title='Requiere habilitar escritura y completar la confirmación definitiva';result.append(confirm);}catch(e){status.textContent=e.message;}finally{review.disabled=false;}};
 modal.append(form);document.body.append(modal);modal.addEventListener('close',()=>{key.value='';modal.remove();});modal.showModal();key.focus();
}
function editGame(g){
 const modal=el('dialog',undefined,'catalog-editor'),form=el('form'),heading=el('h2','Editar ficha'),notice=el('p',''),message=el('p');message.setAttribute('role','status');
 const field=(label,input)=>{const wrapper=el('label',label);input.setAttribute('aria-label',label);wrapper.append(input);form.append(wrapper);return input;};
 notice.textContent=g.platform.name+' · '+g.filename;form.append(heading,notice);const title=field('Nombre mostrado',el('input'));title.maxLength=256;title.value=g.editor?.displayTitle??g.title;
 const description=field('Descripción',el('textarea'));description.maxLength=8000;description.rows=5;description.value=g.editor?.description??g.description??'';
 const cover=field('Portada de una ROM',el('select'));cover.append(new Option('Automática',''));for(const v of g.versions.filter(v=>v.cover))cover.append(new Option(v.filename,v.id));cover.value=g.editor?.coverArtifactId??'';
 const search=field('Buscar coincidencia en el catálogo · misma consola',el('input'));search.value=g.title;
 const find=el('button','Buscar coincidencias'),results=el('div',undefined,'merge-results'),preview=el('p');find.type='button';find.prepend(icon('search'));form.append(find,results,preview);
 let searchSequence=0;
 const external=el('button','Buscar en Wikidata'),externalStatus=el('p');external.type='button';external.prepend(icon('globe'));form.append(external,externalStatus);
 external.onclick=async()=>{external.disabled=true;results.replaceChildren();externalStatus.textContent='Consultando proveedor externo…';try{
  const data=await api('/api/v1/catalog/external-matches?'+new URLSearchParams({q:search.value.trim(),platformId:g.platform.id}));
  for(const candidate of data.items){const button=el('button',undefined,'merge-candidate');button.type='button';const copy=el('span');copy.append(el('strong',candidate.title),el('small',candidate.description||'Sin descripción'));button.append(copy);button.onclick=()=>{title.value=candidate.title;description.value=candidate.description;externalStatus.textContent='Previsualización: '+candidate.title+' · '+candidate.id+'. Verifica que corresponda a '+g.platform.name+'. La plataforma no está confirmada. No se cambiará la portada.';};results.append(button);}
  externalStatus.textContent=data.items.length?'Selecciona un candidato y revisa título y descripción antes de guardar. Plataforma sin verificar.':'Sin coincidencias externas.';
 }catch(e){externalStatus.textContent=e.message;}finally{external.disabled=false;}};
 find.onclick=async()=>{const sequence=++searchSequence;find.disabled=true;results.replaceChildren();preview.textContent='Buscando…';try{
  const query=new URLSearchParams({q:search.value.trim(),platformId:g.platform.id,page:'1',limit:'24'});
  const data=await api('/api/v1/catalog/grouped?'+query);if(sequence!==searchSequence||!modal.isConnected)return;
  for(const candidate of data.items){if(candidate.id===g.id)continue;const button=el('button',undefined,'merge-candidate');button.type='button';if(candidate.cover)button.append(image(candidate.cover.url,candidate.title));const copy=el('span');copy.append(el('strong',candidate.title),el('small',candidate.platform.name));button.append(copy);
   button.onclick=async()=>{button.disabled=true;try{const selected=await api('/api/v1/catalog/grouped/'+candidate.id);if(!modal.isConnected)return;title.value=selected.title;description.value=selected.description??'';if(selected.cover){const id=selected.editor?.coverArtifactId??selected.versions.find(v=>v.cover?.url===selected.cover.url)?.id??selected.id;if(![...cover.options].some(o=>o.value===id))cover.append(new Option('Coincidencia: '+selected.title,id));cover.value=id;}preview.textContent='Seleccionado: '+selected.title+'. Revisa los campos y pulsa Guardar cambios. Las ROMs no se unen ni se renombran.';}catch(e){preview.textContent=e.message;}finally{button.disabled=false;}};results.append(button);
  }preview.textContent=results.children.length?'Selecciona una ficha para previsualizar sus datos.':'Sin coincidencias adicionales en esta consola. Prueba un título más corto.';
 }catch(e){preview.textContent=e.message;}finally{find.disabled=false;}};
 let manualCoverSha=g.manualCoverSha??null;cover.onchange=()=>{manualCoverSha=null;};
 const coverSearch=el('button','Buscar portadas externas');coverSearch.type='button';form.append(coverSearch);coverSearch.onclick=async()=>{coverSearch.disabled=true;results.replaceChildren();preview.textContent='Buscando en los índices oficiales…';try{const data=await api('/api/v1/catalog/cover-matches?'+new URLSearchParams({q:search.value.trim(),platformId:g.platform.id}));for(const c of data.items){const b=el('button',undefined,'merge-candidate');b.type='button';b.append(image(c.coverUrl,c.title),el('strong',c.title));b.onclick=async()=>{b.disabled=true;try{const r=await fetch(c.coverUrl);if(!r.ok)throw Error('Proveedor en pausa; no se cambió la portada');await r.arrayBuffer();manualCoverSha=c.coverToken;preview.textContent='Portada seleccionada: '+c.title+'. Pulsa Guardar cambios para confirmar.';}catch(e){preview.textContent=e.message;}finally{b.disabled=false;}};results.append(b);}if(!data.items.length)preview.textContent='Sin portadas para esta búsqueda. Prueba el título sin región.';}catch(e){preview.textContent=e.message;}finally{coverSearch.disabled=false;}};
 const separate=field('Mantener este archivo en una ficha separada',el('input'));separate.type='checkbox';separate.checked=!!g.editor?.separate;
 let groupWithArtifactId=g.editor?.groupWithArtifactId??null;
 const key=field('Clave de administrador',el('input'));key.type='password';key.autocomplete='off';key.required=true;key.pattern='[a-f0-9]{64}';
 const actions=el('div',undefined,'editor-actions'),cancel=el('button','Cancelar'),reset=el('button','Restaurar automático'),save=el('button','Guardar cambios');cancel.type=reset.type='button';save.type='submit';cancel.onclick=()=>modal.close();reset.onclick=()=>{title.value='';description.value='';cover.value='';groupWithArtifactId=null;separate.checked=false;};actions.append(cancel,reset,save);form.append(message,actions);
 reset.addEventListener('click',()=>{manualCoverSha=null;});
 form.onsubmit=async event=>{event.preventDefault();save.disabled=true;message.textContent='Guardando…';try{const body={displayTitle:title.value.trim()||null,description:description.value.trim()||null,coverArtifactId:cover.value||null,groupWithArtifactId,separate:separate.checked};const existing=g.editor;
  body.manualCoverSha=manualCoverSha;if(!existing?.description&&body.description===g.description)body.description=null;if(!existing?.displayTitle&&body.displayTitle===g.title)body.displayTitle=null;
  await api('/api/v1/admin/catalog-edits'+(existing?'/'+existing.id:''),{method:existing?'PATCH':'POST',headers:{Authorization:'Bearer '+key.value,...(existing?{'If-Match':'"'+existing.version+'"'}:{})},body:JSON.stringify(existing?body:{...body,artifactId:g.id})});key.value='';modal.close();await detail(g.id);await loadGames({background:true});
 }catch(e){message.textContent=e.message;}finally{save.disabled=false;}};
 modal.append(form);document.body.append(modal);modal.addEventListener('close',()=>{key.value='';modal.remove();});modal.showModal();title.focus();
}
function mergeGame(g){
 const modal=el('dialog',undefined,'catalog-editor merge-dialog'),form=el('form'),heading=el('h2','Unir juegos · '+g.platform.name),status=el('p',undefined,'merge-status'),message=el('p');status.setAttribute('role','status');message.setAttribute('role','alert');
 const source=el('div',undefined,'merge-source');source.append(el('small','Juego actual'),el('strong',g.title),el('span',`${g.versions.length} ROMs · ${g.platform.name}`));
 const label=el('label','Buscar juego de '+g.platform.name),search=el('input');search.type='search';search.maxLength=100;search.placeholder='Nombre del juego';search.setAttribute('aria-label',label.textContent);label.append(search);
 const results=el('div',undefined,'merge-results'),preview=el('section',undefined,'merge-preview');preview.hidden=true;
 const pages=el('div',undefined,'merge-pages'),previous=el('button','Anterior'),next=el('button','Siguiente');previous.type=next.type='button';pages.append(previous,next);
 const credential=el('label','Clave de administrador'),key=el('input');key.type='password';key.autocomplete='off';key.pattern='[a-f0-9]{64}';key.required=true;credential.append(key);credential.hidden=true;
 const actions=el('div',undefined,'editor-actions'),cancel=el('button','Cancelar'),save=el('button','Unir juegos');cancel.type='button';save.type='submit';save.disabled=true;cancel.onclick=()=>modal.close();actions.append(cancel,save);
 form.append(heading,source,label,status,results,pages,preview,credential,message,actions);modal.append(form);document.body.append(modal);modal.showModal();
 const sega=name=>['genesis','megadrive','mega drive','sega genesis','sega mega drive'].includes(name.toLowerCase().trim()),same=v=>v.platform.id===g.platform.id||sega(v.platform.name)&&sega(g.platform.name);
 let page=1,seq=0,delay,plan=null;
 function clearSelection(){plan=null;save.disabled=true;preview.hidden=credential.hidden=true;preview.replaceChildren();for(const button of results.children)button.setAttribute('aria-pressed','false');}
 async function choose(item,button){
  const current=++seq;clearSelection();message.textContent='';status.textContent='Cargando ROMs del juego seleccionado…';
  try{
   const target=await api('/api/v1/catalog/grouped/'+item.id);if(current!==seq||!modal.isConnected)return;
   const free=group=>group.versions.filter(v=>same(v)&&!group.manualLinks?.some(link=>link.artifactId===v.id));
   const sourceFree=free(g),targetFree=free(target),sourceVersion=g.versions.find(same),targetVersion=target.versions.find(same);if(!sourceVersion||!targetVersion)throw Error('El juego debe pertenecer a '+g.platform.name);
   const pairs=[...sourceFree.map(v=>[v,targetVersion]),...targetFree.map(v=>[v,sourceVersion])];
   const details=new Map([[g.id,g],[target.id,target]]),read=async id=>{if(!details.has(id))details.set(id,await api('/api/v1/catalog/grouped/'+id));return details.get(id);};
   let selected=null;for(const [anchor,reference]of pairs){const a=await read(anchor.id),b=await read(reference.id);if(current!==seq||!modal.isConnected)return;if(!a.editor?.groupWithArtifactId&&!b.editor?.separate){selected={anchor:anchor.id,reference:reference.id,editor:a.editor};break;}}
   if(!selected)throw Error('Estos juegos tienen separaciones o uniones previas que requieren revisión en Editar ficha.');
   plan=selected;const versions=[...new Map([...g.versions,...target.versions].map(v=>[v.id,v])).values()];preview.replaceChildren(el('h3',`${versions.length} ROMs en una ficha`));
   for(const group of [g,target]){const block=el('div',undefined,'merge-roms');block.append(el('strong',group.title));const list=el('ul');for(const v of group.versions)list.append(el('li',v.filename));block.append(list);preview.append(block);}
   preview.hidden=credential.hidden=false;button.setAttribute('aria-pressed','true');status.textContent='Juego seleccionado: '+target.title;save.disabled=false;icons();
  }catch(e){if(current===seq&&modal.isConnected){status.textContent='No se pudo seleccionar el juego';message.textContent=e.message;}}
 }
 async function load(){
  const current=++seq;clearSelection();results.replaceChildren();message.textContent='';status.textContent='Buscando juegos…';results.setAttribute('aria-busy','true');previous.disabled=next.disabled=true;
  try{const q=new URLSearchParams({page:String(page),limit:'24',sort:'title'});if(sega(g.platform.name))q.set('platformGroup','sega16');else q.set('platformId',g.platform.id);if(search.value.trim())q.set('q',search.value.trim());const data=await api('/api/v1/catalog/grouped?'+q);if(current!==seq||!modal.isConnected)return;
   const items=data.items.filter(item=>!g.versions.some(v=>v.id===item.id));status.textContent=items.length?`${items.length} juegos en esta página · ${g.platform.name}`:'Sin juegos para esta búsqueda.';
   for(const item of items){const button=el('button',undefined,'merge-candidate');button.type='button';button.dataset.mergeId=item.id;button.setAttribute('aria-pressed','false');if(item.cover)button.append(image(item.cover.url,item.title));else button.append(icon('gamepad-2'));const copy=el('span');copy.append(el('strong',item.title),el('small',`${item.versionCount} ROMs · ${item.platform.name}`));button.append(copy,icon('check'));button.onclick=()=>choose(item,button);results.append(button);}previous.disabled=page<=1;next.disabled=page*24>=data.total;icons();
  }catch(e){if(current===seq&&modal.isConnected){status.textContent='No se pudieron cargar los juegos';message.textContent=e.message;}}finally{if(current===seq)results.setAttribute('aria-busy','false');}
 }
 search.oninput=()=>{clearTimeout(delay);seq++;clearSelection();page=1;delay=setTimeout(load,350);};previous.onclick=()=>{page--;load();};next.onclick=()=>{page++;load();};
 form.onsubmit=async event=>{event.preventDefault();if(!plan)return;save.disabled=true;message.textContent='Uniendo juegos…';const selected=plan;
  try{const existing=selected.editor,payload={groupWithArtifactId:selected.reference,separate:false};await api('/api/v1/admin/catalog-edits'+(existing?'/'+existing.id:''),{method:existing?'PATCH':'POST',headers:{Authorization:'Bearer '+key.value,...(existing?{'If-Match':'"'+existing.version+'"'}:{})},body:JSON.stringify(existing?payload:{...payload,artifactId:selected.anchor})});key.value='';modal.close();await detail(g.id);await loadGames({background:true});}catch(e){message.textContent=e.message;save.disabled=false;}
 };
 modal.addEventListener('close',()=>{seq++;key.value='';clearTimeout(delay);modal.remove();});search.focus();load();
}
function unlinkGame(g,link){
 const modal=el('dialog',undefined,'catalog-editor'),form=el('form'),heading=el('h2','Deshacer unión'),message=el('p');message.setAttribute('role','status');
 const source=g.versions.find(v=>v.id===link.artifactId),target=g.versions.find(v=>v.id===link.groupWithArtifactId);
 form.append(heading,el('p',source.platform.name+' · '+source.filename),el('p',target.platform.name+' · '+target.filename));
 const label=el('label','Clave de administrador'),key=el('input');key.type='password';key.autocomplete='off';key.required=true;key.pattern='[a-f0-9]{64}';label.append(key);form.append(label);
 const actions=el('div',undefined,'editor-actions'),cancel=el('button','Cancelar'),save=el('button','Deshacer esta unión');cancel.type='button';save.type='submit';cancel.onclick=()=>modal.close();actions.append(cancel,save);form.append(message,actions);
 form.onsubmit=async event=>{event.preventDefault();save.disabled=true;try{await api('/api/v1/admin/catalog-edits/'+link.id,{method:'PATCH',headers:{Authorization:'Bearer '+key.value,'If-Match':'"'+link.version+'"'},body:JSON.stringify({groupWithArtifactId:null})});key.value='';modal.close();await detail(g.id);await loadGames({background:true});}catch(e){message.textContent=e.message;}finally{save.disabled=false;}};
 modal.append(form);document.body.append(modal);modal.addEventListener('close',()=>{key.value='';modal.remove();});modal.showModal();key.focus();
}
function displayPlatforms(platforms){
 const sega=platforms.filter(p=>['genesis','megadrive','mega drive','sega genesis','sega mega drive'].includes(p.name.toLowerCase().trim()));
 if(!sega.length)return [...platforms];const grouped={id:'sega16',name:'Sega Mega Drive / Genesis'};
 for(const field of ['count','covered','described','available','downloaded'])grouped[field]=sega.reduce((n,p)=>n+(p[field]??0),0);
 return [...platforms.filter(p=>!sega.includes(p)),grouped].sort((a,b)=>a.name.localeCompare(b.name));
}
async function start(){try{
 state.summary=await api('/api/v1/catalog/summary');
 renderMetadata(state.summary);
 state.metadataRevision=state.summary.total+':'+state.summary.covered+':'+state.summary.described;
 state.summary.platforms=displayPlatforms(state.summary.platforms);
 $('totals').textContent=`${fmt(state.summary.platforms.length)} plataformas · ${fmt(state.summary.total)} archivos catalogados`;$('covers').textContent=`${fmt(state.summary.covered)} portadas · ${fmt(state.summary.described??0)} descripciones`;
 $('platform').replaceChildren(new Option('Todas las consolas',''),...state.summary.platforms.map(p=>new Option(p.name,p.id)));
 $('brands').replaceChildren(...['Todas',...Object.keys(consoleFamilies),'Otras'].map(name=>{const b=el('button',name);const platforms=state.summary.platforms.filter(p=>name==='Todas'||maker(p.name)===name);b.append(el('small',' '+platforms.length));b.title=platforms.reduce((n,p)=>n+p.count,0).toLocaleString('es-CL')+' archivos';b.classList.toggle('active',state.brand===name);b.setAttribute('aria-pressed',String(state.brand===name));b.onclick=()=>{state.brand=name;for(const child of $('brands').children){child.classList.toggle('active',child===b);child.setAttribute('aria-pressed',String(child===b));}renderConsoles();};return b;}));renderConsoles();
 const initialMetadata=new URLSearchParams(location.search).get('metadata');if(!state.initialNavigation&&['covered','described','missing-cover','missing-description'].includes(initialMetadata)){state.initialNavigation=true;openCatalog('',initialMetadata);}
 }catch(e){if(e.message!=='Sesión requerida')error(e);}}
$('home').onclick=$('back').onclick=()=>{nav(false);state.sequence++;};$('catalog').onclick=()=>openCatalog();$('system-search').oninput=()=>state.summary&&renderConsoles();$('platform').onchange=()=>{state.platform=$('platform').value;state.page=1;nav(true);loadGames();};$('status').onchange=()=>{state.page=1;loadGames();};let timer;$('search').oninput=()=>{clearTimeout(timer);timer=setTimeout(()=>{state.page=1;loadGames();},300);};$('previous').onclick=()=>{if(state.page>1){state.page--;loadGames();}};$('next').onclick=()=>{if(state.page*24<state.total){state.page++;loadGames();}};$('close').onclick=()=>$('detail').close();$('login').addEventListener('cancel',e=>e.preventDefault());$('login-form').onsubmit=async e=>{e.preventDefault();try{await api('/catalog/login',{method:'POST',body:JSON.stringify({key:$('key').value})});$('key').value='';$('login-error').textContent='';$('login').close();await start();}catch{$('login-error').textContent='No se pudo iniciar sesión.';}};$('logout').onclick=async()=>{try{await api('/catalog/logout',{method:'POST',body:'{}'});location.reload();}catch(e){error(e);}};icons();start();
