// On-demand, read-only verification of the two public releases. No Firebase credentials or account data.
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {publicFiles} from './build-pages.mjs';
import {readServiceStatus} from '../wallet-src/public-reads.js';
const production='https://www.fynxfinanceworld.com/wallet/';
const bookmark='https://elhamamini1.github.io/FYNX-Wallet/';
const sum=b=>createHash('sha256').update(b).digest('hex');
function verify(ok,reason){if(!ok)throw new Error(reason);}
export async function verifyLive({fetcher=fetch,expected,checkNetworks=true}={}){
  const read=async(base,name)=>{
    const r=await fetcher(base+name+'?check='+encodeURIComponent(expected||Date.now()),{redirect:'error',credentials:'omit',signal:AbortSignal.timeout(25000)});
    verify(r.ok,name+' HTTP '+r.status);
    return Buffer.from(await r.arrayBuffer());
  };
  const manifests=await Promise.all([production,bookmark].map(async base=>JSON.parse(await read(base,'release-manifest.json'))));
  const [main,old]=manifests;
  verify(main.repository==='elhamamini1/FYNX-Wallet'&&/^[0-9a-f]{40}$/.test(main.revision),'Unexpected wallet release');
  verify(!expected||expected===main.revision,'FYNX is serving a different revision');
  verify(JSON.stringify(main)===JSON.stringify(old),'The two public releases differ');
  verify(Object.keys(main.files).length===publicFiles.length,'Unexpected file count');
  const files={};
  for(const name of publicFiles){
    const [live,original]=await Promise.all([read(production,name),read(bookmark,name)]);
    verify(sum(original)===main.files[name],name+' failed the original release checksum');
    if(name.endsWith('.html')){
      // Cloudflare may rewrite email links. Compare CSP and all local script/style references separately.
      const security=t=>t.match(/<meta http-equiv="Content-Security-Policy"[^>]+>|(?:src|href)="(?:wallet-|public-site)[^"]+"/g);
      verify(live.includes('FYNX Finance World Wallet')&&JSON.stringify(security(live.toString()))===JSON.stringify(security(original.toString())),name+' lost release metadata or assets');
      files[name]=live.toString();
    } else verify(sum(live)===main.files[name],name+' failed the FYNX checksum');
  }
  verify(files['index.html'].includes('rel="canonical" href="'+production+'"'),'Wrong canonical URL');
  for(const marker of ['name="robots" content="noindex,nofollow"','id="google-login"','id="passkey-login"','id="pf-consent"','script-src \'self\'','object-src \'none\''])
    verify(files['owner.html'].includes(marker),'Missing owner control '+marker);
  verify(!files['owner.html'].includes('id="mn-on"'),'Unexpected transfer switch');
  if(checkNetworks){
    const {services}=await readServiceStatus({fetcher});
    for(const s of services)console.log(s.id,s.state,s.ms??'—','ms');
    verify(services.every(s=>s.state==='working'),'A public service failed. Check provider status before using its data.');
  }
  return main.revision;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  try{console.log('PASS published wallet',await verifyLive({expected:process.argv[2]}));}
  catch(e){console.error('FAIL',e.message);process.exitCode=1;}
}
