import {MongoClient} from 'mongodb';
import {configuration} from './config.js';
import {buildApp} from './app.js';
import {readFile,stat} from 'node:fs/promises';
import {DownloadManager} from './downloads/manager.js';
import {smbReader} from './downloads/smb-reader.js';
import {initializeDatabase} from './database.js';
import {parseConsoleSources,enabledDriveSources} from './downloads/drive-sources.js';
import {rcloneReader} from './downloads/rclone-reader.js';
import {providerOf} from './downloads/source.js';
import type {Cover} from './catalog/service.js';
import type {FileLayout} from './catalog/organization.js';
import {readRomLinks} from './catalog/rom-links.js';
const config=await configuration();
const client=new MongoClient(config.uri,{maxPoolSize:5,minPoolSize:0,serverSelectionTimeoutMS:5000,connectTimeoutMS:5000});
let downloads:DownloadManager|undefined;
let discoveryRefresh:ReturnType<typeof setInterval>|undefined;
try{
  await client.connect();
  if(process.env.DOWNLOADS_ROOT){
    const manifest=process.env.NAS_MANIFEST_FILE;if(!manifest||(await stat(manifest)).size>32*1024*1024)throw Error('Invalid NAS manifest');
    const sources=JSON.parse(await readFile(manifest,'utf8'));if(!Array.isArray(sources))throw Error('Invalid NAS manifest');
    const settingsFile=process.env.CONSOLE_SOURCES_FILE,driveManifest=process.env.GDRIVE_MANIFEST_FILE;
    let driveSources:ReturnType<typeof enabledDriveSources>=[];
    if(settingsFile&&driveManifest){
      if((await stat(settingsFile)).size>65536||(await stat(driveManifest)).size>32*1024*1024)throw Error('Oversized Drive configuration');
      driveSources=enabledDriveSources(JSON.parse(await readFile(driveManifest,'utf8')),parseConsoleSources(JSON.parse(await readFile(settingsFile,'utf8'))));
    }
    const nas=smbReader(process.env.NAS_HOST??''),drive=rcloneReader(process.env.RCLONE_CONFIG_FILE??'/private/rclone/rclone.conf');
    await initializeDatabase(client.db(config.dbName));
    downloads=new DownloadManager({db:client.db(config.dbName),ownerId:config.ownerId,root:process.env.DOWNLOADS_ROOT,sources:[...driveSources,...sources],read:(source,signal)=>providerOf(source)==='gdrive'?drive(source,signal):nas(source,signal),limitBytes:Number(process.env.DOWNLOAD_LIMIT_BYTES??1073741824),reserveBytes:Number(process.env.DOWNLOAD_RESERVE_BYTES??536870912),maxFileBytes:Number(process.env.DOWNLOAD_MAX_FILE_BYTES??268435456)});
  }
  const mediaRoot=process.env.CATALOG_MEDIA_ROOT;let covers:Cover[]=[];
  if(mediaRoot){const file=mediaRoot+'/manifest.json';if((await stat(file)).size>16*1024*1024)throw Error('Cover manifest too large');const manifest=JSON.parse(await readFile(file,'utf8'));if(!Array.isArray(manifest.items)||manifest.items.length>15000)throw Error('Invalid artwork manifest');covers=manifest.items;}
  let layout:FileLayout[]=[];
  if(mediaRoot)try{const b=await readFile(mediaRoot+'/layout.json');if(b.length>2097152)throw Error('Layout too large');const rows=JSON.parse(b.toString());if(!Array.isArray(rows)||rows.length>5000||rows.some(x=>!x||typeof x.artifactId!=='string'||typeof x.group!=='string'||typeof x.folder!=='string'||x.folder.length>256||!['unknown','possible-update','possible-dlc'].includes(x.role)||x.evidence!=='filename'))throw Error('Invalid layout');layout=rows;}catch(e){if((e as NodeJS.ErrnoException).code!=='ENOENT')throw e;}
  const app=await buildApp({db:client.db(config.dbName),ownerId:config.ownerId,adminKey:config.adminKey,deviceKey:config.deviceKey,logging:true,downloads,covers,mediaRoot,layout,catalogOrigin:process.env.CATALOG_WEB_ORIGIN});
  if(downloads&&mediaRoot&&process.env.CONSOLE_SOURCES_FILE){
    let stamp='',refreshing=false;
    const refreshDiscovery=async()=>{if(refreshing)return;refreshing=true;try{const file=mediaRoot+'/drive-sources.json',info=await stat(file),current=info.mtimeMs+':'+info.size;if(current===stamp)return;if(info.size>32*1024*1024)throw Error('Discovery manifest too large');
      const settings=parseConsoleSources(JSON.parse(await readFile(process.env.CONSOLE_SOURCES_FILE!,'utf8'))),sources=enabledDriveSources(JSON.parse(await readFile(file,'utf8')),settings);
      downloads!.extendSources(sources);stamp=current;
    }catch(e){if((e as NodeJS.ErrnoException).code!=='ENOENT')console.error('Discovery source refresh rejected; current sources preserved');}finally{refreshing=false;}};
    const refreshAll=async()=>{try{if(process.env.PROVIDER_SETTINGS_ROOT)downloads!.setSourceLinks(await readRomLinks(process.env.PROVIDER_SETTINGS_ROOT));}catch{console.error('ROM source observations rejected; previous state retained');}await refreshDiscovery();};
    await refreshAll();discoveryRefresh=setInterval(()=>void refreshAll(),15000);discoveryRefresh.unref();
  }
  await downloads?.start();
  app.addHook('onClose',async()=>{if(discoveryRefresh)clearInterval(discoveryRefresh);await downloads?.close();await client.close();});
  await app.listen({host:'0.0.0.0',port:8080});
  for(const signal of ['SIGINT','SIGTERM'] as const)process.once(signal,()=>void app.close());
}catch{
  await downloads?.close();await client.close();console.error('apiRoms startup failed; check isolated database, schema migration and secret files');process.exitCode=1;
}
