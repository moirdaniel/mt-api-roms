import {mkdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const repo='fabricecaruso/es-theme-carbon';
const info=await (await fetch(`https://api.github.com/repos/${repo}/commits/master`)).json();
if(!/^[a-f0-9]{40}$/.test(info.sha))throw Error('Missing immutable source revision');
const root=new URL('../web/hardware/',import.meta.url);await mkdir(root,{recursive:true});
const names=['nes','snes','n64','gc','wii','wiiu','switch','gb','gbc','gba','nds','3ds','psx','ps2','ps3','ps4','psp','psvita','genesis','dreamcast','saturn','mastersystem','gamegear','xbox','xbox360','neogeo','neogeocd','arcade','atari2600','atari5200','atari7800','atarijaguar','lynx','3do','pcengine','pcenginecd','segacd','sega32x','ngp','ngpc','wonderswan','wonderswancolor','colecovision','intellivision','vectrex','amiga1200','amstradcpc','atomiswave','c20','cdi','c64','fds','fbneo','gameandwatch','naomi','pokemini'];
const items=[];
for(const name of names){
 const url=`https://raw.githubusercontent.com/${repo}/${info.sha}/art/consoles/${name}.png`;
 const response=await fetch(url);if(response.status===404)continue;if(!response.ok)throw Error(`Image HTTP ${response.status}`);
 const bytes=Buffer.from(await response.arrayBuffer());
 if(bytes.length>4000000||!bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))throw Error('Invalid image');
 await writeFile(new URL(name+'.png',root),bytes);
 items.push({name,url,byteSize:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')});
}
await writeFile(new URL('sources.json',root),JSON.stringify({repository:`https://github.com/${repo}`,revision:info.sha,license:'Upstream artwork rights must be reviewed before redistribution or commercial release; trademarks belong to their owners.',items},null,2));
console.log(JSON.stringify({images:items.length,bytes:items.reduce((n,i)=>n+i.byteSize,0)}));
