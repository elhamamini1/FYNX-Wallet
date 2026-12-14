// Optional local integration test. Install ganache@7.9.2 in an isolated tooling directory.
// FYNX_GANACHE_MODULE must be the absolute path to its dist/node/core.js.
import {writeFile} from 'node:fs/promises';
import {formatEther, formatUnits, Interface} from 'ethers';
import {reconcile, reconcileReport} from '../wallet-src/reconcile.js';
import { pathToFileURL } from 'node:url';
if (!process.env.FYNX_GANACHE_MODULE?.startsWith('/')) throw new Error('Set FYNX_GANACHE_MODULE to an isolated Ganache module path.');
const { default: ganache } = await import(pathToFileURL(process.env.FYNX_GANACHE_MODULE));
import { AssetConnection, ERC20 } from '../wallet-src/asset-client.js';
import { NETWORKS } from '../firebase-wallet/functions/networks.js';
import assert from 'node:assert/strict';
const remote={request:async({method,params=[]})=>{
 if(!/^(eth_(get|call|chainId|blockNumber)|net_version|web3_clientVersion)/.test(method))throw Error('Remote RPC is read-only: '+method);
 const r=await fetch('https://sepolia.base.org',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method,params}),signal:AbortSignal.timeout(15000)});const d=await r.json();if(d.error)throw Error(d.error.message);
 // Ganache cannot decode OP deposit transactions. Only block transaction lists are omitted;
 // contract code/storage and state roots come unchanged from the public read-only RPC.
 if(method.startsWith('eth_getBlockBy')&&d.result)d.result.transactions=[];
 return d.result;
}};
const provider=ganache.provider({fork:{provider:remote},chain:{chainId:84532},wallet:{totalAccounts:2,defaultBalance:10},logging:{quiet:true}});
try {
 const wrapper={request:args=>provider.request(args.method==='eth_requestAccounts'?{method:'eth_accounts'}:args),on:provider.on.bind(provider),removeListener:provider.removeListener.bind(provider)};
 const accounts=await provider.request({method:'eth_accounts'}), client=new AssetConnection(wrapper,()=>{},84532);await client.connect();
 const initial=await client.tokenBalance();
 const recipient=accounts[1],usdc=NETWORKS[84532].usdc;
 const recipientBalance=async()=>BigInt(await provider.request({method:'eth_getBalance',params:[recipient,'latest']}));
 const before=await recipientBalance();
 const [beforeUSDC]=await client.call(usdc,ERC20,'balanceOf',[recipient]);
 const nativeReview=await client.prepareTransfer(recipient,'0.0001');
 const native=await client.sendTransfer(nativeReview);
 assert.equal((await client.receipt(native)).status,'confirmed');
 await assert.rejects(client.sendTransfer(nativeReview),/already used/);
 const nativeTx=await provider.request({method:'eth_getTransactionByHash',params:[native]});
 assert.equal(nativeTx.to.toLowerCase(),recipient.toLowerCase());
 assert.equal(BigInt(nativeTx.value),100000000000000n);
 assert.equal((await recipientBalance())-before,BigInt(nativeTx.value));
 const quote=await client.quoteSwap('ETH','0.001'), review=await client.prepareSwap(quote), buy=await client.sendAction(review);
 assert.equal((await client.receipt(buy)).status,'confirmed');
 const afterBuy=await client.tokenBalance();assert.ok(Number(afterBuy)>Number(initial));
 const transfer=await client.prepareTokenTransfer(accounts[1],'0.1'), send=await client.sendAction(transfer);assert.equal((await client.receipt(send)).status,'confirmed');
 const [received]=await client.call(NETWORKS[84532].usdc,ERC20,'balanceOf',[accounts[1]]);assert.equal(received-beforeUSDC,100000n);
 const events=new Interface(['event Transfer(address indexed from,address indexed to,uint256 value)']);
 const receipt=await provider.request({method:'eth_getTransactionReceipt',params:[send]});
 const movement=receipt.logs.filter(l=>l.address.toLowerCase()===usdc.toLowerCase()).map(l=>events.parseLog(l)).find(l=>l?.args.to.toLowerCase()===recipient.toLowerCase());
 assert.equal(movement.args.value,100000n);
 assert.equal(movement.args.from,client.address);
 // Reconcile the two confirmed incoming transfers against the independent recipient deltas.
 const items=[{hash:native,block:Number(nativeTx.blockNumber),token:'ETH',amount:formatEther(nativeTx.value)},
  {hash:send,block:Number(receipt.blockNumber),token:'USDC',amount:formatUnits(movement.args.value,6)}]
  .map(row=>({...row,direction:'in',from:client.address,to:recipient}));
 const result=reconcile({history:{chainId:84532,network:'Local Base Sepolia fork · recipient changes only',items,more:false},
  wallet:recipient,balances:{ok:true,chainId:84532,eth:formatEther((await recipientBalance())-before),usdc:formatUnits(received-beforeUSDC,6)}});
 assert.equal(result.state,'balanced');
 assert.equal(result.balance.ETH.state,'match');
 assert.equal(result.balance.USDC.state,'match');
 if(process.env.FORK_REPORT)await writeFile(process.env.FORK_REPORT,'**Local test. Balances show changes since the start of the exercise. All transaction IDs are local.**\n\n'+reconcileReport(result));
 let reverse=await client.quoteSwap('USDC','0.1'), approval=await client.prepareSwap(reverse);assert.equal(approval.kind,'approval');
 const approve=await client.sendAction(approval);assert.equal((await client.receipt(approve)).status,'confirmed');
 reverse=await client.quoteSwap('USDC','0.1');const sellReview=await client.prepareSwap(reverse);assert.equal(sellReview.kind,'swap');
 const ethBeforeSell=BigInt(await provider.request({method:'eth_getBalance',params:[client.address,'latest']}));
 const sell=await client.sendAction(sellReview);assert.equal((await client.receipt(sell)).status,'confirmed');
 const ethAfterSell=BigInt(await provider.request({method:'eth_getBalance',params:[client.address,'latest']}));
 const sellReceipt=await provider.request({method:'eth_getTransactionReceipt',params:[sell]});
 const receivedETH=ethAfterSell-ethBeforeSell+BigInt(sellReceipt.gasUsed)*BigInt(sellReceipt.effectiveGasPrice);assert.ok(receivedETH>=reverse.minimum);
 const [allowance]=await client.call(NETWORKS[84532].usdc,ERC20,'allowance',[client.address,NETWORKS[84532].router]);assert.equal(allowance,0n);
 const revoke=await client.sendAction(await client.prepareRevoke());assert.equal((await client.receipt(revoke)).status,'confirmed');
 await assert.rejects(client.prepareTokenTransfer(accounts[1],'25'), /Not enough|revert/);
 const evidence={kind:'Isolated local fork of Base Sepolia; no public transactions broadcast',time:new Date().toISOString(),initialUSDC:initial,afterBuyUSDC:afterBuy,recipientIncrease:'0.1 USDC and 0.0001 ETH',reconciliation:result.state,native,buy,send,approve,sell,revoke,receivedETHWei:receivedETH.toString(),remainingAllowance:allowance.toString(),status:'all assertions passed'};
 console.log(evidence);
}catch(e){console.error(e.message);process.exitCode=1;}finally{await provider.disconnect()}
