import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {AbiCoder,id,zeroPadValue} from 'ethers';
import {NETWORKS} from '../firebase-wallet/functions/networks.js';
import {readReferencePrices,readPortfolio,readHistory,readServiceStatus} from '../wallet-src/public-reads.js';
import {reconcile} from '../wallet-src/reconcile.js';
const owner='0x'+'1'.repeat(40), other='0x'+'2'.repeat(40);
const tx='0x'+'f'.repeat(64), now=1800000000000;
const word=n=>'0x'+BigInt(n).toString(16).padStart(64,'0');
const response=value=>Response.json(value);
const seconds=now/1000;
const header={hash:tx,number:'0x1234',timestamp:'0x'+seconds.toString(16)};
const sources={'base-rpc.publicnode.com':8453,'base-sepolia-rpc.publicnode.com':84532,'sepolia.drpc.org':11155111};
function rpc(override=()=>undefined){
  const calls=[];
  const fetcher=async (url,init)=>{
    assert.equal(init.credentials,'omit');assert.equal(init.referrerPolicy,'no-referrer');assert.equal(init.redirect,'error');
    assert.deepEqual(Object.keys(init.headers),['Content-Type']);
    const {method,id,params}=JSON.parse(init.body);
    const host=new URL(url).host;
    const chainId=sources[host] || Object.values(NETWORKS).find(n=>n.rpc===url).id;
    const call={host,chainId,params,method,backup:!!sources[host]};
    calls.push(call);
    const defaults={eth_chainId:NETWORKS[chainId].hex,eth_getBlockByNumber:header,
      eth_getBalance:'0xde0b6b3a7640001',eth_call:word(1000001),eth_getLogs:[]};
    assert.ok(Object.hasOwn(defaults,method));
    return response({id,jsonrpc:'2.0',result:override(call)??defaults[method]});
  };
  return {fetcher,calls,now};
}
test('wallet reads bind both assets to one recent block and use only the pinned contracts',async()=>{
  const opt=rpc();
  const {rows}=await readPortfolio(owner,opt);
  assert.equal(rows.length,3);
  for(const row of rows){
    assert.equal(row.eth,'1.000000000000000001');assert.equal(row.usdc,'1.000001');
    const calls=opt.calls.filter(c=>c.chainId===row.chainId&&['eth_getBalance','eth_call'].includes(c.method));
    assert.equal(calls.length,2);assert.ok(calls.every(c=>c.params[1]===header.number));
    assert.equal(calls.find(c=>c.method==='eth_call').params[0].to,NETWORKS[row.chainId].usdc);
  }
  await assert.rejects(readPortfolio('0x'+'0'.repeat(40),opt));
  assert.equal(opt.calls.length,12);
});
test('wrong network, stale blocks and truncated USDC results retry from scratch without reporting zero',async()=>{
  const opt=rpc(c=>{
    if(c.chainId===8453 && !c.backup && c.method==='eth_chainId')return '0x1';
    if(c.chainId===84532 && c.method==='eth_getBlockByNumber')return {...header,timestamp:'0x1'};
    if(c.chainId===11155111 && c.method==='eth_call')return '0x0';
  });
  const rows=(await readPortfolio(owner,opt)).rows;
  assert.equal(rows.find(r=>r.chainId===8453).via,'base-rpc.publicnode.com');
  for(const r of rows.filter(r=>r.testnet)){assert.equal(r.ok,false);assert.equal(r.eth,undefined);assert.equal(r.usdc,undefined);}
  assert.equal(opt.calls.filter(c=>c.chainId===84532&&c.method==='eth_getBalance').length,0);
});
const feed=(answer,updated=seconds,answered=5)=>AbiCoder.defaultAbiCoder().encode(['uint80','int256','uint256','uint256','uint80'],[5,answer,updated,updated,answered]);
test('USD references use feed timestamps and reject stale, future, incomplete and nonpositive rounds',async()=>{
  const opt=rpc(c=>c.method==='eth_call'?feed(123456789,seconds-60):undefined);
  const {prices}=await readReferencePrices(opt);
  assert.equal(prices.ETH.usd,1.23456789);assert.equal(prices.ETH.updatedAt,new Date(now-60000).toISOString());
  for(const invalid of [feed(0),feed(-1),feed(1,seconds-2410),feed(1,seconds+1),feed(1,seconds,4)]){
    await assert.rejects(readReferencePrices(rpc(c=>c.method==='eth_call'?invalid:undefined)),/unavailable/);
  }
  const checked=await readServiceStatus(opt);
  assert.ok(checked.services.every(s=>s.state==='working'));
  assert.ok(!JSON.stringify(opt.calls).includes(owner));
});
test('both testnet indices filter failed, foreign and look-alike transfers, then deduplicate older pages',async()=>{
  const coin=NETWORKS[84532].usdc;
  const common={from:{hash:other},to:{hash:owner},timestamp:new Date(now).toISOString(),block_number:20};
  const eth={...common,value:'1000000000000000000',hash:tx,status:'ok'};
  const usdc={...common,transaction_hash:tx,log_index:0,token:{address_hash:coin},total:{value:'1234000'}};
  const fetched=[];
  const fetcher=async(url,init)=>{
    assert.equal(init.credentials,'omit'); assert.equal(init.referrerPolicy,'no-referrer');
    const u=new URL(url);fetched.push(u);
    const token=u.pathname.endsWith('token-transfers');
    const items=token?[usdc,{...usdc,log_index:2,token:{address_hash:other}}]:
      [eth,{...eth,status:'error',hash:word(2)},{...eth,to:eth.from,hash:word(3)}];
    if(u.search && token)items.push({...usdc,log_index:1});
    return response({items,next_page_params:u.search?null:{block_number:20,index:0,redirect:'https://example.com'}});
  };
  const first=await readHistory(84532,owner,null,{fetcher});
  assert.deepEqual(first.items.map(t=>t.amount),['1.0','1.234']);
  const next=await readHistory(84532,owner,first,{fetcher});
  assert.equal(next.items.length,3);assert.equal(next.cursor,null);assert.equal(next.more,true);
  assert.ok(fetched.every(u=>u.host==='base-sepolia.blockscout.com'&&!u.search.includes('redirect')));
  await assert.rejects(readHistory(84532,other,first,{fetcher}));
  await assert.rejects(readHistory(11155111,owner,first,{fetcher}));
  assert.equal(reconcile({history:next}).state,'incomplete');
});
test('Base log windows never overlap and only match the selected USDC contract, wallet and direction',async()=>{
  const log={transactionHash:tx,logIndex:'0x5',blockNumber:header.number,address:NETWORKS[8453].usdc,data:word(2000000),
    topics:[id('Transfer(address,address,uint256)'),zeroPadValue(other,32),zeroPadValue(owner,32)]};
  const opt=rpc(c=>c.method==='eth_getLogs'?(c.params[0].toBlock===header.number?[log,{...log,removed:true},{...log,address:other}]:[]):undefined);
  const first=await readHistory(8453,owner,null,opt);
  assert.equal(first.items.length,1);assert.equal(first.items[0].direction,'in');assert.equal(first.items[0].amount,'2.0');
  const last=await readHistory(8453,owner,first,opt);
  assert.equal(last.items.length,1);assert.equal(last.more,true);
  const filters=opt.calls.filter(c=>c.method==='eth_getLogs').map(c=>c.params[0]);
  assert.equal(filters.length,20);
  for(let i=0;i<filters.length;i+=2){
    assert.equal(Number(filters[i].toBlock)-Number(filters[i].fromBlock),199);
    assert.equal(filters[i].fromBlock,filters[i+1].fromBlock);
    if(i)assert.equal(Number(filters[i-2].fromBlock)-1,Number(filters[i].toBlock));
  }
});
test('the owner page keeps consent session-only and excludes signing endpoints and customer code',()=>{
  const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');
  const ownerPage=read('owner.html'), app=read('wallet-src/app.js');
  assert.match(ownerPage,/id="pf-consent" autocomplete="off"/);
  assert.doesNotMatch(ownerPage,/id="mn-on"/);assert.doesNotMatch(app,/action: 'mainnet-settings'/);
  assert.match(app,/owner\.wallet\?\.address !== address/);
  assert.match(app,/clearPortfolio\(\) \{\s+readController\?\.abort\(\)/);
  assert.match(read('firebase-wallet/functions/index.js'),/const MAINNET_RELEASED = false;[\s\S]+if \(!MAINNET_RELEASED\) fail\('failed-precondition'/);
  assert.doesNotMatch(read('wallet-src/public-reads.js'),/sendTransaction|eth_send|signMessage|Authorization|privateKey/);
  assert.doesNotMatch(read('wallet-assets/app.js'),/pilotProfiles|pilotMembers|pilotWalletOwners/);
});
test('internal ETH traces and failed fees remain distinct and pagination never restarts a finished stream',async()=>{
  const urls=[];
  const fetcher=async url=>{
    const u=new URL(url);urls.push(u);
    const info={timestamp:new Date(now).toISOString(),block_number:7,from:{hash:owner},to:{hash:other}};
    if(u.pathname.endsWith('internal-transactions')){
      const inner={...info,transaction_hash:tx,success:true,type:'call',index:3,value:'500000000000000000'};
      if(u.search){assert.equal(u.searchParams.get('include_zero_value'),'true');return response({items:[inner]});}
      return response({items:[inner,{...inner,index:0},{...inner,index:1,type:'delegatecall'},{...inner,index:2,success:false}],
        next_page_params:{index:3,block_number:7,transaction_index:2,include_zero_value:true}});
    }
    if(u.pathname.endsWith('token-transfers'))return response({items:[]});
    const out={...info,hash:tx,status:'error',value:'500000000000000000',fee:{type:'actual',value:'10000000000000'}};
    return response({items:[out,out,{...out,hash:word(2),from:{hash:other}}]});
  };
  const data=await readHistory(11155111,owner,null,{fetcher});
  const page=await readHistory(11155111,owner,data,{fetcher});
  assert.equal(urls.length,4);
  assert.equal(page.items.length,1);assert.equal(page.items[0].amount,'0.5');assert.equal(page.items[0].internal,true);
  assert.equal(page.cursor,null);assert.equal(page.fees.length,1);assert.match(page.coverage,/0\.00001 ETH \(1 failed\)/);
  assert.equal(page.more,true);
});
test('a failed Base chunk discards the partial window and retries the full page on the backup',async()=>{
  const opt=rpc(c=>{
    if(!c.backup&&c.method==='eth_getLogs'&&c.params[0].toBlock!==header.number)throw Error('rate limit');
  });
  const page=await readHistory(8453,owner,null,opt);
  assert.equal(page.via,'base-rpc.publicnode.com');
  const logs=opt.calls.filter(c=>c.method==='eth_getLogs'&&c.backup);
  assert.equal(logs.length,2);
  for(const {params:[filter]} of logs)assert.equal(Number(filter.toBlock)-Number(filter.fromBlock),999);
  assert.equal(page.cursor.end,Number(header.number)-1000);
});
