// This module is outside both deployment roots. It never handles customer funds.
// A caller must pass the authenticated request from the trusted callable adapter.
import { randomBytes } from 'node:crypto';
import {createRequire} from 'node:module';
import {getAddress, verifyMessage} from 'ethers';
import {hash, fail, rateLimit, address} from '../firebase-wallet/functions/core.js';
const {Timestamp,FieldValue}=createRequire(new URL('../firebase-wallet/functions/package.json', import.meta.url))('firebase-admin/firestore');
const nets = new Set([11155111,84532]);
const token = () => randomBytes(32).toString('hex');
const ttl = 15 * 60_000;
const deny = () => fail('permission-denied', 'Customer pilot unavailable.');
const expired = () => fail('unauthenticated','Sign in again.');
const fields = {
  open: [], profile: ['session'], challenge: ['session','address','chainId'],
  link: ['session','id','signature'], unlink: ['session'], signout: ['session']
};
export const memberKey = uid => hash('wallet-pilot-v1/' + uid);
const walletKey = value => hash('evm/' + value.toLowerCase());
const view = p => ({createdAt:p.createdAt.toMillis(), wallet:p.wallet || null});
function proofMessage(origin, uid, c) {
  return [
    new URL(origin).host + ' wants you to sign in with your Ethereum account:', c.address, '',
    'Link this test wallet to your FYNX Finance World pilot profile. No transfer or token approval.', '',
    'URI: ' + origin + '/wallet/pilot/', 'Version: 1', 'Chain ID: ' + c.chainId, 'Nonce: ' + c.id,
    'Issued At: ' + new Date(c.issuedAt).toISOString(), 'Expiration Time: ' + c.expiresAt.toDate().toISOString(),
    'Request ID: ' + memberKey(uid).slice(0,24)
  ].join('\n');
}
// Country evidence belongs to an approved server adapter and independently verified
// membership record. Never trust a browser field, language or forwarding header.
function eligible(policy,invite,observed,now) {
  return typeof observed === 'string' && /^[A-Z]{2}$/.test(observed) &&
    Array.isArray(policy?.countries) && policy.countries.includes(observed) &&
    invite?.verifiedCountry===observed && invite?.reviewUntil instanceof Timestamp &&
    invite.reviewUntil.toMillis()>now;
}
export function customerService({db,auth,appId,origin,enabled=false,now=Date.now,resolveCountry=async()=>null}) {
  return async function handle(request) {
    if (!enabled || !origin || !appId || request?.app?.appId!==appId || request?.rawRequest?.headers?.origin!==origin) deny();
    const {rawRequest:raw,data}=request;
    if (!data || typeof data!=='object' || Array.isArray(data) || typeof data.action!=='string' || !Object.hasOwn(fields,data.action) ||
        Object.keys(data).some(k=>k!=='action' && !fields[data.action].includes(k)) ||
        JSON.stringify(data).length>1800) fail('invalid-argument','Invalid pilot request.');
    const ip=raw.ip;
    if (!ip) deny();
    await rateLimit(db,'pilot:ip:'+hash(ip),120);
    const bearer=raw.headers.authorization;
    if (typeof bearer!=='string'||!/^Bearer \S+$/.test(bearer)) expired();
    let user;
    try {user=await auth.verifyIdToken(bearer.slice(7),true);} catch {expired();}
    if (!user?.uid || user.email_verified!==true || user.firebase?.sign_in_provider==='anonymous') deny();
    const uid=user.uid, key=memberKey(uid), action=data.action;
    const age=now()-user.auth_time*1000;
    if (!Number.isFinite(age)||age< -30000||age>(['open','link','unlink','challenge'].includes(action)?300000:ttl)) expired();
    await rateLimit(db,'pilot:account:'+key,60);
    if (action==='open'||action==='challenge') await rateLimit(db,'pilot:'+action+':'+key,8);
    if (action!=='open' && (typeof data.session!=='string'||!/^[a-f0-9]{64}$/.test(data.session))) expired();
    const country=await resolveCountry(raw);
    const profile=db.collection('pilotProfiles').doc(key);
    const member=db.collection('pilotMembers').doc(key);
    const policy=db.collection('pilotPolicy').doc('access');
    const session=action==='open'?token():data.session;
    const sessionHash=hash(session);
    const result=await db.runTransaction(async tx=>{
      const [policyDoc,access,current]=await tx.getAll(policy,member,profile);
      const gate=policyDoc.data(),invite=access.data(),p=current.data();
      if (gate?.open!==true || !eligible(gate,invite,country,now()) || !Number.isSafeInteger(gate.epoch) || invite?.active!==true ||
          !Number.isSafeInteger(invite.epoch)|| !(invite.until instanceof Timestamp) || invite.until.toMillis()<=now()) deny();
      const audit=event=>tx.create(db.collection('pilotAudit').doc(),{actor:key,event,at:FieldValue.serverTimestamp(),expiresAt:Timestamp.fromMillis(now()+90*86400000)});
      if(action==='open'){
        if(!Number.isSafeInteger(gate.memberLimit)||gate.memberLimit<1||!Number.isSafeInteger(gate.enrolled)||gate.enrolled<0)deny();
        if(!p) {
          if(gate.enrolled>=gate.memberLimit)deny();
          tx.update(policy,{enrolled:gate.enrolled+1});
        }
        if (p?.revokedThrough>=user.auth_time) expired();
        const createdAt=p?.createdAt||Timestamp.fromMillis(now());
        const validUntil=Math.min(now()+ttl, user.auth_time*1000+ttl,invite.until.toMillis(),invite.reviewUntil.toMillis());
        tx.set(profile,{createdAt,sessionHash,validUntil,accessEpoch:invite.epoch,policyEpoch:gate.epoch},{merge:true});
        audit(p?'session.open':'profile.created');
        return {...view({...p,createdAt}),session,validUntil};
      }
      if(!p || p.sessionHash!==sessionHash || !Number.isSafeInteger(p.validUntil)|| p.validUntil<=now() || p.accessEpoch!==invite.epoch || p.policyEpoch!==gate.epoch) expired();
      if(action==='profile')return view(p);
      if(action==='signout'){
        tx.update(profile,{sessionHash:FieldValue.delete(),validUntil:0,revokedThrough:Math.floor(now()/1000)});
        audit('session.revoked');
        return {ok:true};
      }
      if(action==='challenge'){
        if(p.wallet)fail('failed-precondition','Unlink your existing wallet first.');
        if(!nets.has(data.chainId))fail('invalid-argument','Choose a test network.');
        const c={id:token(),address:address(data.address),chainId:data.chainId,issuedAt:now(),expiresAt:Timestamp.fromMillis(now()+180000)};
        tx.set(db.collection('pilotProofs').doc(key),{...c,sessionHash});
        return {id:c.id,message:proofMessage(origin,uid,c),expiresAt:c.expiresAt.toMillis()};
      }
      if(action==='link'){
        const proof=db.collection('pilotProofs').doc(key);
        const c=(await tx.get(proof)).data();
        if(!c || c.sessionHash!==sessionHash || data.id!==c.id || c.expiresAt.toMillis()<=now()||!nets.has(c.chainId)||p.wallet)deny();
        let verified=false;
        if(typeof data.signature==='string'&&/^0x[a-fA-F0-9]{130}$/.test(data.signature)){
          try {verified=verifyMessage(proofMessage(origin,uid,c),data.signature)===c.address;} catch {}
        }
        const ref=db.collection('pilotWalletOwners').doc(walletKey(c.address));
        const taken=(await tx.get(ref)).exists;
        tx.delete(proof);
        // Commit the consumption even for an invalid signature or a simultaneous claim.
        if (!verified || taken) {audit('wallet.denied');return {denied:true};}
        const wallet={address:getAddress(c.address),chainId:c.chainId};
        tx.create(ref,{member:key});
        tx.update(profile,{wallet}); audit('wallet.linked');
        return {wallet};
      }
      if(action==='unlink' && p.wallet){
        const ref=db.collection('pilotWalletOwners').doc(walletKey(p.wallet.address));
        if ((await tx.get(ref)).data()?.member!==key) deny();
        tx.delete(ref);tx.delete(db.collection('pilotProofs').doc(key));
        tx.update(profile,{wallet:FieldValue.delete()});audit('wallet.unlinked');
        return {ok:true};
      }
      fail('failed-precondition','No linked wallet.');
    });
    if(result.denied)deny();
    return result;
  };
}
