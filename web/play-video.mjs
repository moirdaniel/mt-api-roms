// JSNES 3.1 can advance through audio underruns while its RAF skips generation.
// Present the latest completed frame even when that RAF does not generate one.
export function connectPresentation(browser,isPlaying){
 const timer=browser._frameTimer,screen=browser._screen,ui=browser.nes.ui;
 const originalFrame=ui.writeFrame,originalTick=timer.onAnimationFrame,originalWrite=timer.onWriteFrame;
 let dirty=false;
 const receive=frame=>{originalFrame(frame);dirty=true;};
 const noWrite=()=>{};
 const tick=time=>{originalTick(time);if(isPlaying()&&dirty){screen.writeBuffer();dirty=false;}};
 ui.writeFrame=receive;timer.onWriteFrame=noWrite;timer.onAnimationFrame=tick;
 return ()=>{if(ui.writeFrame===receive)ui.writeFrame=originalFrame;if(timer.onAnimationFrame===tick)timer.onAnimationFrame=originalTick;if(timer.onWriteFrame===noWrite)timer.onWriteFrame=originalWrite;};
}
