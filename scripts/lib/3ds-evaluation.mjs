export function assess3ds(entry){
 const reasons=[];
 if(!entry.initialized||!entry.loaded)reasons.push('Arranque del juego no validado');
 if(!entry.nonblank)reasons.push('Imagen del juego no validada');
 const samples=(entry.performanceSamples??[]).map(text=>text.match(/([\d.]+) game FPS.*?([\d.]+)% speed/)).filter(Boolean).map(m=>({fps:Number(m[1]),speed:Number(m[2])}));
 if(samples.length<6||samples.some(s=>s.fps<24||s.speed<85))reasons.push('Rendimiento sostenido insuficiente o sin medir');
 if(!entry.saveStatus?.startsWith('Saved slot')||!entry.loadStateStatus?.startsWith('Loaded slot'))reasons.push('Guardado y recuperacion no validados');
 if(!entry.keyboardDispatched||!entry.virtualPadForwarded)reasons.push('Controles no validados');
 if(entry.failure||entry.errors?.length)reasons.push('Errores durante la prueba');
 return {qualified:reasons.length===0,reasons,samples};
}
