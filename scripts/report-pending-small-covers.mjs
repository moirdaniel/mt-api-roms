import {readFile,writeFile,rename} from 'node:fs/promises';
if(process.cwd()!=='/home/dmoir/apiroms-server')throw Error('Acer only');
const root='.local',read=async p=>JSON.parse(await readFile(root+'/'+p,'utf8'));
const plan=await read('nas-import-plan.json'),base=await read('catalog-media/manifest.json');let extra={items:[]};try{extra=await read('catalog-media/supplemental-manifest.json');}catch(e){if(e.code!=='ENOENT')throw e;}
const covered=new Set([...base.items,...extra.items].map(x=>x.alias)),platforms=new Map();
function reason(name){
 if(/^\[BIOS\]/i.test(name))return 'BIOS: revisar clasificacion, no asignar portada de juego';
 if(/production test/i.test(name))return 'Programa de pruebas: revision manual';
 if(/\(proto\)/i.test(name))return 'Prototipo: falta confirmar arte especifico o aprobar recreacion';
 if(/\(demo\)/i.test(name))return 'Demo: falta confirmar arte de esa edicion';
 if(/\(OM\)/.test(name))return 'Variante Othello Multivision: confirmar referencia especifica';
 if(/Pokemon Party Mini - (?:Baseline Judge|Ricochet Dribble)/.test(name))return 'Minijuego: no sustituir automaticamente por caja de la compilacion';
 if(/\.nup$/i.test(name))return 'Confirmar tipo de archivo e identidad del juego';
 if(/ctgp|regravitified|newer|project m|sd remix|roster expansion|melee 64|retro track|neo mario|frozen edition|super clash|alex kidd in miracle world 2/i.test(name))return 'Posible modificacion: requiere imagen especifica revisada';
 return 'Sin coincidencia inequivoca: revisar titulo, variante y fuente';
}
for(const c of plan.candidates){if(covered.has(c.legacyId))continue;if(!platforms.has(c.platformCandidate))platforms.set(c.platformCandidate,[]);platforms.get(c.platformCandidate).push({id:c.legacyId,filename:c.filename,reason:reason(c.filename)});}
const allRows=[...platforms].sort((a,b)=>a[1].length-b[1].length).map(([name,files])=>({name,pending:files.length,files}));
const rows=allRows.filter(row=>row.pending<=20);
const allPath=root+'/reviews/pending-all-covers.json';await writeFile(allPath+'.next',JSON.stringify({updatedAt:new Date().toISOString(),reviewOnly:true,romWrites:0,pending:allRows.reduce((n,r)=>n+r.pending,0),platforms:allRows}),{mode:0o600});await rename(allPath+'.next',allPath);
const report={updatedAt:new Date().toISOString(),reviewOnly:true,romWrites:0,platforms:rows};const path=root+'/reviews/pending-small-covers.json';await writeFile(path+'.next',JSON.stringify(report),{mode:0o600});await rename(path+'.next',path);console.log(JSON.stringify({platforms:rows.length,pending:rows.reduce((n,r)=>n+r.pending,0),romWrites:0}));
