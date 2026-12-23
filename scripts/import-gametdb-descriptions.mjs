import {readFile,writeFile,rename,open,unlink} from 'node:fs/promises';import {importId} from '../dist/adapters/nas-import.js';import {gameTdbDescription} from './lib/gametdb-description-match.mjs';
import {loadDescriptionSettings,platformDescriptionSettings} from './lib/description-settings.mjs';
if(process.cwd()!=='/home/dmoir/apiroms-server')throw Error('Acer only');
const lock=await open('.local/gametdb-descriptions.lock','wx',0o600);
try{const read=async p=>JSON.parse(await readFile('.local/'+p,'utf8'));const plan=await read('nas-import-plan.json'),index=await read('provider-indices/gametdb-descriptions.json'),base=await read('catalog-media/metadata.json');
let extra={version:1,items:[]};try{extra=await read('catalog-media/metadata-extra.json');}catch(e){if(e.code!=='ENOENT')throw e;}
const known=new Set([...base.items,...extra.items].map(x=>x.artifactId));let added=0;const consoles={};
const settings=await loadDescriptionSettings();
for(const c of plan.candidates){const config=platformDescriptionSettings(settings,c.platformCandidate);if(!config.enabled||!config.providers.gametdb||(consoles[c.platformCandidate]??0)>=config.maxPerBatch)continue;const artifactId=importId('00000000-0000-4000-8000-000000000001','artifacts',c.legacyId);if(known.has(artifactId))continue;const description=gameTdbDescription(c,index);if(!description)continue;extra.items.push({artifactId,...description});known.add(artifactId);added++;consoles[c.platformCandidate]=(consoles[c.platformCandidate]??0)+1;}
const path='.local/catalog-media/metadata-extra.json';await writeFile(path+'.next',JSON.stringify(extra),{mode:0o600});await rename(path+'.next',path);console.log(JSON.stringify({added,consoles,existingPreserved:true}));
}finally{await lock.close();await unlink('.local/gametdb-descriptions.lock');}
