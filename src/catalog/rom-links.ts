import {readFile,writeFile,rename,open,unlink,stat} from 'node:fs/promises';import {resolve} from 'node:path';
import {isId} from '../domain.js';import {validateDriveSource,type DriveSource,type DriveRoot} from '../downloads/drive-sources.js';
export type OriginState='available'|'missing'|'offline'|'unknown';
export interface RomLink {state:OriginState;checkedAt:string;reason:string;source?:DriveSource;history?:{state:OriginState;checkedAt:string;reason:string}[]}
export interface RomLinks {version:1;revision:number;items:Record<string,RomLink>}
export function validateRomLinks(raw:unknown):RomLinks{
 const d=raw as RomLinks;if(!d||d.version!==1||!Number.isSafeInteger(d.revision)||!d.items||Array.isArray(d.items)||Object.keys(d.items).length>100000)throw Error('invalid_rom_links');
 for(const [id,item] of Object.entries(d.items)){if(!isId(id)||!['available','missing','offline','unknown'].includes(item.state)||!Number.isFinite(Date.parse(item.checkedAt))||typeof item.reason!=='string'||item.reason.length>100)throw Error('invalid_rom_link');if(item.source&&validateDriveSource(item.source).artifactId!==id)throw Error('invalid_rom_link_identity');}
 return d;
}
export async function readRomLinks(root:string):Promise<RomLinks>{const file=resolve(root,'rom-links.json');try{if((await stat(file)).size>32*1024*1024)throw Error('rom_links_size');return validateRomLinks(JSON.parse(await readFile(file,'utf8')));}catch(e){if((e as NodeJS.ErrnoException).code==='ENOENT')return {version:1,revision:0,items:{}};throw e;}}
export async function saveRomLink(root:string,id:string,item:RomLink){
 return saveRomLinkBatch(root,{[id]:item});
}
export async function saveRomLinkBatch(root:string,updates:Record<string,RomLink>,expectedRevision?:number){
 const path=resolve(root,'rom-links.json'),lockPath=path+'.lock';let lock;try{lock=await open(lockPath,'wx',0o600);}catch(e){if((e as NodeJS.ErrnoException).code==='EEXIST')return null;throw e;}
 try{const data=await readRomLinks(root);if(expectedRevision!==undefined&&data.revision!==expectedRevision)return null;for(const [id,item] of Object.entries(updates)){const old=data.items[id];data.items[id]={...item,history:[...(old?.history??[]),...(old&&old.state!==item.state?[{state:old.state,checkedAt:old.checkedAt,reason:old.reason}]:[])].slice(-20)};}data.revision++;validateRomLinks(data);await writeFile(path+'.next',JSON.stringify(data),{mode:0o600});await rename(path+'.next',path);return data;}finally{await lock.close();await unlink(lockPath);}
}
export function sourceInsideRoot(s:DriveSource,r:DriveRoot){return s.remote===r.remote&&s.rootFolderId===r.rootFolderId&&(!r.path||s.path.startsWith(r.path+'/'))&&(r.recursive||!(r.path?s.path.slice(r.path.length+1):s.path).includes('/'));}
export function inspectDriveListing(source:DriveSource,root:DriveRoot,files:unknown,format:string){
 if(!Array.isArray(files)||files.length>100000||files.some(f=>!f||typeof f.ID!=='string'||!f.ID||typeof f.Path!=='string'||typeof f.IsDir!=='boolean'||!Number.isSafeInteger(f.Size)||f.Size<0))throw Error('incomplete_source_listing');
 const candidates:DriveSource[]=[];let sameId=false,original:DriveSource|undefined;
 for(const raw of files){const f=raw as {ID?:string;Path?:string;Size?:number;IsDir?:boolean;Hashes?:{md5?:string;MD5?:string}};if(f.IsDir||typeof f.Path!=='string')continue;if(f.ID===source.fileId)sameId=true;
  if(f.Size!==source.byteSize||(f.Hashes?.md5??f.Hashes?.MD5)!==source.md5||!f.Path.toLowerCase().endsWith('.'+format.toLowerCase()))continue;
  try{const s=validateDriveSource({...source,remote:root.remote,rootFolderId:root.rootFolderId,fileId:f.ID,path:[root.path,f.Path].filter(Boolean).join('/')});if(s.fileId===source.fileId)original=s;else candidates.push(s);}catch{}
 }
 if(original)return {state:'available' as const,reason:'exact_id_size_checksum',source:original,candidates};
 if(!sourceInsideRoot(source,root))return {state:'unknown' as const,reason:'other_root_not_absence_evidence',candidates};
 return {state:sameId?'unknown' as const:'missing' as const,reason:sameId?'original_content_changed':'absent_from_complete_listing',candidates};
}
