// Portable, data-only QA drill. Refuse real projects as sources and refuse any live sessions.
import {createHash,createCipheriv,createDecipheriv,randomBytes} from 'node:crypto';
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
const schemas={
  pilotPolicy:['open','epoch','memberLimit','enrolled','countries'],
  pilotProfiles:['createdAt','wallet'],pilotMembers:['verifiedCountry','epoch','active','until','reviewUntil'],
  pilotWalletOwners:['member'],pilotAudit:['actor','event','at','expiresAt']
};
const hash=x=>createHash('sha256').update(x).digest('hex');
const canonical=v=>Array.isArray(v)?v.map(canonical):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v;
export const digest=x=>hash(JSON.stringify(canonical(x)));
export function checkSnapshot(input) {
  assert.equal(input.project,'demo-fynx-wallet');
  assert.equal(input.version,1);
  const docs=input.records;
  assert.ok(Object.keys(docs).length>10&&Object.keys(docs).length<150);
  const gate=docs['pilotPolicy/access'];
  assert.ok(gate.open===false&&gate.countries.length===0&&gate.enrolled===3);
  let profiles=0,owners=0,links=0;
  for(const [path,data] of Object.entries(docs)){
    const [name,id,extra]=path.split('/');
    assert.ok(Object.hasOwn(schemas,name)&&/^[A-Za-z0-9]+$/.test(id)&&extra===undefined);
    assert.ok(Object.keys(data).every(k=>schemas[name].includes(k)));
    if(name==='pilotProfiles'){
      profiles++;
      assert.ok(docs['pilotMembers/'+id]);
      if(data.wallet){
        links++;
        const {address,chainId}=data.wallet;
        assert.deepEqual(Object.keys(data.wallet).sort(),['address','chainId']);
        assert.ok(/^0x[0-9a-fA-F]{40}$/.test(address)&&[84532,11155111].includes(chainId));
        assert.equal(docs['pilotWalletOwners/'+hash('evm/'+address.toLowerCase())]?.member,id);
      }
    }
    if(name==='pilotMembers')assert.equal(data.verifiedCountry,'ZZ');
    if(name==='pilotWalletOwners')owners++;
  }
  assert.deepEqual([profiles,owners,links],[3,2,2]);
  return digest(input);
}
export async function saveSynthetic(db,file,key){
  assert.equal(process.env.GCLOUD_PROJECT,'demo-fynx-wallet');
  assert.equal(process.env.FIRESTORE_EMULATOR_HOST,'127.0.0.1:18089');
  const snapshot={project:'demo-fynx-wallet',version:1,records:{}};
  for(const name of Object.keys(schemas)){
    for(const doc of (await db.collection(name).get()).docs){
      snapshot.records[doc.ref.path]=Object.fromEntries(Object.entries(doc.data()).map(([k,v])=>[k,typeof v?.toMillis==='function'?{millis:v.toMillis()}:v]));
    }
  }
  const expected=checkSnapshot(snapshot);
  const iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',key,iv);
  const bytes=Buffer.concat([cipher.update(JSON.stringify(snapshot)),cipher.final()]);
  await writeFile(file,Buffer.concat([iv,cipher.getAuthTag(),bytes]),{mode:0o600,flag:'wx'});
  return expected;
}
export function readSynthetic(bytes,key){
  const decipher=createDecipheriv('aes-256-gcm',key,bytes.subarray(0,12));
  decipher.setAuthTag(bytes.subarray(12,28));
  const data=JSON.parse(Buffer.concat([decipher.update(bytes.subarray(28)),decipher.final()]));
  checkSnapshot(data);return data;
}
export function restoreWrites(data,projectId){
  assert.match(projectId,/^fynx-wallet-qa-[0-9a-f]{6}$/);checkSnapshot(data);
  function value(v){
    if(v===null)return {nullValue:null};
    if(typeof v==='string')return {stringValue:v};
    if(typeof v==='boolean')return {booleanValue:v};
    if(Number.isSafeInteger(v))return {integerValue:String(v)};
    if(Array.isArray(v))return {arrayValue:{values:v.map(value)}};
    if(Number.isSafeInteger(v?.millis))return {timestampValue:new Date(v.millis).toISOString()};
    assert.ok(typeof v==='object');
    return {mapValue:{fields:fields(v)}};
  }
  const fields=obj=>Object.fromEntries(Object.entries(obj).map(([k,v])=>[k,value(v)]));
  const prefix='projects/'+projectId+'/databases/(default)/documents/';
  return Object.entries(data.records).map(([path,doc])=>({update:{name:prefix+path,fields:fields(doc)},currentDocument:{exists:false}}));
}
