import {readFile,writeFile,rename} from 'node:fs/promises';import {safeX68000Candidate} from './lib/x68000-review.mjs';
if(process.cwd()!=='/home/dmoir/apiroms-server')throw Error('Acer only');
const read=async p=>JSON.parse(await readFile('.local/'+p,'utf8')),report=await read('reviews/x68000-candidates.json'),index=await read('provider-indices/Sharp_-_X68000.json');
if(report.revision!==index.sha||index.truncated)throw Error('review_index_changed');
const entries=new Map(index.tree.map(e=>[e.path,e])),items=report.items.map(x=>safeX68000Candidate(x,entries)).filter(Boolean);
const result={revision:index.sha,updatedAt:new Date().toISOString(),referenceOnly:true,romWrites:0,items};
const path='.local/reviews/x68000-approved.json';await writeFile(path+'.next',JSON.stringify(result),{mode:0o600});await rename(path+'.next',path);
console.log(JSON.stringify({approved:items.length,withCandidates:report.withCandidates,remainingReview:report.withCandidates-items.length,romWrites:0}));
