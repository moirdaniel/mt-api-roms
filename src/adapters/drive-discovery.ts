import {legacyAlias,relativePath} from '../domain.js';
import {importId} from './nas-import.js';
import {validateDriveSource,type ConsoleSource,type DriveRoot,type DriveSource} from '../downloads/drive-sources.js';
const computerFormats:Record<string,string[]>={c64:['d64','d71','d81','g64','nib','nbz','t64','prg','p00','crt','tap','zip'],amstradcpc:['dsk','sna','tap','cdt','voc','zip']};
export interface DiscoveryRecord {library:string;libraryId:string;fileId:string;path:string;extension:string;name:string;bytes:number|string}
const reviewedFormats:Record<string,string[]>={atarilynx:['lnx','zip'],atarijaguar:['j64','jag','rom','abs','cof','bin','prg','zip'],atari2600:['a26','bin','zip'],atari5200:['a52','bin','zip'],atari7800:['a78','bin','zip'],mastersystem:['sms'],fbneo:['zip'],virtualboy:['vb'],gx4000:['cpr'],intellivision:['int','rom'],mame:['zip'],msx2:['rom'],ngpc:['ngc'],openbor:['pak'],pcengine:['pce'],pcenginecd:['chd'],pico8:['p8'],supergrafx:['pce'],vectrex:['vec'],wonderswan:['ws'],wonderswancolor:['wsc'],x68000:['zip'],zx81:['p'],zxspectrum:['z80','tap','tzx'],odyssey2:['bin'],gamegear:['gg'],model2:['zip'],model3:['zip'],saturn:['chd'],sg1000:['sg']};
const formats:Record<string,string[]>={nes:['nes','unf','unif','zip','7z'],snes:['sfc','smc','zip','7z'],genesis:['md','gen','smd','bin','zip','7z'],n64:['z64','n64','v64','zip','7z'],gamecube:['iso','rvz','gcz','ciso','nkit','zip','7z'],wii:['iso','rvz','wbfs','gcz','ciso','zip','7z'],gb:['gb','gbc','zip','7z'],gbc:['gbc','gb','zip','7z'],gba:['gba','zip','7z'],'3ds':['3ds','cci','cxi','cia','zip','7z'],ds:['nds','zip','7z'],ps1:['bin','cue','chd','iso','pbp','zip','7z'],ps2:['iso','chd','bin','cue','gz','cso','zip','7z'],ps3:['iso','pkg','zip','7z'],ps4:['pkg'],ps5:['pkg'],neogeo:['zip','7z'],dreamcast:['chd','gdi','cdi','bin','zip','7z'],switch:['nsp','xci','nsz','xcz','zip','7z'],switch2:['nsp','xci','nsz','xcz','zip','7z'],wiiu:['wud','wux','wua','zip','7z'],xbox:['iso','xiso','zip','7z'],xbox360:['iso','zip','7z']};
const names:Record<string,string>={nes:'NES',snes:'SNES',genesis:'Genesis',n64:'Nintendo 64',gamecube:'GameCube',wii:'Wii',gb:'Gameboy',gbc:'Gameboy Color',gba:'Gameboy Advanced','3ds':'N3DS',ds:'NDS',ps1:'PlayStation',ps2:'PlayStation 2',ps3:'PlayStation 3',switch:'Nintendo Switch',switch2:'Nintendo Switch 2',wiiu:'Wii U',xbox:'Xbox',xbox360:'Xbox 360',neogeo:'neogeo',dreamcast:'dreamcast'};
export function discoverDriveRows(config:ConsoleSource,root:DriveRoot,files:unknown,snapshot:DiscoveryRecord[],previous:DriveSource[],owner:string,limit=50){
 if(!Array.isArray(files)||files.length>100000)throw Error('Invalid discovery listing');
 const records:DiscoveryRecord[]=[],sources:DriveSource[]=[];let existing=0,skipped=0,review=0,deferred=0;
 if(!config.enabled)return {records,sources,existing,skipped:files.length,review,deferred};
 const acceptedFormats=formats[config.key]??reviewedFormats[config.key]??computerFormats[config.key];
 const library=snapshot.find(r=>r.libraryId===config.libraryId)?.library??names[config.key];if(!library||!acceptedFormats)throw Error('Unsupported discovery console');
 const known=new Map(snapshot.map(r=>[r.libraryId+'/'+r.fileId,r])),prior=new Map(previous.map(s=>[s.artifactId,s]));
 const counts=new Map<string,Set<string>>();for(const f of files)if(typeof f?.Path==='string'){if(!counts.has(f.Path))counts.set(f.Path,new Set());counts.get(f.Path)!.add(f.ID);}
 const seen=new Map<string,string>();
 for(const f of files){try{
  if(!f||f.IsDir||typeof f.Path!=='string'||typeof f.ID!=='string'||!Number.isSafeInteger(f.Size)||f.Size<1){skipped++;continue;}
  relativePath(f.Path.replaceAll(':','_'));if(/(?:^|\/)(?:bios|saves?|states?|savestates?|screenshots?|covers?|config(?:s|uration)?|nvram|cheats?|backups?)(?:\/|$)/i.test(f.Path)){skipped++;continue;}
  const name=f.Path.split('/').at(-1)!,extension=name.split('.').at(-1)!.toLowerCase();if(name.length>255||!acceptedFormats.includes(extension)){skipped++;continue;}
  if(['atarilynx','atarijaguar'].includes(config.key)&&/^(?:\[BIOS\]|BIOS(?:[\s._-]|$))/i.test(name)){skipped++;continue;}
  if((config.key==='mame'||config.key==='fbneo')&&/^(?:neogeo|pgm|skns|stvbios|awbios|naomi|qsound|konamigx|namcoc69|cpzn1|cpzn2|hng64|tps)(?: \(\d+\))?\.zip$/i.test(name)){review++;continue;}
  if(counts.get(f.Path)!.size!==1){review++;continue;}
  const artifactId=importId(owner,'artifacts',legacyAlias(config.libraryId,f.ID)),path=[root.path,f.Path].filter(Boolean).join('/');
  const source=validateDriveSource({provider:'gdrive',artifactId,consoleKey:config.key,remote:root.remote,rootFolderId:root.rootFolderId,fileId:f.ID,path,byteSize:f.Size,md5:f.Hashes?.md5??f.Hashes?.MD5});
  const signature=JSON.stringify(source);if(seen.has(f.ID)){if(seen.get(f.ID)!==signature)review++;continue;}seen.set(f.ID,signature);
  const old=known.get(config.libraryId+'/'+f.ID),oldSource=prior.get(artifactId);
  const rebound=previous.find(s=>s.fileId===f.ID&&s.consoleKey===config.key&&s.remote===root.remote&&s.rootFolderId===root.rootFolderId&&s.artifactId!==artifactId);
  if(rebound){if(rebound.byteSize!==source.byteSize||rebound.md5!==source.md5){review++;continue;}existing++;sources.push({...source,artifactId:rebound.artifactId});continue;}
  if(old&&(Number(old.bytes)!==f.Size||old.name!==name)||oldSource&&(oldSource.md5!==source.md5||oldSource.path!==source.path||oldSource.remote!==source.remote||oldSource.rootFolderId!==source.rootFolderId)){review++;continue;}
  if(old){existing++;sources.push(source);continue;}
  if(snapshot.some(r=>r.fileId===f.ID&&r.libraryId!==config.libraryId)){review++;continue;}
  if(records.length>=limit){deferred++;continue;}
  const record={library,libraryId:config.libraryId,fileId:f.ID,path,extension,name,bytes:f.Size};records.push(record);sources.push(source);known.set(config.libraryId+'/'+f.ID,record);
 }catch{skipped++;}}
 return {records,sources,existing,skipped,review,deferred};
}
