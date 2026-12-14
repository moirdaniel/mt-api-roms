import {mkdir,writeFile,rename} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {createRequester} from './lib/provider-request.mjs';
import {arcadeDatUrl,parseArcadeDat} from './lib/arcade-dat.mjs';
if(process.cwd()!=='/home/dmoir/apiroms-server')throw Error('Run on Acer only');
const bytes=await createRequester({root:'.local/provider-cache',interval:7000})(arcadeDatUrl,{binary:true}),names=parseArcadeDat(bytes.toString('utf8'));
if(names.size<100||names.size>30000)throw Error('Unexpected DAT coverage');
const source={url:arcadeDatUrl,sha256:createHash('sha256').update(bytes).digest('hex'),retrievedAt:new Date().toISOString()};
await mkdir('.local/provider-indices',{recursive:true});const path='.local/provider-indices/fbneo-names.json';await writeFile(path+'.next',JSON.stringify({version:1,source,names:Object.fromEntries(names)}),{mode:0o600});await rename(path+'.next',path);await writeFile('.local/provider-indices/fbneo-names.source.dat',bytes,{mode:0o600});console.log(JSON.stringify({names:names.size,source}));
