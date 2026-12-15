import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash,generateKeyPairSync,sign,randomBytes} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {eligibility,registrationHandler} from '../pilot/registration.mjs';
import {checkSnapshot,readSynthetic,restoreWrites} from '../pilot/recovery.mjs';

const hash=v=>createHash('sha256').update(v).digest('hex');
test('admission requires a fresh signed claim about the exact client, credential and action',()=>{
  const {privateKey,publicKey:authority}=generateKeyPairSync('ed25519');
  const ctx={appId:'qa',authority,origin:'https://preview.example.org',authorization:'Bearer synthetic',body:'{"action":"open"}',now:60000};
  const nonce=randomBytes(24).toString('hex');
  function issue(change={}){
    const data=Buffer.from(JSON.stringify({nonce,issuedAt:50000,until:70000,aud:ctx.appId,origin:ctx.origin,
      credential:hash(ctx.authorization),request:hash(ctx.body),country:'ZZ',...change}));
    return data.toString('base64url')+'.'+sign(null,data,privateKey).toString('base64url');
  }
  const receipt=issue();
  assert.equal(eligibility({...ctx,receipt}).country,'ZZ');
  for(const change of [{authority:null},{origin:'https://example.org'},{appId:'other'},{authorization:'Bearer another'},
    {body:'{}'},{now:70000},{now:49999},{receipt:receipt+'.'},{receipt:issue({until:110001})},
    {receipt:issue({country:'unknown'})},{receipt:issue({nonce:''})},{receipt:issue({country:['ZZ']})}]){
    assert.throws(()=>eligibility({...ctx,receipt,...change}),{status:403});
  }
});
test('an unconfigured route never processes credentials or calls a database',async()=>{
  const opts={appId:'preview',origin:'https://preview.example.org'};
  assert.throws(()=>registrationHandler({...opts,origin:'http://example.org'}));
  const endpoint=registrationHandler(opts);
  let status,headers,body;
  await endpoint({method:'POST',url:'/pilot',headers:{}},{writeHead(code,h){status=code;headers=h;},end(value){body=value;}});
  assert.equal(status,404);assert.equal(headers['Cache-Control'],'no-store');
  assert.equal(headers['Access-Control-Allow-Origin'],undefined);
  assert.deepEqual(JSON.parse(body),{error:'Registration unavailable.'});
});
test('recovery rejects non-demo sources, open enrollment, extra collections, bad tags and non-QA targets',()=>{
  const records={'pilotPolicy/access':{open:false,enrolled:3,countries:[]}};
  for(let i=1;i<=3;i++){
    const member='member'+i,address='0x'+String(i).repeat(40);
    records['pilotMembers/'+member]={verifiedCountry:'ZZ'};
    records['pilotProfiles/'+member]={wallet:i===3?null:{address,chainId:84532}};
    if(i!==3)records['pilotWalletOwners/'+hash('evm/'+address)]={member};
    records['pilotAudit/'+member]={event:'synthetic'};
  }
  const data={records,project:'demo-fynx-wallet',version:1};
  const writes=restoreWrites(data,'fynx-wallet-qa-123abc');
  assert.equal(writes.length,12);assert.ok(writes.every(w=>w.currentDocument.exists===false));
  assert.deepEqual(writes.find(w=>w.update.name.endsWith('/pilotProfiles/member3')).update.fields.wallet,{nullValue:null});
  assert.throws(()=>restoreWrites(data,'shared-project'));
  assert.throws(()=>checkSnapshot({...data,project:'other'}));
  assert.throws(()=>checkSnapshot({...data,records:{...records,'pilotSessions/one':{}}}));
  records['pilotPolicy/access'].open=true;
  assert.throws(()=>checkSnapshot(data));
  assert.throws(()=>readSynthetic(randomBytes(100),randomBytes(32)));
});
test('QA browser assets stay isolated and disallow framing and form submission',()=>{
  const read=name=>readFileSync(new URL('../pilot/qa/'+name,import.meta.url),'utf8');
  const headers=Object.fromEntries(JSON.parse(read('firebase.json')).hosting.headers[0].headers.map(h=>[h.key,h.value]));
  assert.match(headers['Content-Security-Policy'],/frame-ancestors 'none'/);
  assert.match(headers['Content-Security-Policy'],/form-action 'none'/);
  assert.doesNotMatch(headers['Content-Security-Policy'],/unsafe-inline|unsafe-eval/);
  assert.equal(headers['Cache-Control'],'no-store');
  assert.match(headers['X-Robots-Tag'],/noindex/);
  assert.doesNotMatch(read('check.js')+read('index.html'),/firebase\/(auth|firestore|functions)|privateKey|debugToken|<form|<input/i);
});
