import {readFileSync} from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {publicFiles} from '../scripts/build-pages.mjs';
import {verifyLive} from '../scripts/check-live.mjs';
const files=Object.fromEntries(publicFiles.map(file=>[file,readFileSync(new URL('../'+file,import.meta.url))]));
const manifest={repository:'elhamamini1/FYNX-Wallet',revision:'a'.repeat(40),files:Object.fromEntries(publicFiles.map(k=>[k,createHash('sha256').update(files[k]).digest('hex')]))};
function run(replace){
  return verifyLive({checkNetworks:false,fetcher:async url=>{
    const name=new URL(url).pathname.split('/').slice(2).join('/');
    const original=name==='release-manifest.json'?JSON.stringify(manifest):files[name];
    return new Response(url.includes('github.io')?original:replace(name,original));
  }});
}
test('release monitor catches revision drift, a changed script and lost owner controls',async()=>{
  assert.equal(await run((k,v)=>v),manifest.revision);
  await assert.rejects(run((k,v)=>k==='release-manifest.json'?JSON.stringify({...manifest,revision:'b'.repeat(40)}):v),/differ/);
  await assert.rejects(run((k,v)=>k==='wallet-assets/app.js'?'changed':v),/checksum/);
  await assert.rejects(run((k,v)=>k==='owner.html'?String(v).replace('id="pf-consent"',''):v),/Missing owner control/);
});
