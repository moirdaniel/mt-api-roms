const aliases=new Map(Object.entries({
 'resident evil 2 (s) (disc 2) (claire disc) [sles-10976]':'Resident Evil 2 (Spain) (Disc 2)',
 'resident evil 2 (s) (disc 1) (leon disc) [sles-00976]':'Resident Evil 2 (Spain) (Disc 1)',
 "oddworld - abe's oddysee (s) [sles-00841]":"Oddworld - Abe's Oddysee (Spain)",
 'medal of honor (e) [sles-02470]':'Medal of Honor (Europe)',
 'legacy of kain - soul reaver (s) [sles02026]':'Legacy of Kain - Soul Reaver (Spain)',
 'gran turismo 2 (e) (disc 2) (gran turismo mode disc) [sces-12380]':'Gran Turismo 2 (Europe) (Disc 2)',
 'dino crisis (s)':'Dino Crisis (Spain)',
 'darkstone - evil reigns (europe) (en,fr,de,es,it)':'Darkstone (Europe) (En,Fr,De,Es,It)',
 'bugs bunny perdido en el tiempo':'Bugs Bunny - Lost in Time',
 'atlantis_el_imperio_perdido':'Disney Atlantis - El Imperio Perdido (Spain)',
 'tomb raider 4 the last revelation':'Tomb Raider - The Last Revelation',
 'spyro 3 year of the dragon':'Spyro - Year of the Dragon',
 'soulblade':'Soul Blade',
 'figthing force 2':'Fighting Force 2',
 '007 - the world is not enought':'007 - The World Is Not Enough',
 'toy story racer':'Disney-Pixar Toy Story Racer',
 'crash team racing':'CTR - Crash Team Racing',
 'aladdin_la_venganza_de_nasira':"Disney's Aladdin in Nasira's Revenge",
}));
// Only a reference image: this does not identify the ROM or verify its language.
export function psxCoverReference(candidate,matcher){
 if(candidate.platformCandidate!=='PlayStation')return null;
 let name=candidate.filename.replace(new RegExp('\\.'+candidate.format+'$','i'),'');
 let normalized=name.replace(/\(EnFrDeEsIt\)/g,'(En,Fr,De,Es,It)').replace(/ - SLUS-01066$/i,'');
 const alias=aliases.get(name.toLowerCase());if(alias)normalized=alias;
 if(normalized===name)return null;
 const match=matcher(normalized+'.'+candidate.format,candidate.format,'ps1');
 return match?{...match,referenceOnly:true,evidence:'reviewed-psx-title-reference',matchedTitle:normalized}:null;
}
