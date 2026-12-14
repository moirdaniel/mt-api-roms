import {createHash} from 'node:crypto';

export function legacyAlias(libraryId:string,fileId:string){
  for(const id of [libraryId,fileId])if(!/^[A-Za-z0-9_-]{1,200}$/.test(id))throw Error('Invalid source identifier');
  return createHash('sha256').update(libraryId+'/'+fileId).digest('hex');
}
// Same reserve/budget contract as moir-drive-gateway cache-files.ts; no disk access.
export function checkBudget(used:number,required:number,free:number,limit:number,reserve:number){
  if(![used,required,free,limit,reserve].every(v=>Number.isSafeInteger(v)&&v>=0))throw Error('Invalid disk measurement');
  if(used+required>limit)throw Error('Cache budget exceeded');
  if(free-required<reserve)throw Error('Free disk reserve would be exceeded');
}
export function relativePath(path:string){
  if(!path||path.length>1024||/[\x00-\x1f\\:]/.test(path)||path.split('/').some(p=>!p||p==='.'||p==='..'))throw Error('Invalid relative path');
  return path;
}
export const uuidPattern='^[a-f0-9]{8}-[a-f0-9]{4}-[1-5][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$';
export const isId=(value:unknown):value is string=>typeof value==='string'&&new RegExp(uuidPattern).test(value);
export function cursorEncode(id:string,scope:string){
  if(!isId(id))throw Error('Invalid cursor id');
  return Buffer.from(JSON.stringify({id,scope})).toString('base64url');
}
export function cursorDecode(cursor:string,scope:string){
  if(cursor.length>1024||!/^[A-Za-z0-9_-]+$/.test(cursor))throw Error('Invalid cursor');
  const decoded=JSON.parse(Buffer.from(cursor,'base64url').toString());
  if(!decoded||decoded.scope!==scope||!isId(decoded.id)||Object.keys(decoded).length!==2)throw Error('Invalid cursor scope');
  return decoded.id as string;
}
export function searchLiteral(value:string){return value.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');}
