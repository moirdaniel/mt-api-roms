import {createHash} from 'node:crypto';
export function deletionPreview(file:{id:string;filename:string;byteSize:number},sources:{artifactId:string;provider?:string;fileId:string;path:string;rootFolderId:string}[],otherVersions:{id:string;filename:string}[]){
 const locations=sources.filter(s=>s.artifactId===file.id&&s.provider==='gdrive').map(s=>({fileId:s.fileId,path:s.path,rootFolderId:s.rootFolderId}));
 const scope={artifactId:file.id,filename:file.filename,byteSize:file.byteSize,locations,otherVersions:otherVersions.filter(v=>v.id!==file.id).map(v=>({id:v.id,filename:v.filename}))};
 return {...scope,fingerprint:createHash('sha256').update(JSON.stringify(scope)).digest('hex'),executable:false,blockedReason:locations.length===1?'drive_read_only':locations.length?'ambiguous_source':'no_drive_source',preserveSaves:true,dryRun:true};
}
