export const CORE_VERSION='3.1.0',MAX_ROM=4*1024*1024,MAX_DOWNLOAD=8*1024*1024;
export function isNes(file){return /(?:\bNES\b|Nintendo Entertainment System)/i.test(file.platform?.name??'')&&['nes','zip'].includes(file.format)&&file.byteSize>0&&file.byteSize<=MAX_DOWNLOAD;}
export function validateCartridge(bytes){
 if(!(bytes instanceof Uint8Array)||bytes.length<16||bytes.length>MAX_ROM||bytes[0]!==78||bytes[1]!==69||bytes[2]!==83||bytes[3]!==26)throw Error('El archivo no es una ROM NES compatible.');
 if((bytes[7]&12)===8)throw Error('Esta primera version no admite cabeceras NES 2.0.');
 const expected=16+(bytes[6]&4?512:0)+bytes[4]*16384+bytes[5]*8192;
 if(!bytes[4]||bytes.length<expected)throw Error('La ROM NES esta incompleta.');return bytes;
}
export function validateSave(value,sha){
 if(!value||value.format!=='apiroms-nes-save'||value.version!==1||value.core!==CORE_VERSION||value.romSha256!==sha||!value.state||typeof value.state!=='object'||!value.state.cpu||!value.state.ppu)throw Error('El guardado no corresponde a esta ROM o version del emulador.');
 if(value.frame&&(!Array.isArray(value.frame)||value.frame.length!==256*240||value.frame.some(n=>!Number.isInteger(n)||n<0||n>0xffffffff)))throw Error('La imagen del guardado no es valida.');
 return value;
}
export const saveKey=(sha,slot)=>{if(!/^[a-f0-9]{64}$/.test(sha)||!['auto','1','2','3'].includes(String(slot)))throw Error('Guardado no valido.');return 'nes:'+sha+':'+slot;};
