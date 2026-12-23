export function unchangedWorkerIsBusy(previousStamp,task){return previousStamp===task.updatedAt&&!['blocked','waiting'].includes(task.phase);}
export function chainDecision(task,{now=Date.now(),pass=1,maxPasses=20}={}){
 if(task.phase==='blocked')return {phase:'blocked',nextAttemptAt:null,continue:false};
 if(task.phase==='waiting')return {phase:'waiting',nextAttemptAt:Math.max(now+3600000,task.nextAttemptAt??0),continue:false};
 if(!['complete','pending'].includes(task.phase))return {phase:'busy',nextAttemptAt:now+900000,continue:false};
 if(!(task.newCovers>0))return {phase:'idle',nextAttemptAt:now+43200000,continue:false};
 return pass<maxPasses?{phase:'running',nextAttemptAt:null,continue:true}:{phase:'pending',nextAttemptAt:now+900000,continue:false};
}
