const providerProblems=new Set(['provider_rate_limit','provider_unavailable','provider_response_limit']);
export function queuePlan(metadata){
 const p=metadata.progress??{},pauses=metadata.taskPauses??{};
 if(p.phase==='paused'&&(!providerProblems.has(p.problem)||!Object.values(pauses).some(x=>x?.problem===p.problem)))return {blocked:true,detail:'Pause requires operator inspection',coverLimit:0,descriptionLimit:0};
 const coverLimit=pauses.covers?0:12,descriptionLimit=pauses.descriptions?0:100;
 return {blocked:!coverLimit&&!descriptionLimit,coverLimit,descriptionLimit,detail:!descriptionLimit?'Covers only; descriptions remain paused':!coverLimit?'Descriptions only; covers remain paused':'Sequential covers and descriptions'};
}
