import {legacyAlias} from '../domain.js';

interface Record {library:string;libraryId:string;fileId:string;path:string;extension:string;name:string;bytes?:string|number}
export interface Candidate {legacyNamespace:'nas-file-v1';legacyId:string;sourceLibraryId:string;sourceFileId:string;platformCandidate:string;filename:string;format:string;byteSize:number;languageEvidence:'unknown';reviewRequired:true}
const excluded=new Set(['txt','pdf','jpg','jpeg','png','nfo','xml','dat','ini','cfg','db','srm','sav','state','md5','sha1','sha256','sfv']);
export function planNasSnapshot(input:unknown){
  if(!Array.isArray(input)||input.length>100000)throw Error('Expected a bounded NAS metadata array');
  const candidates:Candidate[]=[];const seen=new Map<string,string>();let skipped=0,duplicates=0;
  for(const raw of input){
    if(!raw||typeof raw!=='object')throw Error('Invalid metadata record');
    const r=raw as Record;
    for(const field of ['library','libraryId','fileId','path','extension','name'] as const)
      if(typeof r[field]!=='string'||r[field].length>4096||/[\x00-\x1f]/.test(r[field]))throw Error('Invalid metadata field');
    const extension=r.extension.toLowerCase();
    if(!extension||excluded.has(extension)||r.library.toLowerCase().includes('bios')){++skipped;continue;}
    if(!/^[a-z0-9]{1,16}$/.test(extension))throw Error('Invalid format');
    const size=String(r.bytes??'0');if(!/^\d{1,16}$/.test(size)||!Number.isSafeInteger(Number(size)))throw Error('Unsafe byte size');
    const id=legacyAlias(r.libraryId,r.fileId);
    const candidate:Candidate={legacyNamespace:'nas-file-v1',legacyId:id,sourceLibraryId:r.libraryId,sourceFileId:r.fileId,platformCandidate:r.library,filename:r.name,format:extension,byteSize:Number(size),languageEvidence:'unknown',reviewRequired:true};
    const signature=JSON.stringify(candidate);
    if(seen.has(id)){if(seen.get(id)!==signature)throw Error('Conflicting source identity');++duplicates;continue;}
    seen.set(id,signature);candidates.push(candidate);
  }
  return {mode:'dry-run' as const,records:input.length,skipped,duplicates,candidates,romsRead:0,databaseWrites:0};
}
