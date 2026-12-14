export function retryTime(pause,attempt=0,now=Date.now()){
 if(!pause||!['provider_rate_limit','provider_unavailable'].includes(pause.problem))return null;
 const backoff=Math.min(24,2**Math.min(5,Math.max(0,attempt)))*3600000;
 return Math.max(now+backoff,Number.isSafeInteger(pause.nextAttemptAt)?pause.nextAttemptAt:0);
}
