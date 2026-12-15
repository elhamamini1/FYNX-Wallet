import assert from 'node:assert/strict';
import {NETWORKS} from '../firebase-wallet/functions/networks.js';
import {readPortfolio,readReferencePrices} from '../wallet-src/public-reads.js';
// Fixed public test address. No user input, browser session or user credentials.
const known='0x000000000000000000000000000000000000dEaD';
const primary=new Set(Object.values(NETWORKS).map(n=>n.rpc));
const options={fetcher:(url,init)=>{
  if(primary.has(url))throw Error('Primary connection unavailable in this test');
  return fetch(url,init);
}};
const rows=(await readPortfolio(known,options)).rows;
assert.equal(rows.length,3);
for(const row of rows){
  assert.ok(row.ok && row.block>0 && !primary.has('https://'+row.via),'Backup unavailable for '+row.network);
  console.log('PASS',row.network,row.via,row.block);
}
const data=await readReferencePrices(options);
assert.ok(!primary.has('https://'+data.via)&&data.prices.ETH.usd>0&&data.prices.USDC.usd>0);
console.log('PASS price fallback',data.via);
