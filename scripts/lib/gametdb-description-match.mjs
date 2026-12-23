import {titleKey,cleanTitle} from './enrichment.mjs';
export function gameTdbIdentity(candidate,index){
 const platform=candidate.platformCandidate?.toLowerCase();if(!['wii','gamecube'].includes(platform))return null;
 const match=candidate.filename.match(/\[([A-Z0-9]{6})\](?=\.[a-z0-9]+$)/i);if(!match)return null;
 const id=match[1].toUpperCase(),game=index.games?.[id];if(!game)return null;
 if(platform==='gamecube'&&!['GameCube','Gamecube','GC'].includes(game.type))return null;
 if(platform==='wii'&&(!/^[RS]/.test(id)||!['','Wii'].includes(game.type)))return null;
 const expected=cleanTitle(candidate.filename.replace(match[0],''),candidate.format);if(!expected)return null;
 const titles=[game.name,...Object.values(game.locales??{}).map(l=>l.title)].filter(Boolean);
 if(!titles.some(t=>titleKey(t)===titleKey(expected)))return null;
 return {id,game,platform};
}
export function gameTdbDescription(candidate,index){
 const identity=gameTdbIdentity(candidate,index);if(!identity)return null;const {id,game}=identity;
 const locale=['ES','EN'].map(l=>[l,game.locales?.[l]]).find(([,v])=>typeof v?.description==='string'&&v.description.length>=40&&v.description.length<=8000);
 if(!locale)return null;
 return {description:locale[1].description,language:locale[0].toLowerCase(),provider:'GameTDB',sourceUrl:'https://www.gametdb.com/Wii/'+id,license:'See GameTDB source terms',revision:index.source.sha256,entityId:'GameTDB:'+id,matchEvidence:'exact-game-id-title-and-platform',retrievedAt:new Date().toISOString()};
}
