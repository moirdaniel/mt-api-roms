const rows=[
 ['Virtual Boy','vb','Nintendo_-_Virtual_Boy','Virtual Boy'],
 ['GX4000','gx4000','Amstrad_-_GX4000','Amstrad GX4000'],
 ['Intellivision','intellivision','Mattel_-_Intellivision','Intellivision'],
 ['MAME','mame','MAME',null],
 ['MSX2','msx2','Microsoft_-_MSX2','MSX2'],
 ['Neo Geo Pocket Color','ngpc','SNK_-_Neo_Geo_Pocket_Color','Neo Geo Pocket Color'],
 ['OpenBOR','openbor',null,null],
 ['PC Engine','pcengine','NEC_-_PC_Engine_-_TurboGrafx_16','PC Engine'],
 ['PC Engine CD','pcenginecd','NEC_-_PC_Engine_CD_-_TurboGrafx-CD','TurboGrafx-CD'],
 ['PICO-8','pico8',null,'PICO-8'],
 ['SuperGrafx','supergrafx','NEC_-_PC_Engine_SuperGrafx','SuperGrafx'],
 ['Vectrex','vectrex','GCE_-_Vectrex','Vectrex'],
 ['WonderSwan','wonderswan','Bandai_-_WonderSwan','WonderSwan'],
 ['WonderSwan Color','wonderswancolor','Bandai_-_WonderSwan_Color','WonderSwan Color'],
 ['Sharp X68000','x68000','Sharp_-_X68000','X68000'],
 ['ZX81','zx81','Sinclair_-_ZX_81','ZX81'],
 ['ZX Spectrum','zxspectrum','Sinclair_-_ZX_Spectrum','ZX Spectrum'],
 ['Odyssey 2','odyssey2','Magnavox_-_Odyssey2','Magnavox Odyssey 2'],
 ['Game Gear','gamegear','Sega_-_Game_Gear','Game Gear'],
 ['Sega Model 2','model2',null,null],
 ['Sega Model 3','model3',null,null],
 ['Sega Saturn','saturn','Sega_-_Saturn','Sega Saturn'],
 ['SG-1000','sg1000','Sega_-_SG-1000','SG-1000'],
];
const normalize=s=>s.toLowerCase().replace(/[^a-z0-9]/g,'');
export const reviewedMetadata=rows.map(([name,key,repo,descriptionName])=>({name,key,repo,descriptionName}));
export const reviewedRepositories=new Set(reviewedMetadata.map(r=>r.repo).filter(Boolean));
export const reviewedRepositoryByKey=Object.fromEntries(reviewedMetadata.filter(r=>r.repo).map(r=>[r.key,r.repo]));
export const reviewedDescriptionNames=Object.fromEntries(reviewedMetadata.filter(r=>r.descriptionName).map(r=>[r.key,r.descriptionName]));
export function reviewedMetadataKey(name){return reviewedMetadata.find(r=>normalize(r.name)===normalize(name))?.key??null;}
