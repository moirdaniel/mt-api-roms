import {MongoClient} from 'mongodb';
import {configuration} from './dist/config.js';
import {createHash} from 'node:crypto';
const config=await configuration(),client=new MongoClient(config.uri);
try{await client.connect();const db=client.db(config.dbName),out={};
 const cutoff=process.env.PROTECTED_BEFORE_DATE?new Date(process.env.PROTECTED_BEFORE_DATE):null;if(cutoff&&!Number.isFinite(cutoff.getTime()))throw Error('Invalid protection cutoff');
 for(const name of ['games','releases','variants','artifacts','artifactParts','sourceAccounts','sourceLocations','legacyAliases','transferJobs','catalogEdits']){
  const rows=await db.collection(name).find({ownerId:config.ownerId,...(cutoff?{createdAt:{$lte:cutoff}}:{})}).sort({_id:1}).toArray();out[name]={count:rows.length,digest:createHash('sha256').update(JSON.stringify(rows)).digest('hex')};
 }
 out.activeTransfers=await db.collection('transferJobs').countDocuments({ownerId:config.ownerId,state:{$in:['queued','downloading','verifying']}});
 console.log(JSON.stringify(out));if(out.activeTransfers>0)process.exitCode=2;
}finally{await client.close();}
