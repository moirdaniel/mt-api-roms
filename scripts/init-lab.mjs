import {mkdir,writeFile,access} from 'node:fs/promises';
import {randomBytes} from 'node:crypto';
const root=new URL('../.local/',import.meta.url);await mkdir(root,{recursive:true,mode:0o700});
async function once(name,value){try{await writeFile(new URL(name,root),value+'\n',{mode:0o600,flag:'wx'});}catch(e){if(e.code!=='EEXIST')throw e;}}
await once('mongo-root-user','apiroms_lab_root');
await once('mongo-root-password',randomBytes(32).toString('hex'));
await once('mongo-app-password',randomBytes(32).toString('hex'));
await once('api-admin-key',randomBytes(32).toString('hex'));
await once('api-device-key',randomBytes(32).toString('hex'));
await once('nas-sources.json','[]');
await once('gdrive-sources.json','[]');
await once('console-sources.json',JSON.stringify({version:1,consoles:[]}));
await mkdir(new URL('rclone/',root),{recursive:true,mode:0o700});
await mkdir(new URL('catalog-media/',root),{recursive:true,mode:0o700});
await once('catalog-media/manifest.json',JSON.stringify({version:1,items:[]}));
const {readFile}=await import('node:fs/promises');
const password=(await readFile(new URL('mongo-app-password',root),'utf8')).trim();
await once('mongo-uri','mongodb://apiroms_app:'+encodeURIComponent(password)+'@mongo:27017/apiroms_lab?authSource=apiroms_lab');
console.log('Private lab secret files ready in .local; no values printed; existing values retained.');
