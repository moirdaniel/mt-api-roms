export function retroDefaultControls(system){
 const keys=['z','a','shift','enter','up arrow','down arrow','left arrow','right arrow','x','s','q','w','1','2','','','h','f','g','t','l','j','k','i','3','4','5','','',''];
 const pads=['BUTTON_1','BUTTON_3','SELECT','START','DPAD_UP','DPAD_DOWN','DPAD_LEFT','DPAD_RIGHT','BUTTON_2','BUTTON_4','LEFT_TOP_SHOULDER','RIGHT_TOP_SHOULDER','LEFT_BOTTOM_SHOULDER','RIGHT_BOTTOM_SHOULDER','LEFT_STICK','RIGHT_STICK','LEFT_STICK_X:+1','LEFT_STICK_X:-1','LEFT_STICK_Y:+1','LEFT_STICK_Y:-1','RIGHT_STICK_X:+1','RIGHT_STICK_X:-1','RIGHT_STICK_Y:+1','RIGHT_STICK_Y:-1'];
 const controls=Object.fromEntries([0,1,2,3].map(player=>[player,Object.fromEntries(keys.map((value,index)=>[index,{value:player===0?value:'',...(pads[index]?{value2:pads[index]}:{})}]))]));
 // Pinned EmulatorJS labels Virtual Boy's second directional pad as inputs 16-19.
 if(system==='virtualboy')for(const player of [0,1,2,3])for(const [offset,key,pad]of [[0,'l','RIGHT_STICK_X:+1'],[1,'j','RIGHT_STICK_X:-1'],[2,'k','RIGHT_STICK_Y:+1'],[3,'i','RIGHT_STICK_Y:-1']])controls[player][16+offset]={value:player===0?key:'',value2:pad};
 return controls;
}
