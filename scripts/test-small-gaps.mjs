import test from 'node:test';import assert from 'node:assert/strict';import {reviewedSmallGap} from './lib/reviewed-small-gaps.mjs';
test('X68000 references do not strip arbitrary publisher, disk or compilation identity',()=>{
 for(const [filename,title] of [['Versnag Senran.zip','Versnag Senran (1993)(Family Soft)(Disk 1 of 6)(Disk A)'],['Hotel Wars.zip','Hotel Wars (19xx) (Bothtec) (Disk 1 of 2) (Disk A)'],['Leading Company.zip','Leading Company (Koei) (Disk 1 of 2) (Disk A)']]){const c={platformCandidate:'Sharp X68000',filename,format:'zip'},before=JSON.stringify(c),m=reviewedSmallGap(c,()=>({entry:{}}));assert.equal(m?.matchedTitle,title);assert.equal(m?.referenceOnly,true);assert.equal(JSON.stringify(c),before);assert.equal(reviewedSmallGap({...c,platformCandidate:'MAME'},()=>({})),null);}
 for(const [filename,title] of [['Mahou Daisakusen.zip','Mahou Daisakusen (1994)(Electronic Arts - Victor)(Disk 1 of 3)'],['Tetris.zip','Tetris (1988)(BPS)'],['Pro Soccer 68.zip','Pro Soccer 68 (1991)(Anco)']]){const c={platformCandidate:'Sharp X68000',filename,format:'zip'},before=JSON.stringify(c),m=reviewedSmallGap(c,()=>({entry:{}}));assert.equal(m?.matchedTitle,title);assert.equal(m?.referenceOnly,true);assert.equal(JSON.stringify(c),before);assert.equal(reviewedSmallGap({...c,platformCandidate:'MAME'},()=>({})),null);}
 for(const [filename,title] of [['Klax.zip','Klax (1990)(Hudson)'],['Cameltry.zip','Cameltry (1991)(Denpa)']]){const c={platformCandidate:'Sharp X68000',filename,format:'zip'},before=JSON.stringify(c),m=reviewedSmallGap(c,()=>({entry:{}}));assert.equal(m?.matchedTitle,title);assert.equal(m?.referenceOnly,true);assert.equal(JSON.stringify(c),before);assert.equal(reviewedSmallGap({...c,platformCandidate:'MAME'},()=>({})),null);}
 for(const [filename,title] of [['Motos.zip','Motos (1989)(Dempa)'],['Bubble Bobble.zip','Bubble Bobble (1989)(Dempa)']]){const c={platformCandidate:'Sharp X68000',filename,format:'zip'},before=JSON.stringify(c),m=reviewedSmallGap(c,()=>({entry:{}}));assert.equal(m?.matchedTitle,title);assert.equal(m?.referenceOnly,true);assert.equal(JSON.stringify(c),before);assert.equal(reviewedSmallGap({...c,platformCandidate:'MAME'},()=>({})),null);}
 const xak=reviewedSmallGap({platformCandidate:'Sharp X68000',filename:'Xak.zip',format:'zip'},()=>({entry:{}}));assert.equal(xak?.matchedTitle,'Xak (1990)(Micro Cabin)(Disk 1 of 4)');assert.equal(xak?.referenceOnly,true);assert.equal(reviewedSmallGap({platformCandidate:'Sharp X68000',filename:'Xak 2.zip',format:'zip'},()=>({})),null);
 for(const [filename,title] of [['Dynamite Duke.zip','Dynamite Duke (1990)(Hertz)(Disk 1 of 3)(System)'],['Chuka Taisen.zip','Chuka Taisen (1991)(Sharp - SPS)'],['Dead of the Brain.zip','Dead of the Brain (Fairytale) (Disk 1 of 5)']]){const c={platformCandidate:'Sharp X68000',filename,format:'zip'},before=JSON.stringify(c),m=reviewedSmallGap(c,()=>({entry:{}}));assert.equal(m?.matchedTitle,title);assert.equal(m?.referenceOnly,true);assert.equal(JSON.stringify(c),before);}
 for(const [filename,title] of [['Alshark.zip','Alshark (1991)(Right Stuff)(Disk 1 of 5)(System)'],['Star Luster.zip','Star Luster (1994)(Dempa)']]){const m=reviewedSmallGap({platformCandidate:'Sharp X68000',filename,format:'zip'},()=>({entry:{}}));assert.equal(m?.matchedTitle,title);assert.equal(m?.referenceOnly,true);}
 for(const filename of ['Columns.zip','Nostalgia 1907.zip','Laplace No Ma.zip','Last Armageddon.zip']){const c={platformCandidate:'Sharp X68000',filename,format:'zip'},before=JSON.stringify(c);assert.equal(reviewedSmallGap(c,()=>({entry:{}}))?.referenceOnly,true);assert.equal(JSON.stringify(c),before);assert.equal(reviewedSmallGap({...c,platformCandidate:'MAME'},()=>({})),null);}
 for(const [filename,title] of [['Bosconian.zip','Bosconian (1988)(Dempa)'],['Image Fight.zip','Image Fight (1990)(Irem)(Disk 1 of 2)'],['Syvalion.zip','Syvalion (1990)(Sharp - SPS)(Disk 1 of 2)(Disk A)']]){const m=reviewedSmallGap({platformCandidate:'Sharp X68000',filename,format:'zip'},()=>({entry:{}}));assert.equal(m?.matchedTitle,title);assert.equal(m?.referenceOnly,true);}
 for(const [filename,title] of [['Marble Madness.zip','Marble Madness (1991)(Home Data)'],['Thunder Blade.zip','Thunder Blade (1990)(Sharp - SPS)(Disk 1 of 3)(Disk A)']])assert.equal(reviewedSmallGap({platformCandidate:'Sharp X68000',filename,format:'zip'},()=>({entry:{}}))?.matchedTitle,title);
 const c={platformCandidate:'Sharp X68000',filename:'Genocide.zip',format:'zip'},before=JSON.stringify(c);const match=reviewedSmallGap(c,()=>({entry:{}}));assert.equal(match?.matchedTitle,'Genocide (1989)(Zoom)(Disk 1 of 4)(System)');assert.equal(match?.referenceOnly,true);assert.equal(JSON.stringify(c),before);
 for(const filename of ['Genocide 2.zip','Populous 1+2.zip','Dragon Knight 1-4.zip'])assert.equal(reviewedSmallGap({...c,filename},()=>({})),null);
 assert.equal(reviewedSmallGap({...c,platformCandidate:'MAME'},()=>({})),null);
});
test('GBA title variants are exact scoped references, not bonus ROM or prototype substitutions',()=>{
 for(const [filename,title] of [['Glory Days (Europe) (En,Fr,De,Es,It).gba','Essence of War, The - Glory Days (Europe) (En,Fr,De,Es,It)'],['Zidane Football Generation (Europe) (En,Fr,De,Es,It).gba','Zidane - Football Generation 2002 (Europe) (En,Fr,De,Es,It)']])assert.equal(reviewedSmallGap({platformCandidate:'Gameboy Advanced',filename,format:'gba'},()=>({entry:{}}))?.matchedTitle,title);
 const c={platformCandidate:'Gameboy Advanced',filename:'Ninja Five-0 (USA).gba',format:'gba'};assert.equal(reviewedSmallGap(c,()=>({entry:{}}))?.matchedTitle,'Ninja Five-O (USA)');
 for(const filename of ['Yoshi Sample (Japan) (En).gba','Mario Kart - Double Dash!! (USA) (Fire Emblem GBA - Bonus Items).gba'])assert.equal(reviewedSmallGap({...c,filename},()=>({})),null);
 assert.equal(reviewedSmallGap({...c,platformCandidate:'Gameboy'},()=>({})),null);
});
test('ZX81 references leave generic titles with multiple publishers unresolved',()=>{
 for(const [filename,title] of [['Hopper.p','Hopper (PSS)'],['Invasion Force.p','Invasion Force (Artic)']]){const c={platformCandidate:'ZX81',filename,format:'p'},before=JSON.stringify(c),match=reviewedSmallGap(c,()=>({entry:{}}));assert.equal(match?.matchedTitle,title);assert.equal(match?.referenceOnly,true);assert.equal(JSON.stringify(c),before);}
 for(const [filename,title] of [['3D Monster Maze.p','3D Monster Maze (J. K. Greye)'],['3D Defender.p','3D Defender (J. K. Greye)'],['Night Gunner.p','Night Gunner (Digital Integration)']]){const result=reviewedSmallGap({platformCandidate:'ZX81',filename,format:'p'},()=>({entry:{}}));assert.equal(result?.matchedTitle,title);assert.equal(result?.referenceOnly,true);}
 for(const [filename,title] of [['Flight Simulation.p','Flight Simulation (Sinclair Research)'],['Forty Niner.p','Forty Niner (Software Farm)'],['Lunar Rescue.p','Lunar Rescue (Mikro-Gen)']])assert.equal(reviewedSmallGap({platformCandidate:'ZX81',filename,format:'p'},()=>({entry:{}}))?.matchedTitle,title);
 const c={platformCandidate:'ZX81',filename:'City Patrol.p',format:'p'},before=JSON.stringify(c);
 assert.equal(reviewedSmallGap(c,()=>({entry:{}}))?.matchedTitle,'City Patrol (Sinclair Research)');
 assert.equal(JSON.stringify(c),before);
 for(const filename of ['Frogger.p','Asteroids.p','Invaders.p','Krazy Kong.p'])assert.equal(reviewedSmallGap({...c,filename},()=>({})),null);
});
test('Naomi references preserve platform and leave ambiguous or revision-mismatched titles pending',()=>{
 const c={platformCandidate:'Naomi',filename:'pstone2.zip',format:'zip'},before=JSON.stringify(c);
 assert.equal(reviewedSmallGap(c,()=>({entry:{}}))?.matchedTitle,'Power Stone 2');
 assert.equal(JSON.stringify(c),before);
 assert.equal(reviewedSmallGap({...c,platformCandidate:'MAME'},()=>({})),null);
 for(const filename of ['puyoda.zip','hmgeo.zip'])assert.equal(reviewedSmallGap({...c,filename},()=>({})),null);
});
test('reviewed matches require exact platform, source filename and existing image',()=>{
 const c={platformCandidate:'SuperGrafx',filename:'Dai-Makaimura (Japan).pce',format:'pce'},before=JSON.stringify(c);
 assert.equal(reviewedSmallGap(c,()=>null),null);const m=reviewedSmallGap(c,()=>({entry:{path:'cover.png'}}));assert.equal(m.referenceOnly,true);assert.equal(m.matchedTitle,'Daimakaimura (Japan) (En)');assert.equal(JSON.stringify(c),before);
 assert.equal(reviewedSmallGap({...c,platformCandidate:'Mega Drive'},()=>({})),null);
 for(const [platformCandidate,filename] of [['Atari 7800','Pit Fighter (Unknown) (Proto).a78'],['Nintendo Switch 2','The Legend of Zelda Ocarina of Time [0400486024dec000][v131072].nup'],['Virtual Boy','Bound High (Unknown) (Proto).vb']])assert.equal(reviewedSmallGap({platformCandidate,filename,format:'zip'},()=>({})),null);
});
test('curated exact paths resolve punctuation collisions, never unsafe entries or demos',()=>{
 const c={platformCandidate:'Sega Saturn',filename:'Pro-Pinball (USA).chd',format:'chd'},path='Named_Boxarts/Pro-Pinball (USA).png';
 assert.equal(reviewedSmallGap(c,()=>null,new Map([[path,{type:'blob',mode:'100644',path}]]))?.entry.path,path);
 assert.equal(reviewedSmallGap(c,()=>null,new Map([[path,{type:'blob',mode:'120000',path}]])),null);
 assert.equal(reviewedSmallGap({platformCandidate:'3DO',filename:'Phoenix 3 (Europe) (Demo).chd',format:'chd'},()=>({})),null);
});
test('reviewed commercial references do not absorb minigames, BIOS or prototypes',()=>{
 for(const [platformCandidate,filename,format] of [['Pokemini','Pokemon Party Mini - Baseline Judge (US).min','min'],['Atari Linx','[BIOS] Atari Lynx (USA, Europe).lnx','lnx'],['Atari Linx','Alien vs Predator (USA) (Proto).lnx','lnx'],['SG-1000','Q-bert (Japan) (OM).sg','sg']])assert.equal(reviewedSmallGap({platformCandidate,filename,format},()=>({})),null);
 assert.equal(reviewedSmallGap({platformCandidate:'Pokemini',filename:'Pokemon Race Mini (JP).min',format:'min'},()=>({entry:{}}))?.referenceOnly,true);
});
