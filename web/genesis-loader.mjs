import createBlastem from '/catalog/vendor/genesis/blastem.js';
let module;
export const getModule=()=>module;
export default async function(options){module=await createBlastem(options);return module;}
