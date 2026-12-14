import {execFileSync} from 'node:child_process';
import {writeFile,rename} from 'node:fs/promises';
const args=['compose','-p','apiroms-lab','run','--rm','--no-deps','-T','-v',process.cwd().replaceAll('\\','/')+'/.local/nas-real.json:/input/nas.json:ro','api','node','dist/index-drive-cli.js','/input/nas.json'];
// Keep all rclone diagnostics private. Only publish the bounded parsed metadata result.
let output;try{output=execFileSync('docker',args,{encoding:'utf8',maxBuffer:32*1024*1024,timeout:600000,stdio:['ignore','pipe','pipe']});}catch{throw Error('Drive indexing failed; existing manifest retained. Check authorization and configured paths privately.');}
const result=JSON.parse(output);if(result.version!==1||!Array.isArray(result.sources))throw Error('Invalid index result');
await writeFile('.local/gdrive-sources.json.tmp',JSON.stringify(result.sources,null,2),{mode:0o600});
await rename('.local/gdrive-sources.json.tmp','.local/gdrive-sources.json');
await writeFile('.local/gdrive-index-report.json',JSON.stringify({...result.report,at:new Date().toISOString()},null,2),{mode:0o600});
console.log(JSON.stringify(result.report));
