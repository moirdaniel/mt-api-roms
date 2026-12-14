const formats={n64:['zip','7z','z64','n64','rom'],gamecube:['rvz','iso','gcz','chd'],wii:['rvz','iso','wbfs','gcz'],gb:['gb','zip','7z'],gba:['gba','zip','7z'],'3ds':['3ds','cia','cxi','zip','7z'],ds:['nds','zip','7z','rar'],ps1:['chd','cue','bin','iso','pbp','zip','7z'],ps2:['iso','chd','cso','gz','zip','7z'],ps3:['iso','pkg','zip','7z'],ps4:['pkg','zip','7z'],ps5:['pkg','zip','7z'],neogeo:['zip','7z'],dreamcast:['chd','cdi','gdi','zip','7z'],switch:['nsp','xci','nsz','xcz','zip','7z'],switch2:['nup','nsp','xci','nsz','xcz','zip','7z'],wiiu:['wux','wud','wua','zip','7z'],xbox:['iso','xiso','zip','7z'],xbox360:['iso','zip','7z']};
export function planConsoleDownload(key,sources,cachedIds,maxFileBytes,remainingBytes){
 if(!Object.hasOwn(formats,key))return {state:'unsupported_console'};
 if(![maxFileBytes,remainingBytes].every(n=>Number.isSafeInteger(n)&&n>=0))throw Error('Invalid test budget');
 const valid=sources.filter(s=>Number.isSafeInteger(s.byteSize)&&s.byteSize>0&&formats[key].includes(s.path.split('.').at(-1).toLowerCase())).sort((a,b)=>a.byteSize-b.byteSize);
 if(!valid.length)return {state:'no_supported_source'};
 const fresh=valid.filter(s=>!cachedIds.has(s.artifactId));if(!fresh.length)return {state:'already_cached'};
 const source=fresh[0];
 if(source.byteSize>maxFileBytes)return {state:'blocked_file_limit',source};
 if(source.byteSize>remainingBytes)return {state:'blocked_cache_budget',source};
 return {state:'ready_to_test',source};
}
