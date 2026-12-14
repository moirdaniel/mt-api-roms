import {readFile} from 'node:fs/promises';
import {isId} from './domain.js';
export async function configuration(){
  const secret=async(name:string)=>{const path=process.env[name];if(!path)throw Error('Missing file setting '+name);return (await readFile(path,'utf8')).trim();};
  const dbName=process.env.MONGO_DB??'apiroms_lab';
  if(!['apiroms_lab','apiroms_test'].includes(dbName))throw Error('Only isolated lab/test database names are allowed');
  const ownerId=process.env.OWNER_ID??'00000000-0000-4000-8000-000000000001';
  if(!isId(ownerId))throw Error('Invalid owner');
  return {uri:await secret('MONGODB_URI_FILE'),adminKey:await secret('ADMIN_API_KEY_FILE'),deviceKey:await secret('DEVICE_API_KEY_FILE'),dbName,ownerId};
}
