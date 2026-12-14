export const sega16Names=['genesis','megadrive','mega drive','sega genesis','sega mega drive'];
export function isSega16(name:string){return sega16Names.includes(name.trim().toLowerCase());}
export interface FileLayout {artifactId:string;group:string;folder:string;role:'unknown'|'possible-update'|'possible-dlc';evidence:'filename'}
export function switchRole(filename:string):FileLayout['role']{
 if(/(?:^|[\s_\[(-])(?:dlc|add[- ]?on)(?:$|[\s_\])\.\-])/i.test(filename))return 'possible-dlc';
 if(/(?:^|[\s_\[(-])(?:update|patch|upd)(?:$|[\s_\])\.\-])/i.test(filename)||/\bV\d+\.\d+(?:\.\d+)?\b/i.test(filename))return 'possible-update';
 return 'unknown';
}
