import {readFile,writeFile,rename} from 'node:fs/promises';import {createHash} from 'node:crypto';
import {parseArcadeDat,loadArcadeNames} from './lib/arcade-dat.mjs';import {createRequester} from './lib/provider-request.mjs';
if(process.cwd()!=='/home/dmoir/apiroms-server')throw Error('Acer only');
const path='.local/provider-indices/mame-names.json',url='https://raw.githubusercontent.com/libretro/libretro-database/master/metadat/mame/MAME.dat';
if(await loadArcadeNames(path,url)){console.log('Existing verified MAME index retained');process.exit(0);}
const bytes=await createRequester({root:'.local/provider-cache',interval:7000})(url,{binary:true});const names=parseArcadeDat(bytes.toString('utf8'));
if(names.size<1000)throw Error('Incomplete MAME DAT; previous titles preserved');
const data={version:1,source:{url,sha256:createHash('sha256').update(bytes).digest('hex'),retrievedAt:new Date().toISOString(),kind:'Libretro MAME consolidated DAT'},names:Object.fromEntries(names)};
await writeFile(path+'.next',JSON.stringify(data),{mode:0o600});await rename(path+'.next',path);console.log(JSON.stringify({mapped:names.size}));
