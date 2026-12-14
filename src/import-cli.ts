import {readFile,stat} from 'node:fs/promises';
import {MongoClient} from 'mongodb';
import {configuration} from './config.js';
import {initializeDatabase} from './database.js';
import {applyImport} from './adapters/nas-import.js';
const file=process.argv[2];
if(!file||(await stat(file)).size>32*1024*1024)throw Error('Expected bounded metadata file');
const input=JSON.parse(await readFile(file,'utf8'));
const config=await configuration();const client=new MongoClient(config.uri,{maxPoolSize:3});
try{await client.connect();const db=client.db(config.dbName);await initializeDatabase(db);console.log(JSON.stringify(await applyImport(db,input,config.ownerId)));}
finally{await client.close();}
