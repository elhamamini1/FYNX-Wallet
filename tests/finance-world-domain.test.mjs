import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {ORIGIN, RP_ID, WALLET_URI} from '../firebase-wallet/functions/config.js';
const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const url = 'https://www.fynxfinanceworld.com/wallet/';
const redirect = (path, hash, origin = 'https://elhamamini1.github.io') => {
  let to;
  const location = {origin, pathname: '/FYNX-Wallet/' + path, hash, search: '?continue=private', replace: value => {to=value;}};
  vm.runInNewContext(read('wallet-route.js'), {location});
  return to;
};
test('Bookmarks keep public sections or the owner screen without carrying arbitrary parameters', () => {
  assert.equal(redirect('', '#features/swap'), url + '#features/swap');
  assert.equal(redirect('index.html', '#waitlist'), url + '#waitlist');
  assert.equal(redirect('owner.html', '#access_token=private'), url + 'owner.html');
  assert.equal(redirect('wallet-privacy.html', ''), url + 'wallet-privacy.html');
  assert.equal(redirect('other', '#//other.example'), url);
  assert.equal(redirect('', '#waitlist', ORIGIN), undefined);
});
test('Brand, canonical address, passkey relying party and wallet challenge all match', () => {
  assert.equal(ORIGIN, new URL(url).origin);
  assert.equal(RP_ID, new URL(url).hostname);
  assert.equal(WALLET_URI, url + 'owner.html');
  for (const page of ['index.html','owner.html','wallet-privacy.html']) {
    const html = read(page);
    assert.match(html, /<title>FYNX Finance World Wallet/);
    assert.ok(html.includes('src="wallet-route.js"'));
  }
  assert.ok(read('index.html').includes('rel="canonical" href="' + url + '"'));
  assert.ok(read('wallet-src/app.js').includes(WALLET_URI));
  assert.ok(read('wallet-src/dashboard/app.js').includes("'" + ORIGIN + "'"));
  assert.ok(read('wallet-src/wallet-client.js').includes(WALLET_URI));
});
