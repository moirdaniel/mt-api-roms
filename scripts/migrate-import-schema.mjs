import {execFileSync} from 'node:child_process';
import {writeFile} from 'node:fs/promises';
import {mongoSchema} from '../dist/models.js';
const auth=`const fs=require('fs');const a=db.getSiblingDB('admin');a.auth(fs.readFileSync('/run/secrets/mongo_root_user','utf8').trim(),fs.readFileSync('/run/secrets/mongo_root_password','utf8').trim());const lab=db.getSiblingDB('apiroms_lab');`;
const run=script=>execFileSync('docker',['exec','-i','apiroms-lab-mongo-1','mongosh','--quiet','--eval',auth+script],{encoding:'utf8'});
const backup=run("print(JSON.stringify(lab.getCollectionInfos({name:'variants'})[0]));");
await writeFile('.local/variants-validator-before.json',backup,{mode:0o600});
run(`const before=lab.getCollectionInfos({name:'variants'})[0];if(before){const v=before.options.validator.$jsonSchema.properties.kind.enum;if(JSON.stringify(v)!==JSON.stringify(['original','translation','mod'])&&JSON.stringify(v)!==JSON.stringify(['unknown','original','translation','mod']))throw Error('Unexpected prior schema');const r=lab.runCommand({collMod:'variants',validator:{$jsonSchema:${JSON.stringify(mongoSchema('variants'))}},validationLevel:'strict',validationAction:'error'});if(r.ok!==1)throw Error('Schema migration failed');}`);
console.log('Isolated variants validator migrated; no documents changed');
