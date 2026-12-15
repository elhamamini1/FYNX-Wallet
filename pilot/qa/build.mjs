import {build} from 'esbuild';
import {readFile,copyFile,mkdir,readdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('./',import.meta.url));
const {appId,projectId,apiKey,siteKey}=JSON.parse(await readFile(process.argv[2],'utf8'));
if(!/^fynx-wallet-qa-[0-9a-f]{6}$/.test(projectId)||!/^1:\d+:web:[a-f0-9]+$/.test(appId)||
  ![apiKey,siteKey].every(k=>typeof k==='string'&&/^[\w-]{25,80}$/.test(k)))throw Error('Use only the isolated QA web project configuration.');
const dir=root+'build/';
await mkdir(dir,{recursive:true});
await build({entryPoints:[root+'check.js'],outfile:dir+'check.js',bundle:true,minify:true,format:'esm',
  define:{QA_PUBLIC_CONFIG:JSON.stringify({appId,projectId,apiKey,siteKey})}});
for(const name of ['index.html','style.css'])await copyFile(root+name,dir+name);
if((await readdir(dir)).sort().join()!=='check.js,index.html,style.css')throw Error('Unexpected files in QA build');
console.log('QA browser check built for',projectId);
