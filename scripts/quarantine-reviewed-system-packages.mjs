import {readFile,writeFile,rename} from 'node:fs/promises';
import {MongoClient} from 'mongodb';
import {configuration} from '../dist/config.js';
import {importPlan} from '../dist/adapters/nas-import.js';
import {planNasSnapshot} from '../dist/adapters/nas-snapshot.js';
import {consoles,eligibleFile} from './lib/reviewed-console-policy.mjs';
if(process.env.DISCOVERY_DATA_ROOT!=='/scan-data')throw Error('Acer mount required');
const root='/scan-data',dir=root+'/reviews/new-consoles-2026-12-09',read=async p=>JSON.parse(await readFile(p,'utf8'));
const atomic=async(p,v)=>{await writeFile(p+'.pending-next',JSON.stringify(v),{mode:0o600});await rename(p+'.pending-next',p);};
const plan=await read(dir+'/plan.json'),before=await read(dir+'/protected-before.json');
const records=plan.records.filter(r=>!eligibleFile({Path:r.path},consoles.find(c=>'drive-'+c.key===r.libraryId)));
if(records.length!==4||records.some(r=>r.libraryId!=='drive-mame'))throw Error('Unexpected quarantine scope');
const cfg=await configuration(),client=new MongoClient(cfg.uri,{maxPoolSize:2});
try{await client.connect();const db=client.db(cfg.dbName),docs=importPlan(records,cfg.ownerId).docs;
 for(const name of ['games','releases'])for(const row of docs.get(name).values()){
  if(before[name].ids.includes(row._id))throw Error('Protected pre-existing record');
  const existing=await db.collection(name).findOne({_id:row._id,ownerId:cfg.ownerId});if(!existing||existing.createdAt<new Date(plan.at))throw Error('Not created by this import');
 }
 const artifacts=[...docs.get('artifacts').keys()];
 if(await db.collection('transferJobs').countDocuments({artifactId:{$in:artifacts}}))throw Error('Package has a download; manual review required');
 await atomic(dir+'/system-packages-before.json',{records,games:await db.collection('games').find({_id:{$in:[...docs.get('games').keys()]}}).toArray(),releases:await db.collection('releases').find({_id:{$in:[...docs.get('releases').keys()]}}).toArray()});
 for(const name of ['games','releases'])await db.collection(name).updateMany({_id:{$in:[...docs.get(name).keys()]},ownerId:cfg.ownerId},{$set:{published:false,updatedAt:new Date()}});
 const ids=new Set(records.map(r=>r.fileId)),artifactIds=new Set(artifacts);
 plan.pendingFiles=records.map(r=>({fileId:r.fileId,path:r.path,reason:'possible-system-package',preserved:true}));
 plan.records=plan.records.filter(r=>!ids.has(r.fileId));plan.sources=plan.sources.filter(s=>!ids.has(s.fileId));
 const mame=plan.rows.find(r=>r.key==='mame');mame.accepted-=4;mame.pending+=4;
 const snapshot=(await read(root+'/nas-real.json')).filter(r=>!ids.has(r.fileId));
 await atomic(root+'/nas-real.json',snapshot);await atomic(root+'/nas-import-plan.json',planNasSnapshot(snapshot));
 await atomic(root+'/catalog-media/drive-sources.json',(await read(root+'/catalog-media/drive-sources.json')).filter(s=>!artifactIds.has(s.artifactId)));
 await atomic(dir+'/plan.json',plan);
 console.log(JSON.stringify({unpublished:4,originalFilesChanged:0,metadataRetainedForReview:true,publicAdded:plan.records.length}));
}finally{await client.close();}
