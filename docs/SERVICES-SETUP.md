# Owner network and price services

Open [the owner workspace](https://www.fynxfinanceworld.com/wallet/owner.html), sign in, and open **Crypto tools → Portfolio & history**. Connect and verify your external wallet first. Allow direct public address checks for this session and press **Check balances**. Your browser contacts the listed operators. Uncheck the permission box to stop further wallet reads and clear results. The separate owner Dashboard preview continues to use samples.

| Network | First connection | Backup | Activity shown |
| --- | --- | --- | --- |
| Base | mainnet.base.org | base-rpc.publicnode.com | USDC logs in 1,000-block windows. See BaseScan for ETH. |
| Base Sepolia | sepolia.base.org | base-sepolia-rpc.publicnode.com | Blockscout direct and internal ETH, canonical USDC and reported fees |
| Ethereum Sepolia | ethereum-sepolia-rpc.publicnode.com | sepolia.drpc.org | Blockscout direct and internal ETH, canonical USDC and reported fees |

Dollar estimates use [ETH/USD](https://data.chain.link/feeds/base/base/eth-usd) and [USDC/USD](https://data.chain.link/feeds/base/base/usdc-usd) references on Base. Check the two timestamps. Test assets never count toward the USD total. The browser rejects stale, invalid or incomplete answers. Price estimates never authorize a transfer. These public services have no uptime guarantee here. Verify [provider limits](https://docs.base.org/get-started/connect-to-base) and data rights before customer use.

Choose **Load history**, then **Load older activity** to extend the current view. Both test networks include indexed internal ETH. Network fees reported for sent transactions, including failed ones, appear separately from transfers. Base shows only USDC logs. An empty page only describes the loaded window. Reconciliation marks incomplete coverage even after pagination. Check explorers independently.

Run `npm run check:failover` to verify secondary balance and price providers with the public sample address.

## Check service availability

**Launch readiness → Your services → Check my services** measures the owner session, both groups of public network connections and Chainlink prices. No personal address is sent by these checks. Automatic checks require the open, visible, signed-in workspace. They do not extend the 15-minute idle session. The reliability history stays in this browser. The pilot review looks for 20 checks across at least three days in the last 14 days and flags network reliability below 99%. A single successful test cannot establish uptime.

The separate `npm run check:live` command compares both published releases and checks public services without accessing an account. See [readiness evidence](FREE-READINESS.md).

## Optional future server providers

The following reference applies only to a separately reviewed server integration. The current release needs no Alchemy or CoinGecko key. Adding secrets alone will not switch these browser reads to server adapters. Confirm licensing, limits, costs and isolation before provisioning. Never paste a provider key into the owner workspace, chat, email, GitHub or a screenshot. Real-money settings remain locked. [Card and bank services](PROVIDER-SETUP.md) require a separate provider decision.

## Step 1 — Alchemy key

1. Sign in at [alchemy.com](https://www.alchemy.com/) and create an app.
2. Turn on these networks for the app: **Ethereum Sepolia**, **Base Sepolia** and **Base Mainnet**.
3. Copy the app's **API key**. This is the short key, not the full URL.

## Step 2 — CoinGecko key

1. Sign in at [coingecko.com](https://www.coingecko.com/en/developers/dashboard) and create a **Demo** API key (free). If you buy a paid plan later, use `"coingeckoPlan":"pro"` below.
2. Copy the key.

## Step 3 — Put both keys into Google Cloud (one secret)

1. Open [Secret Manager for fynx-c7a28](https://console.cloud.google.com/security/secret-manager?project=fynx-c7a28).
2. Choose **Create secret**. Name it exactly `FYNX_PROVIDERS`. If it already exists, open it and choose **New version** instead.
3. Paste this value, putting your keys in place of the capital words:

   ```json
   {"alchemyKey":"YOUR_ALCHEMY_KEY","coingeckoKey":"YOUR_COINGECKO_KEY","coingeckoPlan":"demo"}
   ```

   You can leave a key out until you have it. `{}` on its own is fine: the server starts, and the missing services show **Not added yet**.
4. Let the FYNX server read the secret. Open the secret, choose **Permissions → Grant access**, add `fynx-wallet-runtime@fynx-c7a28.iam.gserviceaccount.com` and give it the role **Secret Manager Secret Accessor**. Do this for this one secret only.

The secret must exist (even as `{}`) **before** the next deploy, or the deploy stops with a "secret not found" error.

## Step 4 — Deploy only the owner function

From the repository folder, with the Firebase CLI signed in to the owner account:

```sh
firebase deploy --only functions:fynx-wallet-workspace:fynxWalletWorkspace --project fynx-c7a28 --config firebase-wallet/firebase.json
```

This deploys only the FYNX owner function. Never run a plain `firebase deploy` in this shared project. After a deploy, the server picks up new secret versions only on the next deploy. Repeat this step whenever you change a key.
