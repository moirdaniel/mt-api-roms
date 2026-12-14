import {readFile,writeFile} from 'node:fs/promises';
import {spawn} from 'node:child_process';
import {join,resolve} from 'node:path';
const directory=resolve(process.argv[2]??'');
if(!directory.startsWith('C:\\Users\\moird\\AppData\\Local\\Temp\\apiroms-oauth-private-'))throw Error('Private temporary directory required');
const status=async state=>writeFile(join(directory,'status.json'),JSON.stringify({state,at:new Date().toISOString()}));
try{
 const clientFile=process.env.APIROMS_OAUTH_CLIENT_FILE;if(!clientFile)throw Error('APIROMS_OAUTH_CLIENT_FILE required');
 const client=JSON.parse(await readFile(clientFile,'utf8')).installed;
 if(!client?.client_id||!client?.client_secret)throw Error('Invalid desktop client');
 const options={client_id:client.client_id,client_secret:client.client_secret,scope:'drive.readonly'};
 const blob=Buffer.from(JSON.stringify(options)).toString('base64url');await status('waiting_for_google');
 const child=spawn('C:/Users/moird/AppData/Local/Microsoft/WinGet/Links/rclone.exe',['authorize','drive',blob],{windowsHide:true,stdio:['ignore','pipe','pipe']});
 let output='';child.stdout.on('data',bytes=>{output+=bytes.toString();if(output.length>1048576)child.kill();});child.stderr.resume();
 const timer=setTimeout(()=>child.kill(),15*60000);const code=await new Promise((yes,no)=>{child.once('error',no);child.once('close',yes);});clearTimeout(timer);
 if(code!==0)throw Error('Authorization did not finish');
 const match=output.match(/--->\s*([A-Za-z0-9_+\/=\-]+)\s*<---End paste/);if(!match)throw Error('Missing authorization response');
 const result=JSON.parse(Buffer.from(match[1],'base64url').toString()),token=typeof result.token==='string'?JSON.parse(result.token):result.token;
 if(!token?.access_token||!token?.refresh_token)throw Error('Incomplete authorization');
 const url=new URL('https://oauth2.googleapis.com/tokeninfo');url.searchParams.set('access_token',token.access_token);
 const response=await fetch(url,{signal:AbortSignal.timeout(30000)});if(!response.ok)throw Error('Could not verify scope');const info=await response.json();
 const scopes=String(info.scope??'').split(/\s+/),driveScopes=scopes.filter(x=>x.startsWith('https://www.googleapis.com/auth/drive'));
 if((info.aud??info.audience)!==client.client_id||!driveScopes.includes('https://www.googleapis.com/auth/drive.readonly')||driveScopes.some(x=>!['https://www.googleapis.com/auth/drive.readonly','https://www.googleapis.com/auth/drive.metadata.readonly'].includes(x)))throw Error('Scope or client verification failed');
 await writeFile(join(directory,'authorization.json'),JSON.stringify({...options,token}),{flag:'wx'});await status('authorized_readonly');
}catch{await status('authorization_failed');process.exitCode=1;}
