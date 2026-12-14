export function filenameLanguages(filename:string):string[]{
 const aliases:Record<string,string>={en:'en',eng:'en',english:'en',es:'es',esp:'es',spa:'es',spanish:'es',fr:'fr',fre:'fr',fra:'fr',french:'fr',de:'de',ger:'de',deu:'de',german:'de',it:'it',ita:'it',italian:'it',pt:'pt',por:'pt',portuguese:'pt',ja:'ja',jpn:'ja',japanese:'ja',nl:'nl',dut:'nl',dutch:'nl',ko:'ko',kor:'ko',zh:'zh',chi:'zh',chinese:'zh'};
 const result=new Set<string>();
 for(const match of filename.matchAll(/[([]([^()[\]]{1,100})[)\]]/g)){
  const tokens=match[1].toLowerCase().split(/[,;+]/).map(s=>s.trim());
  if(tokens.every(s=>Object.hasOwn(aliases,s)))for(const token of tokens)result.add(aliases[token]);
 }
 return [...result];
}
