// Read-only owner tools. No wallet provider, sign-in token, API key or transaction method.
import { getAddress, formatUnits, Interface, id, zeroPadValue } from 'ethers';
import { NETWORKS, networkFor } from '../firebase-wallet/functions/networks.js';

const secondary = {8453:'https://base-rpc.publicnode.com',84532:'https://base-sepolia-rpc.publicnode.com',11155111:'https://sepolia.drpc.org'};
const indexers = {84532:'https://base-sepolia.blockscout.com',11155111:'https://eth-sepolia.blockscout.com'};
const feeds = {
  ETH: ['0x71041dddad3595f9ced3dccfbe3d1f4b0a16bb70', 2400],
  USDC:['0x7e860098f58bbfc8648a4311b374b1d669a2bc6b', 90000]
};
const abi = new Interface(['function balanceOf(address) view returns(uint256)', 'function latestRoundData() view returns(uint80,int256,uint256,uint256,uint80)']);
const hash=/^0x[0-9a-f]{64}$/i;
const validAddress=/^0x[0-9a-f]{40}$/i;
const transfer=id('Transfer(address,address,uint256)');
const quantity=value=>'0x'+value.toString(16);
function check(ok){ if(!ok)throw new Error('The network returned incomplete or stale data.'); }
function uint(s){
  check(typeof s==='string' && /^0x[0-9a-f]{1,64}$/i.test(s));
  return BigInt(s);
}
function walletAddress(value) {
  check(typeof value==='string' && validAddress.test(value) && BigInt(value)!==0n);
  return getAddress(value);
}
async function json(url, init, {fetcher=fetch,signal}, maxBytes=1_500_000) {
  const timeout=AbortSignal.timeout(8500);
  const response=await fetcher(url,{...init,referrerPolicy:'no-referrer',credentials:'omit',redirect:'error',cache:'no-store',
    signal:signal?AbortSignal.any([signal,timeout]):timeout});
  check(response.ok && response.body);
  const reader=response.body.getReader(),decoder=new TextDecoder();
  let bytes=0,content='';
  for(;;){
    const {done,value}=await reader.read();
    if(done)break;
    bytes+=value.length;
    if(bytes>maxBytes){await reader.cancel();check(false);}
    content+=decoder.decode(value,{stream:true});
  }
  return JSON.parse(content+decoder.decode());
}
async function rpcRead(network, endpoint, task, options){
  let serial=0;
  const rpc=async (method,params=[])=>{
    const id=++serial;
    const r=await json(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id,method,params})},options);
    check(r?.jsonrpc==='2.0' && r.id===id && !r.error && r.result!=null);
    return r.result;
  };
  const [chain,head]=await Promise.all([rpc('eth_chainId'),rpc('eth_getBlockByNumber',['latest',false])]);
  check(uint(chain)===BigInt(network.id) && hash.test(head.hash));
  const height=Number(uint(head.number)),timestamp=Number(uint(head.timestamp));
  const age=(options.now??Date.now())/1000-timestamp;
  check(Number.isSafeInteger(height)&&height>0&&age>=-60&&age<300);
  const result=await task(rpc,quantity(height),height,timestamp,endpoint);
  return {...result,via:new URL(endpoint).hostname,block:height};
}
async function withBackup(network,task,options){
  for(const endpoint of [network.rpc,secondary[network.id]]){
    try {return await rpcRead(network,endpoint,task,options);}
    catch {options.signal?.throwIfAborted();}
  }
  throw new Error(network.name+' data is unavailable. Try again later.');
}
export async function readPortfolio(address,options={}){
  address=walletAddress(address);
  const rows=await Promise.all(Object.values(NETWORKS).map(async n=>{
    const row={chainId:n.id,network:n.name,testnet:n.testnet};
    try{
      const values=await withBackup(n,async(rpc,tag)=>{
        const [eth,usdc]=await Promise.all([
          rpc('eth_getBalance',[address,tag]),
          rpc('eth_call',[{to:n.usdc,data:abi.encodeFunctionData('balanceOf',[address])},tag])
        ]);
        check(hash.test(usdc));
        return {eth:formatUnits(uint(eth),18),usdc:formatUnits(uint(usdc),6)};
      },options);
      return {...row,...values,ok:true};
    }catch{options.signal?.throwIfAborted();return {...row,ok:false};}
  }));
  return {address,rows,checkedAt:new Date().toISOString()};
}
export async function readReferencePrices(options={}){
  const data=await withBackup(NETWORKS[8453],async(rpc,tag,height,timestamp)=>{
    const values=await Promise.all(Object.entries(feeds).map(async ([symbol,[to,maxAge]])=>{
      const result=await rpc('eth_call',[{to,data:abi.encodeFunctionData('latestRoundData')},tag]);
      check(/^0x[0-9a-f]{320}$/i.test(result));
      const [round,answer,,updated,answered]=abi.decodeFunctionResult('latestRoundData',result);
      const age=(options.now??Date.now())/1000-Number(updated);
      check(round>0n&&answer>0n&&answered>=round&&Number(updated)<=timestamp&&age>=-60&&age<=maxAge);
      return [symbol,{usd:Number(formatUnits(answer,8)),updatedAt:new Date(Number(updated)*1000).toISOString(),change24h:null}];
    }));
    return {prices:Object.fromEntries(values)};
  },options);
  return {...data,source:'Chainlink on Base',fetchedAt:new Date().toISOString()};
}
export async function readServiceStatus(options={}){
  async function probe(id,name,unlocks,read) {
    const start=Date.now();
    try{await read();return {id,name,unlocks,state:'working',ms:Date.now()-start};}
    catch{return {id,name,unlocks,state:'error'};}
  }
  const services=await Promise.all([
    ...['primary','backup'].map((id,i)=>probe(id,i?'Backup network connections':'Primary network connections','Checks the network ID and latest block on all three networks.',
      ()=>Promise.all(Object.values(NETWORKS).map(n=>rpcRead(n,i?secondary[n.id]:n.rpc,()=>({}),options))))),
    probe('chainlink','Chainlink prices','Checks both USD reference feeds on Base.',()=>readReferencePrices(options))
  ]);
  return {services,checkedAt:new Date().toISOString()};
}

function cursorParams(input){
  if(input==null)return null;
  const params={};
  for(const [key,value] of Object.entries(input)){
    if(!['index','block_number','hash','value','fee','inserted_at','batch_block_hash','batch_transaction_hash','batch_log_index','index_in_batch','transaction_index','include_zero_value'].includes(key))continue;
    if(key==='include_zero_value'){check([true,false,'true','false'].includes(value));params[key]=String(value);continue;}
    check(['string','number'].includes(typeof value)&&/^[\w:.+\-]{1,128}$/.test(String(value)));
    params[key]=String(value);
  }
  check(Object.hasOwn(params,'block_number')||Object.hasOwn(params,'batch_block_hash'));
  return params;
}
function indexedItem(row,part,network,owner){
  const internal=part==='internal-transactions',isToken=part==='token-transfers';
  if(internal){
    if(row?.success!==true||row.error||!Number.isSafeInteger(row.index)||row.index<=0||
      !['call','create','create2','selfdestruct','suicide'].includes(String(row.type).toLowerCase()))return [];
    row={...row,status:'ok',hash:row.transaction_hash};
  }
  if(isToken ? row?.token?.address_hash?.toLowerCase()!==network.usdc.toLowerCase() : row?.status!=='ok')return [];
  const amount=isToken?row.total?.value:row.value;
  const tx=isToken?row.transaction_hash:row.hash;
  const from=row.from?.hash,to=row.to?.hash||row.created_contract?.hash;
  if(!hash.test(tx)||!validAddress.test(from)||!validAddress.test(to)||!Number.isSafeInteger(row.block_number)||
     (isToken&&!Number.isSafeInteger(row.log_index))||typeof amount!=='string'||!/^\d{1,78}$/.test(amount)||BigInt(amount)===0n||
     BigInt(amount)>=(1n<<256n)||!Number.isFinite(Date.parse(row.timestamp)))return [];
  const item={hash:tx.toLowerCase(),token:isToken?'USDC':'ETH',amount:formatUnits(amount,isToken?6:18),from,to,block:row.block_number,time:new Date(row.timestamp).toISOString()};
  return ['in','out'].filter(d=>(d==='in'?to:from).toLowerCase()===owner.toLowerCase())
    .map(direction=>({...item,internal,direction,id:[item.hash,isToken?row.log_index:internal?'trace-'+row.index:'native',direction].join(':')}));
}
// Charge network costs only to the initiating account. Keep failed transaction fees,
// deduplicate by transaction hash and never count them as outgoing transfers.
function feePaid(row,owner){
  if(row?.from?.hash?.toLowerCase()!==owner.toLowerCase()||!hash.test(row.hash)||
    !['ok','error'].includes(row.status)||row.fee?.type!=='actual'||typeof row.fee?.value!=='string'||
    !/^\d{1,78}$/.test(row.fee.value)||BigInt(row.fee.value)>=(1n<<256n))return [];
  // When and what for, if the index says: the block, the time, the contract called and its method name (plain words only).
  const block=Number.isSafeInteger(row.block_number)?row.block_number:null;
  const time=typeof row.timestamp==='string'&&Number.isFinite(Date.parse(row.timestamp))?new Date(row.timestamp).toISOString():null;
  const to=validAddress.test(row.to?.hash||'')?row.to.hash:null;
  const method=typeof row.method==='string'&&/^[A-Za-z_][\w]{0,39}$/.test(row.method)?row.method:null;
  return [{hash:row.hash.toLowerCase(),wei:row.fee.value,failed:row.status==='error',block,time,to,method}];
}
const streams=['transactions','token-transfers','internal-transactions'];
async function indexedPage(network,owner,cursor,options){
  const pages=await Promise.all(streams.map(async part=>{
    if(cursor && cursor[part]===null)return {items:[],fees:[],next:null};
    const url=new URL('/api/v2/addresses/'+owner+'/'+part,indexers[network.id]);
    if(cursor)url.search=new URLSearchParams(cursorParams(cursor[part])).toString();
    const response=await json(url.href,{},options,4_000_000);
    check(Array.isArray(response?.items)&&response.items.length<=100);
    const next=cursorParams(response.next_page_params);
    check(!next||JSON.stringify(next)!==JSON.stringify(cursor?.[part]));
    return {items:response.items.flatMap(r=>indexedItem(r,part,network,owner)),
      fees:part==='transactions'?response.items.flatMap(r=>feePaid(r,owner)):[],next};
  }));
  const next=pages.some(p=>p.next)?Object.fromEntries(streams.map((p,i)=>[p,pages[i].next])):null;
  return {items:pages.flatMap(p=>p.items),fees:pages.flatMap(p=>p.fees),cursor:next};
}
async function basePage(network,owner,cursor,options){
  return withBackup(network,async(rpc,tag,height,timestamp,endpoint)=>{
    const end=cursor?.end??height;
    check(Number.isSafeInteger(end)&&end>0&&end<=height);
    const start=Math.max(0,end-999);
    const account=zeroPadValue(owner,32).toLowerCase();
    const pages=[];
    // Base limits the primary to 200 blocks. PublicNode accepts the whole window.
    const span=endpoint===network.rpc?200:1000;
    // Keep at most two
    // requests in flight. A single missing chunk invalidates the whole read.
    for(let high=end;high>=start;high-=span){
      const low=Math.max(start,high-span+1);
      const parts=await Promise.all(['in','out'].map(async direction=>{
        const topics=direction==='in'?[transfer,null,account]:[transfer,account];
        const logs=await rpc('eth_getLogs',[{address:network.usdc,fromBlock:quantity(low),toBlock:quantity(high),topics}]);
        check(Array.isArray(logs)&&logs.length<10000);
        return logs.flatMap(log=>{
          if(log.removed||log.address?.toLowerCase()!==network.usdc.toLowerCase()||!hash.test(log.transactionHash)||
            !hash.test(log.data)||!Array.isArray(log.topics)||log.topics.length!==3||log.topics[0]!==transfer||
            !log.topics.slice(1).every(t=>/^0x0{24}[a-f0-9]{40}$/i.test(t))||
            log.topics[direction==='in'?2:1].toLowerCase()!==account||uint(log.data)===0n)return [];
          const block=Number(uint(log.blockNumber));
          check(block>=low&&block<=high);
          const tx=log.transactionHash.toLowerCase();
          return [{hash:tx,id:[tx,uint(log.logIndex),direction].join(':'),direction,block,time:null,token:'USDC',
            amount:formatUnits(uint(log.data),6),from:'0x'+log.topics[1].slice(-40),to:'0x'+log.topics[2].slice(-40)}];
        });
      }));
      pages.push(...parts);
    }
    return {items:pages.flat(),cursor:start>1?{end:start-1}:null,coverage:'Base USDC logs only, from block '+start+' through '+(cursor?.first??end)+'. Open BaseScan for ETH and fees.',first:cursor?.first??end};
  },options);
}
export async function readHistory(chainId,value,previous=null,options={}){
  const network=networkFor(chainId),address=walletAddress(value);
  check(network.id===chainId&&(!previous||(previous.address===address&&previous.chainId===chainId&&previous.cursor)));
  let page;
  try{page=await (network.testnet?indexedPage:basePage)(network,address,previous?.cursor,options);}
  catch{throw new Error('History is unavailable for '+network.name+'. Try again or use the explorer.');}
  const unique=new Map([...(previous?.items||[]),...page.items].map(item=>[item.id,item]));
  if(network.testnet){
    page.fees=[...new Map([...(previous?.fees||[]),...page.fees].map(f=>[f.hash,f])).values()];
    const total=page.fees.reduce((v,f)=>v+BigInt(f.wei),0n);
    const traces=[...unique.values()].filter(t=>t.internal).length;
    page.coverage='Blockscout · '+traces+' internal ETH movements included. '+(page.cursor?'Older pages available. ':'End of the available index. ')+
      'Reported fees on loaded transactions you sent: '+formatUnits(total,18)+' ETH ('+page.fees.filter(f=>f.failed).length+' failed). Fees are separate from transfer totals. Verify the index against the explorer.';
  }
  if(page.cursor&&page.first)page.cursor.first=page.first;
  // A history slice must never certify the entire ledger in reconciliation.
  return {...page,address,chainId,network:network.name,explorer:network.explorer,more:true,
    items:[...unique.values()].sort((a,b)=>b.block-a.block)};
}
