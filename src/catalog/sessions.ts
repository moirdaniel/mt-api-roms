import {createHash,randomBytes} from 'node:crypto';
export function sameLocalOrigin(host:string|undefined,origin:string|undefined,trustedOrigin?:string){
 try{if(!host)return false;const url=new URL('http://'+host);
  if(trustedOrigin){const trusted=new URL(trustedOrigin);if(trusted.host===host&&['http:','https:'].includes(trusted.protocol))return !origin||new URL(origin).origin===trusted.origin;}
  if(!['127.0.0.1','localhost','[::1]'].includes(url.hostname))return false;return !origin||new URL(origin).origin===url.origin;
 }catch{return false;}
}
const hash=(value:string)=>createHash('sha256').update(value).digest('hex');
export class CatalogSessions {
 private sessions=new Map<string,number>();private links=new Map<string,number>();
 constructor(private now=Date.now){}
 private issue(map:Map<string,number>,ttl:number){
  for(const [k,expiry] of map)if(expiry<=this.now())map.delete(k);
  if(map.size>=32)throw Error('Too many local sessions');
  const token=randomBytes(32).toString('hex');map.set(hash(token),this.now()+ttl);return token;
 }
 create(){return this.issue(this.sessions,3600000);}
 access(){return this.issue(this.links,30000);}
 consumeAccess(token:string){const key=hash(token),expiry=this.links.get(key);this.links.delete(key);return !!expiry&&expiry>this.now();}
 private cookie(raw:string|undefined){return raw?.match(/(?:^|;\s*)apiroms_catalog=([a-f0-9]{64})(?:;|$)/)?.[1];}
 valid(raw:string|undefined){const token=this.cookie(raw);if(!token)return false;const key=hash(token),expiry=this.sessions.get(key);if(expiry&&expiry>this.now())return true;this.sessions.delete(key);return false;}
 remove(raw:string|undefined){const token=this.cookie(raw);if(token)this.sessions.delete(hash(token));}
}
