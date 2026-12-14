// Only unambiguous file formats from the reviewed Drive folders are eligible.
export const consoles = [
 ['Nintendo/Virtualboy','virtualboy','Virtual Boy','Nintendo',['vb']],
 ['Otros/Gx4000','gx4000','GX4000','Amstrad',['cpr']],
 ['Otros/Intellivision','intellivision','Intellivision','Mattel',['int','rom']],
 ['Otros/MAME','mame','MAME','Arcade',['zip']],
 ['Otros/MSX2','msx2','MSX2','MSX',['rom']],
 ['Otros/Ngpc','ngpc','Neo Geo Pocket Color','SNK',['ngc']],
 ['Otros/Openbor','openbor','OpenBOR','OpenBOR',['pak']],
 ['Otros/PcEngine','pcengine','PC Engine','NEC',['pce']],
 ['Otros/Pcenginecd','pcenginecd','PC Engine CD','NEC',['chd']],
 ['Otros/Pico8','pico8','PICO-8','Lexaloffle',['p8']],
 ['Otros/Supergrafx','supergrafx','SuperGrafx','NEC',['pce']],
 ['Otros/Vectrex','vectrex','Vectrex','GCE',['vec']],
 ['Otros/WonderSwan','wonderswan','WonderSwan','Bandai',['ws']],
 ['Otros/WonderSwanColor','wonderswancolor','WonderSwan Color','Bandai',['wsc']],
 ['Otros/X68000','x68000','Sharp X68000','Sharp',['zip']],
 ['Otros/ZX81','zx81','ZX81','Sinclair',['p']],
 ['Otros/Zxspectrum','zxspectrum','ZX Spectrum','Sinclair',['z80','tap','tzx']],
 ['Otros/odyssey2','odyssey2','Odyssey 2','Magnavox',['bin']],
 ['Sega/Gamegear','gamegear','Game Gear','Sega',['gg']],
 ['Sega/Model 2','model2','Sega Model 2','Sega',['zip']],
 ['Sega/Model 3','model3','Sega Model 3','Sega',['zip']],
 ['Sega/Saturn','saturn','Sega Saturn','Sega',['chd']],
 ['Sega/Sg1000','sg1000','SG-1000','Sega',['sg']],
].map(([path,key,name,manufacturer,formats])=>({path:'Emulation/ROMs/'+path,key,name,manufacturer,formats}));
export function eligibleFile(file,console){
 if(!file||file.IsDir||typeof file.Path!=='string')return false;
 const parts=file.Path.split('/');
 if(console.key==='mame'&&/^(?:neogeo|pgm|skns|stvbios|awbios|naomi|qsound|konamigx|namcoc69|cpzn1|cpzn2|hng64|tps)(?: \(\d+\))?\.zip$/i.test(parts.at(-1)))return false;
 if(parts.some(p=>/^(?:bios|saves?|states?|savestates?|screenshots?|covers?|config(?:s|uration)?|nvram|cheats?|backup|backups)$/i.test(p)))return false;
 if(parts.some(p=>!p||p==='.'||p==='..'||/[\x00-\x1f]/.test(p)))return false;
 return console.formats.includes(parts.at(-1).split('.').at(-1).toLowerCase());
}
