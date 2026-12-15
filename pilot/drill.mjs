import {saveSynthetic} from './recovery.mjs';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {randomBytes,createHash} from 'node:crypto';
import {readFile,writeFile} from 'node:fs/promises';
import {Wallet} from 'ethers';
import {reconcile,reconcileReport} from '../wallet-src/reconcile.js';
import {customerService,memberKey} from './accounts.mjs';
const require = createRequire(new URL('../firebase-wallet/functions/package.json',import.meta.url));
const {initializeApp,deleteApp} = require('firebase-admin/app');
const {getFirestore,Timestamp}=require('firebase-admin/firestore');
const {getAuth}=require('firebase-admin/auth');
const projectId='demo-fynx-wallet';
const [mode,file]=process.argv.slice(2);
assert.ok(file&&['seed','restore'].includes(mode));
assert.equal(process.env.FIRESTORE_EMULATOR_HOST,'127.0.0.1:18089');
assert.equal(process.env.FIREBASE_AUTH_EMULATOR_HOST,'127.0.0.1:19099');
assert.equal(process.env.GCLOUD_PROJECT,projectId);
const app=initializeApp({projectId});
const db=getFirestore(app), auth=getAuth(app);
const gate=db.doc('pilotPolicy/access');
const member=id=>db.doc('pilotMembers/'+memberKey(id));
const origin='https://localhost:5000',appId='pilot-test';
let offset=0;
// ZZ is a synthetic test jurisdiction. No actual market has been approved.
const options={db,auth,appId,origin,now:()=>Date.now()+offset,resolveCountry:async()=>'ZZ'};
const handle=customerService({...options,enabled:true});
const denied='permission-denied', expired='unauthenticated', invalid='invalid-argument';
const reject=(task,code)=>assert.rejects(task,e=>e.code===code);
async function customer(uid,verified=true,invited=true) {
  const email=uid+'@example.com',password=randomBytes(26).toString('hex');
  await auth.createUser({uid,email,password,emailVerified:verified});
  if(invited)await member(uid).set({epoch:1,active:true,verifiedCountry:'ZZ',reviewUntil:Timestamp.fromMillis(Date.now()+3600000),until:Timestamp.fromMillis(Date.now()+3600000)});
  const r=await fetch('http://127.0.0.1:19099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo',{
    method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({email,password,returnSecureToken:true})});
  const {idToken}=await r.json();
  assert.ok(r.ok&&idToken);
  const headers={origin,authorization:'Bearer '+idToken};
  const request=data=>({app:{appId},rawRequest:{headers,ip:'127.0.0.1'},data});
  const call=(action,args={})=>handle(request({action,...args}));
  return {uid,call,request,headers};
}
const sign=async (u,session,w,signer=w)=>{
  const {id,message}=await u.call('challenge',{session,address:w.address,chainId:84532});
  return {id,signature:await signer.signMessage(message),session};
};
async function drill(){
  await gate.set({open:true,epoch:1,enrolled:0,memberLimit:1,countries:[]});
  const a=await customer('alice'),b=await customer('bob');
  const request=a.request({action:'open'});
  await reject(customerService(options)(request),denied);
  await reject(handle({...request,app:null}),denied);
  await reject(handle({...request,rawRequest:{...request.rawRequest,headers:{...a.headers,origin:'https://example.com'}}}),denied);
  await reject((await customer('unverified',false)).call('open'),denied);
  await reject((await customer('uninvited',true,false)).call('open'),denied);
  await reject(a.call('open'),denied);
  await gate.update({countries:['ZZ']});
  await reject(customerService({...options,enabled:true,resolveCountry:undefined})(request),denied);
  await reject(customerService({...options,enabled:true,resolveCountry:async()=>'XX'})(request),denied);
  await reject(a.call('open',{country:'ZZ'}),invalid);
  await member(a.uid).update({reviewUntil:Timestamp.fromMillis(Date.now()-1000)});
  await reject(a.call('open'),denied);
  await member(a.uid).update({reviewUntil:Timestamp.fromMillis(Date.now()+3600000)});
  const {session:old}=await a.call('open');
  await reject(b.call('open'),denied);
  await gate.update({memberLimit:3});
  console.log('PASS missing, unapproved, client-supplied and expired country evidence denied, enrollment cap enforced');
  const {session:sa}=await a.call('open'), {session:sb}=await b.call('open');
  await reject(a.call('profile',{session:old}),expired);
  await reject(a.call('profile',{session:sb}),expired);
  await reject(b.call('unlink',{session:sa}),expired);
  await reject(b.call('profile',{session:sb,uid:a.uid}),invalid);
  for(const method of ['GET','PATCH']){
    const url='http://127.0.0.1:18089/v1/projects/'+projectId+'/databases/(default)/documents/pilotProfiles/'+memberKey(b.uid);
    const response=await fetch(url,{method,headers:{authorization:a.headers.authorization,'Content-Type':'application/json'},body:method==='PATCH'?'{"fields":{}}':undefined});
    assert.equal(response.status,403);
  }
  console.log('PASS default closed, app and origin gates, verified invite, session isolation, Firestore read/write denial');
  const w=Wallet.createRandom(),other=Wallet.createRandom();
  await reject(a.call('challenge',{session:sa,chainId:8453,address:w.address}),invalid);
  const bad=await sign(a,sa,w,other);
  await reject(a.call('link',bad),denied);
  assert.equal((await db.doc('pilotProofs/'+memberKey(a.uid)).get()).exists,false);
  const stale=await sign(a,sa,w);
  offset=181000;await reject(a.call('link',stale),denied);offset=0;
  const ca=await sign(a,sa,w), cb=await sign(b,sb,w);
  await reject(b.call('link',{...ca,session:sb}),denied);
  const race=await Promise.allSettled([a.call('link',ca),b.call('link',cb)]);
  assert.equal(race.filter(r=>r.status==='fulfilled').length,1);
  assert.equal(race.find(r=>r.status==='rejected').reason.code,denied);
  const [winner,sw,cw,loser,sl]=race[0].status==='fulfilled'?[a,sa,ca,b,sb]:[b,sb,cb,a,sa];
  assert.equal((await loser.call('profile',{session:sl})).wallet,null);
  assert.equal((await winner.call('profile',{session:sw})).wallet.address,w.address);
  await winner.call('unlink',{session:sw});
  await reject(winner.call('link',cw),denied);
  await loser.call('link',await sign(loser,sl,w));
  await winner.call('link',await sign(winner,sw,other));
  console.log('PASS test networks only, bad and expired proofs, simultaneous ownership, unlink, replay and relink');
  offset=901000;await reject(a.call('profile',{session:sa}),expired);offset=0;
  await gate.update({countries:[]});
  await reject(a.call('profile',{session:sa}),denied);
  await gate.update({countries:['ZZ']});
  await member(a.uid).update({active:false,epoch:2});
  await reject(a.call('profile',{session:sa}),denied);
  await member(a.uid).update({active:true});
  await reject(a.call('profile',{session:sa}),expired);
  const {session}=await a.call('open');
  await a.call('signout',{session});
  await reject(a.call('profile',{session}),expired);
  await reject(a.call('open'),expired);
  const limited=await customer('limited');
  let last;
  for(let i=0;i<8;i++)last=await limited.call('open');
  await reject(limited.call('open'),'resource-exhausted');
  await new Promise(resolve=>setTimeout(resolve,1100));
  await auth.revokeRefreshTokens(b.uid);
  await reject(b.call('profile',{session:sb}),expired);
  const token={session:last.session};
  assert.equal((await limited.call('profile',token)).wallet,null);
  const reports=rollbackReports();
  await gate.update({open:false,epoch:2});
  await reject(limited.call('profile',token),denied);
  await reject(limited.call('challenge',{...token,chainId:84532,address:w.address}),denied);
  await gate.update({open:true});
  await reject(limited.call('profile',token),expired);
  await gate.update({open:false,epoch:3,countries:[]});
  assert.equal((await gate.get()).data().enrolled,3);
  if(process.env.PILOT_REPORT)await writeFile(process.env.PILOT_REPORT,reports);
  console.log('PASS reconciliation mismatch flagged, pause blocked active sessions and a new proof, reopening invalidated previous sessions');
  console.log('PASS expiration, invite withdrawal, session revocation, rate limiting, Firebase revocation and emergency pause');
  // Never back up valid pilot sessions in this exercise.
  for(const d of (await db.collection('pilotProfiles').get()).docs){
    const {createdAt,wallet}=d.data();
    await d.ref.set({createdAt,...(wallet?{wallet}:{})});
  }
}
function rollbackReports(){
  const wallet='0x'+'1'.repeat(40),destination='0x'+'2'.repeat(40);
  const hash='0x'+'3'.repeat(64),chainId=84532;
  const credit={hash,token:'USDC',amount:'4',direction:'in',from:destination,to:wallet,block:10};
  const debit={...credit,hash:'0x'+'4'.repeat(64),amount:'1',direction:'out',from:wallet,to:destination,block:12};
  const history={chainId,network:'Synthetic Base Sepolia',items:[credit,debit],more:false};
  const balances={chainId,ok:true,eth:'0',usdc:'3'};
  const incident=reconcile({history,balances,wallet});
  assert.equal(incident.state,'review');
  assert.equal(incident.outside.length,1);
  const journal=[{hash:debit.hash,network:{id:chainId},address:wallet,status:'confirmed',label:'Synthetic transfer'}];
  const resolved=reconcile({history,balances,wallet,journal});
  assert.equal(resolved.state,'balanced');
  const mismatch=reconcile({history,wallet,journal,balances:{...balances,usdc:'2.99'}});
  assert.equal(mismatch.state,'review');
  assert.equal(mismatch.balance.USDC.state,'differs');
  return [incident,mismatch,resolved].map(r=>'**Local rehearsal with fictitious entries only.**\n\n'+reconcileReport(r)).join('\n---\n');
}
async function verify(){
  const digest=createHash('sha256');
  for(const name of ['pilotProfiles','pilotMembers','pilotWalletOwners','pilotAudit','pilotPolicy']){
    const docs=(await db.collection(name).get()).docs;
    for(const d of docs){
      const data=d.data();
      digest.update(JSON.stringify([d.id,Object.entries(data).sort(([a],[b])=>a.localeCompare(b)).map(([k,v])=>[k,v instanceof Timestamp?v.toMillis():typeof v==='object'?Object.entries(v).sort():v])]));
      if(name==='pilotProfiles')assert.ok(!data.sessionHash);
    }
  }
  assert.equal((await gate.get()).data().open,false);
  assert.equal((await db.collection('pilotWalletOwners').get()).size,2);
  for(const user of ['alice','bob']){
    const key=memberKey(user);
    const profile=(await db.doc('pilotProfiles/'+key).get()).data();
    const owner=(await db.collection('pilotWalletOwners').where('member','==',key).get()).docs;
    assert.equal(owner.length,1);
    assert.equal(owner[0].id,createHash('sha256').update('evm/'+profile.wallet.address.toLowerCase()).digest('hex'));
  }
  const users=(await auth.listUsers()).users.map(u=>[u.uid,u.emailVerified]).sort();
  assert.equal(users.length,5);
  if(mode==='restore' && process.env.SYNTHETIC_SNAPSHOT){
    const key=Buffer.from(process.env.SYNTHETIC_DRILL_KEY||'','hex');
    assert.equal(key.length,32);
    console.log('Encrypted synthetic snapshot SHA-256',await saveSynthetic(db,process.env.SYNTHETIC_SNAPSHOT,key));
  }
  const sum=digest.update(JSON.stringify(users)).digest('hex');
  if(mode==='seed') await writeFile(file,sum,{flag:'wx',mode:0o600});
  else {assert.equal(sum,await readFile(file,'utf8'));console.log('PASS restored 5 synthetic identities, 3 profiles, both owners, invitations, audit records and closed gate in a fresh emulator');}
}
try { if(mode==='seed')await drill();await verify(); } finally {await db.terminate();await deleteApp(app);}
