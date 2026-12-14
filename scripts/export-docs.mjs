import {writeFile} from 'node:fs/promises';
import {entities,mongoSchema} from '../dist/models.js';
const response=await fetch('http://127.0.0.1:18861/openapi.json');
if(!response.ok)throw Error('Local lab OpenAPI unavailable');
const spec=await response.json();if(spec.info.title!=='apiRoms')throw Error('Unexpected service');
await writeFile(new URL('../docs/openapi.json',import.meta.url),JSON.stringify(spec,null,2)+'\n');
await writeFile(new URL('../docs/mongo-models.json',import.meta.url),JSON.stringify(Object.fromEntries(Object.entries(entities).map(([name,entity])=>[name,{schema:mongoSchema(name),unique:entity.unique??[],references:entity.refs??{},writable:entity.writable}])),null,2)+'\n');
console.log('Exported active OpenAPI paths:',Object.keys(spec.paths).length,'; model collections:',Object.keys(entities).length);
