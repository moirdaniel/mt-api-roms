import {uuidPattern} from './domain.js';

export interface Field {
  type:'string'|'integer'|'boolean'|'array'|'object';format?:string;nullable?:boolean;
  minLength?:number;maxLength?:number;pattern?:string;enum?:string[];minimum?:number;maximum?:number;
  minItems?:number;maxItems?:number;items?:Field;properties?:Record<string,Field>;required?:string[];
  default?:unknown;additionalProperties?:boolean;
}
const text=(max=256):Field=>({type:'string',minLength:1,maxLength:max});
const optionalText=(max=256):Field=>({...text(max),nullable:true,default:null});
const id=():Field=>({type:'string',pattern:uuidPattern});
const optionalId=():Field=>({...id(),nullable:true,default:null});
const bool=(value=true):Field=>({type:'boolean',default:value});
const integer=(max=Number.MAX_SAFE_INTEGER):Field=>({type:'integer',minimum:0,maximum:max});
const values=(options:string[]):Field=>({type:'string',enum:options});
const list=(item:Field,max=32):Field=>({type:'array',items:item,maxItems:max,default:[]});
const date=():Field=>({type:'string',format:'date-time'});
const hash=():Field=>({type:'string',pattern:'^[a-f0-9]{64}$',nullable:true,default:null});
const language=():Field=>({type:'string',pattern:'^[a-z]{2,3}(?:-[A-Za-z0-9]{2,8})?$'});
export interface Entity {
  properties:Record<string,Field>;required:string[];refs?:Record<string,string>;
  unique?:string[][];immutable?:string[];writable:boolean;
}
export const entities:Record<string,Entity>={
  catalogEdits:{writable:true,properties:{artifactId:id(),displayTitle:optionalText(),description:optionalText(8000),coverArtifactId:optionalId(),manualCoverSha:hash(),groupWithArtifactId:optionalId(),separate:bool(false)},required:['artifactId','separate'],refs:{artifactId:'artifacts',coverArtifactId:'artifacts',groupWithArtifactId:'artifacts'},unique:[['artifactId']],immutable:['artifactId']},
  transferJobs:{writable:false,properties:{artifactId:id(),idempotencyKey:{...text(100),pattern:'^[A-Za-z0-9_-]{8,100}$'},state:values(['queued','downloading','verifying','ready','failed','cancelled']),bytesDone:integer(),totalBytes:integer(),sha256:hash(),sourceFingerprint:{...text(64),pattern:'^[a-f0-9]{64}$'},errorCode:optionalText(80),cancelRequested:bool(false)},required:['artifactId','idempotencyKey','state','bytesDone','totalBytes','sourceFingerprint','cancelRequested'],refs:{artifactId:'artifacts'},unique:[['idempotencyKey']]},
  downloadWorkers:{writable:false,properties:{leaseToken:id(),expiresAt:date()},required:['leaseToken','expiresAt']},
  transferRequests:{writable:false,properties:{artifactId:id(),jobId:id(),key:{...text(100),pattern:'^[A-Za-z0-9_-]{8,100}$'}},required:['artifactId','jobId','key'],refs:{artifactId:'artifacts',jobId:'transferJobs'},unique:[['key']]},
  platforms:{writable:true,properties:{slug:{...text(64),pattern:'^[a-z0-9]+(?:-[a-z0-9]+)*$'},name:text(100),manufacturer:text(100),extensions:list({...text(16),pattern:'^[a-z0-9]+$'}),enabled:bool(),iconAssetId:optionalId()},required:['slug','name','manufacturer','extensions','enabled'],unique:[['slug']],refs:{iconAssetId:'assets'}},
  games:{writable:true,properties:{title:text(),originalTitle:optionalText(),description:optionalText(8000),genres:list(text(64)),published:bool(false),coverAssetId:optionalId()},required:['title','published'],refs:{coverAssetId:'assets'}},
  releases:{writable:true,properties:{gameId:id(),platformId:id(),edition:text(100),publisher:optionalText(160),developer:optionalText(160),releaseDate:{...optionalText(10),pattern:'^\\d{4}-\\d{2}-\\d{2}$'},published:bool(false)},required:['gameId','platformId','edition','published'],refs:{gameId:'games',platformId:'platforms'},immutable:['gameId','platformId']},
  variants:{writable:true,properties:{releaseId:id(),label:text(),kind:values(['unknown','original','translation','mod']),baseVariantId:optionalId(),regions:list(text(32)),languages:list(language()),languageEvidence:values(['unknown','filename','verified']),revision:optionalText(80)},required:['releaseId','label','kind','languageEvidence'],refs:{releaseId:'releases',baseVariantId:'variants'},immutable:['releaseId','kind','baseVariantId']},
  artifacts:{writable:true,properties:{variantId:id(),format:{...text(16),pattern:'^[a-z0-9]+$'},byteSize:integer(),sha256:hash(),verification:values(['unverified']),label:text()},required:['variantId','format','byteSize','label','verification'],refs:{variantId:'variants'},immutable:['variantId','verification']},
  artifactParts:{writable:true,properties:{artifactId:id(),position:integer(127),filename:text(255),byteSize:integer(),sha256:hash()},required:['artifactId','position','filename','byteSize'],refs:{artifactId:'artifacts'},unique:[['artifactId','position']],immutable:['artifactId']},
  sourceAccounts:{writable:true,properties:{provider:values(['local','smb','nfs','gdrive','opendrive','s3','box']),label:text(100),enabled:bool(false),secretRef:{...optionalText(120),pattern:'^secret://apiroms/[A-Za-z0-9_-]+$'}},required:['provider','label','enabled'],immutable:['provider']},
  sourceLocations:{writable:true,properties:{artifactId:id(),accountId:id(),providerFileId:text(200),sourceVersion:text(160),relativePath:text(1024),available:bool(false)},required:['artifactId','accountId','providerFileId','sourceVersion','relativePath','available'],refs:{artifactId:'artifacts',accountId:'sourceAccounts'},unique:[['accountId','providerFileId','sourceVersion']],immutable:['artifactId','accountId','providerFileId']},
  libraries:{writable:true,properties:{name:text(100),platformId:id(),enabled:bool(false),roots:list({type:'object',additionalProperties:false,properties:{accountId:id(),folderId:text(200)},required:['accountId','folderId']},8)},required:['name','platformId','enabled','roots'],refs:{platformId:'platforms'},immutable:['platformId']},
  assets:{writable:true,properties:{kind:values(['cover','background','screenshot','platform-icon']),storageKey:text(256),mimeType:values(['image/png','image/jpeg','image/webp']),byteSize:integer(8388608),sha256:hash(),provider:text(100),attribution:optionalText(1000),licenseNote:optionalText(1000)},required:['kind','storageKey','mimeType','byteSize','provider'],unique:[['storageKey']]},
  legacyAliases:{writable:true,properties:{namespace:values(['nas-file-v1']),value:{...text(64),pattern:'^[a-f0-9]{64}$'},entityType:values(['artifacts']),entityId:id()},required:['namespace','value','entityType','entityId'],refs:{entityId:'artifacts'},unique:[['namespace','value']],immutable:['namespace','value','entityType','entityId']},
  scanJobs:{writable:false,properties:{libraryId:id(),state:values(['queued','running','completed','failed','cancelled']),filesSeen:integer(),message:optionalText(500)},required:['libraryId','state','filesSeen'],refs:{libraryId:'libraries'}},
  preparationJobs:{writable:false,properties:{artifactId:id(),deviceId:id(),state:values(['queued','preparing','verifying','ready','failed','cancelled']),bytesDone:integer(),idempotencyKey:text(100)},required:['artifactId','deviceId','state','bytesDone','idempotencyKey'],refs:{artifactId:'artifacts',deviceId:'devices'},unique:[['deviceId','idempotencyKey']]},
  cacheEntries:{writable:false,properties:{artifactId:id(),storageKey:text(256),byteSize:integer(),sha256:{type:'string',pattern:'^[a-f0-9]{64}$'},state:values(['partial','verified','evicting']),lastAccessedAt:date()},required:['artifactId','storageKey','byteSize','sha256','state','lastAccessedAt'],refs:{artifactId:'artifacts'},unique:[['storageKey']]},
  leases:{writable:false,properties:{cacheEntryId:id(),deviceId:id(),expiresAt:date()},required:['cacheEntryId','deviceId','expiresAt'],refs:{cacheEntryId:'cacheEntries',deviceId:'devices'}},
  devices:{writable:false,properties:{name:text(100),kind:values(['ps5','ps4','pc','other']),tokenHash:{type:'string',pattern:'^[a-f0-9]{64}$'},enabled:bool(false)},required:['name','kind','tokenHash','enabled']},
  installations:{writable:false,properties:{deviceId:id(),artifactId:id(),state:values(['downloading','verified','removed']),byteSize:integer(),sha256:hash(),reportedAt:date()},required:['deviceId','artifactId','state','byteSize','reportedAt'],refs:{deviceId:'devices',artifactId:'artifacts'},unique:[['deviceId','artifactId']]},
};

export function httpField(field:Field):Record<string,unknown>{
  const {nullable,...rest}=field;
  return {...rest,type:nullable?[field.type,'null']:field.type,
    ...(field.items?{items:httpField(field.items)}:{}),
    ...(field.properties?{properties:Object.fromEntries(Object.entries(field.properties).map(([k,v])=>[k,httpField(v)]))}:{})};
}
export function bodySchema(name:string,patch=false){
  const e=entities[name];const properties=Object.fromEntries(Object.entries(e.properties).filter(([k])=>!patch||!e.immutable?.includes(k)).map(([k,v])=>{const s=httpField(v);if(patch)delete s.default;return [k,s];}));
  return {type:'object',additionalProperties:false,properties,...(patch?{minProperties:1}:{required:e.required})};
}
function mongoField(field:Field):Record<string,unknown>{
  const {type,format,nullable,default:_default,...rest}=field;
  const bsonType=format==='date-time'?'date':type==='integer'?['int','long','double']:type==='boolean'?'bool':type;
  return {...rest,bsonType:nullable?[...(Array.isArray(bsonType)?bsonType:[bsonType]),'null']:bsonType,...(type==='integer'?{multipleOf:1}:{}),
    ...(field.items?{items:mongoField(field.items)}:{}),
    ...(field.properties?{properties:Object.fromEntries(Object.entries(field.properties).map(([k,v])=>[k,mongoField(v)]))}:{})};
}
export function mongoSchema(name:string){
  const e=entities[name];
  return {bsonType:'object',additionalProperties:false,required:['_id','ownerId','createdAt','updatedAt','version',...e.required],properties:{
    _id:mongoField(id()),ownerId:mongoField(id()),createdAt:{bsonType:'date'},updatedAt:{bsonType:'date'},version:{bsonType:'int',minimum:1},
    ...Object.fromEntries(Object.entries(e.properties).map(([k,v])=>[k,mongoField(v)]))}};
}
