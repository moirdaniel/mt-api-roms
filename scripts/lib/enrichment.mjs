export function titleKey(value){return value.normalize('NFKC').toLowerCase().replace(/&/g,' and ').replace(/[’']/g,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim();}
export function cleanTitle(filename,format){
 if(format&&/^[a-z0-9]{1,16}$/i.test(format)&&filename.toLowerCase().endsWith('.'+format.toLowerCase()))filename=filename.slice(0,-format.length-1);
 let title=filename.replace(/\.(?:zip|7z|gba|gbc?|nes|sfc|smc|z64|n64|v64|iso|rvz|wbfs|bin|cue|chd|nsp|xci|nds|3ds|cso|gdi|md|smd)$/i,'');
 // Only discard recognised dump tags. Unknown annotations, hacks and translations stay pending.
 const tags=[...title.matchAll(/[([]([^()[\]]+)[)\]]/g)];
 for(const tag of tags){if(!tag[1].split(/,\s*/).every(token=>/^(?:USA|Europe|Japan|World|Australia|Canada|Spain|France|Germany|Italy|Korea|China|Taiwan|Brazil|UK|En|Es|Fr|De|It|Pt|Ja|Nl|Ko|Zh|Rev [0-9A-Z.]+|Disc \d+|v\d+(?:\.\d+)*|[!]?)$/i.test(token)))return null;title=title.replace(tag[0],' ');}
 title=title.replace(/\s+/g,' ').trim();return title.length>=3?title:null;
}
export function platformKey(name){const n=name.toLowerCase().replace(/[^a-z0-9]/g,'');return ({genesis:'megadrive',megadrive:'megadrive',nes:'nes',snes:'snes',nintendo64:'n64',gameboy:'gb',gameboyadvanced:'gba',gameboycolor:'gbc',gamecube:'gc',wii:'wii',wiiu:'wiiu',nds:'nds',n3ds:'3ds',playstation:'ps1',playstation2:'ps2',playstation3:'ps3',psp:'psp',dreamcast:'dreamcast',mastersystem:'mastersystem',xbox:'xbox',xbox360:'xbox360',nintendoswitch:'switch',psvita:'vita',virtualboy:'vb',atarijaguar:'jaguar',atari2600:'a2600',atari5200:'a5200',atari7800:'a7800',atarilinx:'lynx'})[n]??null;}
export function uniqueEntity(entities,title,platformId){const key=titleKey(title);const matches=entities.filter(e=>[...Object.values(e.labels??{}),...['en','es','mul'].flatMap(lang=>e.aliases?.[lang]??[])].some(l=>typeof l.value==='string'&&titleKey(l.value)===key)&&(e.claims?.P400??[]).some(c=>c.mainsnak?.datavalue?.value?.id===platformId));return matches.length===1?matches[0]:null;}
