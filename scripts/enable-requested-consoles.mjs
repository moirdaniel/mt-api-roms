import {readFile,writeFile,rename} from 'node:fs/promises';
import {parseConsoleSources} from '../dist/downloads/drive-sources.js';
const requested={n64:'Nintendo 64',gamecube:'GameCube',wii:'Wii',gb:'Gameboy',gba:'Gameboy Advanced','3ds':'N3DS',ds:'NDS',ps1:'PlayStation',ps2:'PlayStation 2',ps3:'PlayStation 3',ps4:'PlayStation 4',ps5:'PlayStation 5',neogeo:'neogeo',dreamcast:'dreamcast',switch:'Nintendo Switch',switch2:'Nintendo Switch 2',wiiu:'Wii U',xbox:'Xbox',xbox360:'Xbox 360'};
const settings=parseConsoleSources(JSON.parse(await readFile('.local/console-sources.json','utf8')));
const rows=(await readFile('.local/all-library-paths.jsonl','utf8')).replace(/^\uFEFF/,'').trim().split(/\r?\n/).map(line=>JSON.parse(line));
const added=[],missing=[];
for(const [key,name] of Object.entries(requested)){
 const library=rows.find(r=>r.name===name);if(!library){missing.push({key,name,reason:'no_existing_library'});continue;}
 if(settings.consoles.some(c=>c.key===key)){throw Error('Requested console already configured; do not overwrite');}
 settings.consoles.push({key,enabled:true,libraryId:library.id,roots:library.sources.map(s=>({remote:'cloud',rootFolderId:s.folderId,path:'',recursive:true}))});added.push({key,name,roots:library.sources.length});
}
parseConsoleSources(settings);
await writeFile('.local/console-sources.json.tmp',JSON.stringify(settings,null,2),{mode:0o600});await rename('.local/console-sources.json.tmp','.local/console-sources.json');
const report={added,missing,existingConsolesPreserved:['nes','snes','genesis'],remoteWrites:0};
await writeFile('.local/multiconsole-configuration.json',JSON.stringify(report,null,2),{mode:0o600});console.log(JSON.stringify(report));
