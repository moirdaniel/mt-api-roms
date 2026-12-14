export function arcadeDisplayTitle(candidate,mapping,platform='fbneo'){
 if(candidate.platformCandidate?.toLowerCase()!==platform||candidate.format?.toLowerCase()!=='zip'||!/^[a-z0-9_+-]{1,64}\.zip$/i.test(candidate.filename))return null;
 const title=mapping?.names.get(candidate.filename.toLowerCase());
 return typeof title==='string'&&title.trim()&&title.length<=256&&!/[\u0000-\u001f]/.test(title)?title:null;
}
