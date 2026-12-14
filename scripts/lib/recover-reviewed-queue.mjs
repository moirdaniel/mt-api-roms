const problems=new Set(['provider_rate_limit','provider_unavailable','provider_response_limit']);
export function recoveredTask(metadata,task){
 metadata.taskPauses??={};delete metadata.taskPauses[task];
 const p=metadata.progress;
 if(p?.phase==='paused'&&problems.has(p.problem)&&!Object.values(metadata.taskPauses).some(v=>v.problem===p.problem))metadata.progress={...p,phase:'batch-complete',problem:null,nextAttemptAt:null,updatedAt:new Date().toISOString()};
 return metadata;
}
