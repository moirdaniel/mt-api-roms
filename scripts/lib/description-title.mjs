import {cleanTitle} from './enrichment.mjs';
export const descriptionFocus=new Set(['nes','snes','gc','wii']);
export function legacyDescriptionTitle(filename,format,key){
 if(!descriptionFocus.has(key))return cleanTitle(filename,format);
 let name=filename.replace(/\((ESP|Spa)\)/gi,'(Es)');
 if(key==='gc'||key==='wii')name=name.replace(/\[([A-Z0-9]{6})\]/g,(whole,id)=>{
  const valid=(key==='gc'?/^[GD][A-Z0-9]{5}$/:/^[RSHW][A-Z0-9]{5}$/).test(id)&&'PEJKDFISATHRLMVBNQ'.includes(id[3]);
  return valid&&!['HACKED','UPDATE'].includes(id)?' ':whole;
 });
 const title=cleanTitle(name,format);if(!title)return null;
 const suffix=title.match(/,\s*(The|A|An)$/i);return suffix?suffix[1]+' '+title.slice(0,suffix.index).trim():title;
}
export function descriptionTitle(filename,format,key){
 if(!['gb','gbc','gba'].includes(key))return legacyDescriptionTitle(filename,format,key);
 const normalized=filename.replace(/[([](U|E|J|W)[)\]]/g,(_all,tag)=>'('+({U:'USA',E:'Europe',J:'Japan',W:'World'})[tag]+')').replace(/\((?:SGB Enhanced|GB Compatible)\)/gi,' ');
 const title=cleanTitle(normalized,format);if(!title)return null;
 const suffix=title.match(/,\s*(The|A|An)$/i);return suffix?suffix[1]+' '+title.slice(0,suffix.index).trim():title;
}
