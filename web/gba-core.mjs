export const GBA_CORE_VERSION='mgba-wasm-0.3.1',MAX_DOWNLOAD=40*1024*1024,MAX_ROM=32*1024*1024;
export function isGba(f){return /(?:\bGBA\b|Game[ -]?Boy Advance)/i.test(f.platform?.name??'')&&['gba','zip'].includes(f.format)&&f.byteSize>0&&f.byteSize<=MAX_DOWNLOAD;}
export function validateRom(bytes){if(!(bytes instanceof Uint8Array)||bytes.length<192||bytes.length>MAX_ROM||bytes[0xb2]!==0x96)throw Error('El archivo no es un cartucho GBA compatible.');return bytes;}
export function slotKey(sha,slot){if(!/^[a-f0-9]{64}$/.test(sha)||!['auto','1','2','3'].includes(String(slot)))throw Error('Guardado GBA no valido.');return 'gba:'+sha+':'+slot;}
export function validateSave(value,sha){if(!value||value.format!=='apiroms-gba-save'||value.version!==1||value.core!==GBA_CORE_VERSION||value.romSha256!==sha||!(value.data instanceof Uint8Array)||!value.data.length||value.data.length>4*1024*1024)throw Error('El guardado no corresponde a esta ROM GBA o version del motor.');return value;}
