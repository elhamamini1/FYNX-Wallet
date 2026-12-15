// Node HTTP entry point for a dedicated, invite-only registration service. No public
// listener is started by importing this module. The default state is closed.
import {verify} from 'node:crypto';
import {customerService} from './accounts.mjs';
import {hash,rateLimit} from '../firebase-wallet/functions/core.js';

const statusByCode={'invalid-argument':400,'permission-denied':403,'unauthenticated':401,'failed-precondition':409,'resource-exhausted':429};
const maxBytes=1800;
const regionPattern=/^[A-Z]{2}$/;
const fail=status=>{throw Object.assign(new Error('Pilot unavailable'),{status})};

// A trusted admission service signs the current jurisdiction, exact action,
// authenticated credential digest and nonce. No reliance on forwarding headers.
// Valid requests also require the invitation's independent review in accounts.mjs.
export function eligibility({receipt,authority,appId,origin,authorization,body,now=Date.now()}){
  if(!authority||authority.asymmetricKeyType!=='ed25519'||typeof receipt!=='string'||receipt.length>1500)fail(403);
  const [payload,signature,...extra]=receipt.split('.');
  if(extra.length||!payload||!signature||!/^[a-zA-Z0-9_-]+$/.test(payload)||!/^[a-zA-Z0-9_-]{86}$/.test(signature))fail(403);
  const bytes=Buffer.from(payload,'base64url');
  if(!verify(null,bytes,authority,Buffer.from(signature,'base64url')))fail(403);
  let claim;
  try{claim=JSON.parse(bytes.toString('utf8'));}catch{fail(403);}
  if(claim?.aud!==appId||claim?.origin!==origin||claim?.credential!==hash(authorization)||claim?.request!==hash(body)||
     typeof claim.country!=='string'||!regionPattern.test(claim.country)||
     typeof claim.nonce!=='string'||!/^[a-f0-9]{48}$/.test(claim.nonce)||
     !Number.isSafeInteger(claim.issuedAt)||!Number.isSafeInteger(claim.until)||
     claim.until<=now||claim.issuedAt>now||claim.until-claim.issuedAt>60000)fail(403);
  return {country:claim.country,id:hash(appId+'/'+claim.nonce),until:claim.until};
}

export function registrationHandler({db,auth,appCheck,appId,origin,authority,enabled=false,maxAttempts=60}){
  if(!origin||new URL(origin).origin!==origin||!origin.startsWith('https://')||!appId)throw Error('Configure the exact HTTPS staging origin and application.');
  const service=customerService({db,auth,appId,origin,enabled,resolveCountry:async raw=>raw.verifiedCountry});
  return async function register(req,res) {
    const send=(status,obj={error:'Registration unavailable.'})=>{
      res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff',
        'Content-Security-Policy':"default-src 'none'; frame-ancestors 'none'",'Vary':'Origin',
        ...(req.headers.origin===origin?{'Access-Control-Allow-Origin':origin}:{}),
        ...(status===429?{'Retry-After':'900'}:{})});
      res.end(JSON.stringify(obj));
    };
    try{
      if(!enabled||req.url!=='/pilot')fail(404);
      if(req.headers.origin!==origin)fail(403);
      if(req.method==='OPTIONS'){
        res.setHeader('Access-Control-Allow-Headers','Authorization, Content-Type, X-Firebase-AppCheck, X-Wallet-Eligibility');
        res.setHeader('Access-Control-Allow-Methods','POST');return send(204,{});
      }
      if(req.method!=='POST')fail(405);
      if(!/^application\/json(?:;\s*charset=utf-8)?$/i.test(req.headers['content-type']||''))fail(415);
      const ip=req.socket.remoteAddress;
      if(!ip)fail(403);
      if(Number(req.headers['content-length'])>maxBytes)fail(413);
      let count=0;const chunks=[];
      for await(const chunk of req){count+=chunk.length;if(count>maxBytes)fail(413);chunks.push(chunk);}
      const body=Buffer.concat(chunks).toString('utf8');
      let data;try {data=JSON.parse(body);}catch{fail(400);}
      if(!data||typeof data.action!=='string')fail(400);
      await rateLimit(db,'pilot:ingress:'+hash(ip),maxAttempts);
      const authorization=req.headers.authorization;
      if(!/^Bearer \S{1,6000}$/.test(authorization||''))fail(401);
      let checked;
      try {checked=await appCheck.verifyToken(req.headers['x-firebase-appcheck']);}catch{fail(403);}
      if(checked?.appId!==appId || checked.alreadyConsumed)fail(403);
      const proof=eligibility({receipt:req.headers['x-wallet-eligibility'],authority,appId,origin,authorization,body});
      const ref=db.collection('pilotAdmissionNonces').doc(proof.id);
      try{await ref.create({expiresAt:new Date(proof.until)});}catch(e){if(e.code===6)fail(403);throw e;}
      if(proof.until<=Date.now())fail(403);
      const reply=await service({app:{appId},rawRequest:{ip,headers:{origin,authorization},verifiedCountry:proof.country},data});
      send(200,reply);
    }catch(e){send(statusByCode[e.code]||([400,401,403,404,405,413,415].includes(e.status)?e.status:503));}
  };
}
