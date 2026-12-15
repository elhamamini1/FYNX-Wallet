# FYNX Finance World Wallet

The FYNX Finance World website hosts the public waitlist and authenticated owner dashboard under `/wallet/`. Older GitHub Pages bookmarks redirect there.

- **Public website:** https://www.fynxfinanceworld.com/wallet/
- **Owner workspace:** https://www.fynxfinanceworld.com/wallet/owner.html
- **Registrations:** owner workspace → Waitlist (exact email search, consent details and Load more), or Firebase project `fynx-c7a28` → Firestore → `fynxWalletWaitlist`.

On your first visit to this domain, use Google or email and password. Register a new passkey in **Account security**. Passkeys and local checklist notes from a different origin do not automatically move.

Use **Owner access** in the public footer, or bookmark the owner link above. Sign in with the existing verified owner account. The Dashboard tab opens the full interactive interface (Overview, Assets, Buy & sell, Swap, Activity and Settings); its sample balances and transactions are simulated. **Crypto tools** contains the real network connection, balances, receive QR, transfers, swaps and transaction checks. **Sign out & exit** clears the preview and returns to the public homepage.

The public waitlist is live. The owner workspace uses Firebase email/Google authentication, device passkeys, and server-side authorization for the existing verified owner. Public wallet accounts remain closed. The selected wallet model keeps recovery phrases and signing keys in an external wallet, including hardware accounts through a compatible browser extension.

The intended market is the U.S. first, followed by separately approved international markets. FYNX is its own product; no MoonPay partnership or integration is planned. The owner dashboard’s **Launch readiness** tab shows the full checklist and a point-in-time connection check.

## December 14 readiness checks

See [engineering checks and open launch conditions](docs/ENGINEERING-ACCEPTANCE.md). Run `npm run test:registration` for the isolated HTTP service and `npm run check:failover` for live secondary providers.

See [test results and remaining steps](docs/FREE-READINESS.md). Run `npm run test:pilot` for local customer isolation and recovery. Run `npm run check:live` for an on-demand release and network check. Customer code and the pilot database rules stay outside both deployments.

## Current wallet scope

**Ethereum Sepolia and Base Sepolia** support owner testing with ETH and canonical USDC. **Base mainnet is read-only** for balances and swap quotes in the deployed domain migration. [Public read services](docs/SERVICES-SETUP.md) supply optional balances, indicative prices and partial history. A separate server release would be required to use the optional provider adapters. Real-money settings remain locked. Test transfers include recipient/fee review, simulation and receipt checks; receive QR codes include the network. Base Sepolia ETH/USDC swaps use pinned Uniswap v3 contracts with exact approvals, minimum output and expiry. Limits: 0.01 ETH or 25 USDC. A session journal and hash lookup track submitted transactions; full indexed history is not yet implemented.

A server-only Transak **sandbox** checkout/order-status adapter is prepared and disabled pending partner credentials and IP allowlisting. No live card/bank payments, public customer accounts, mainnet signing, smart-contract wallets, Bitcoin/Solana, embedded key generation/import, or WalletConnect/mobile sessions are enabled. See [what to configure](docs/PROVIDER-SETUP.md) and [crypto verification evidence](docs/CRYPTO-TOOLS-VERIFICATION.md).

A FYNX passkey signs into the account; the connected wallet separately authorizes signatures. Google/email account recovery does not recover wallet keys. Set an email password through Firebase’s reset link if that account currently uses Google only. Do not put recovery words, private keys, tokens or service-account credentials in this repository.

**This is not a completed production wallet.** Physical Ledger signing, public Sepolia send/receive and recovery acceptance, independent security review, legal review, provider approvals and operating drills remain release gates. See the [full launch checklist](docs/LAUNCH-CHECKLIST.md), [readiness](docs/LAUNCH-READINESS.md) and [verification evidence](docs/VERIFICATION.md).

## Repository ownership and hosting

GitHub Pages serves the website and workspace frontend; Firebase runs the two scoped backend functions. All current frontend/backend source is in this repository. There is no external site-builder login, branding or runtime dependency in these pages. Legacy external-hosting metadata has been removed. The old remote prototype was not updated or deleted.

This repository remains public. Public source code is not an authorization boundary: the backend checks App Check, exact origin, Firebase token revocation, verified email and the configured owner UID. Private data is never included in the static Pages build.

## Structure

| Path | Purpose |
| --- | --- |
| `index.html`, `public-site/` | Public marketing and verified waitlist |
| `owner.html`, `wallet-privacy.html`, `wallet-assets/` | Published FYNX owner frontend and bundled dependencies |
| `wallet-src/` | Editable owner frontend and wallet provider adapter |
| `firebase-wallet/` | Scoped owner API, passkeys, wallet proofs, audit events |
| `firebase-waitlist/` | Existing live waitlist function and verification record |
| `docs/` | Readiness, operations, legal-review brief and test evidence |
| `wallet-src/dashboard/` | Full dashboard source, built into an owner-authorized, sandboxed document |
| `tests/` | Validation, authorization, signatures, races, error and transfer checks |

## Local checks and build

Use Node 22 and npm:

```sh
npm ci --ignore-scripts
npm ci --ignore-scripts --prefix firebase-wallet/functions
npm ci --ignore-scripts --prefix firebase-waitlist/functions
npm run check
npm audit --omit=dev
npm audit --omit=dev --prefix firebase-wallet/functions
```

`npm run build` bundles the owner frontend into `wallet-assets/app.js`, builds `firebase-wallet/functions/dashboard.html`, and pins its exact script hash in `owner.html`. Commit all generated files and lockfiles with their source. The backend returns the dashboard document only after owner verification. Its opaque-origin sandbox has no access to owner tokens, wallet providers, storage or network requests. Preview edits stay in memory until sign-out/reload. CI checks rebuild reproducibility, tests and high-severity advisories. The pinned grpc override fixes a reported Node dependency advisory in Firebase’s unused Firestore package; the owner browser bundle imports Auth, Functions and App Check only.

Static previews can run with `python3 -m http.server 8080`. Live authentication/App Check are configured for www.fynxfinanceworld.com, so local preview alone is not a live acceptance test. Do not disable App Check to make localhost appear production-ready.

## Deployment

GitHub Pages publishes an explicit public-file artifact from the **Verify and publish FYNX Finance World Wallet** Actions workflow. Deployment depends on passing tests, generated-file checks and dependency audits. `npm run pages:build` creates `_site` and a public revision/hash manifest. Verify both jobs and the published `release-manifest.json` after pushing. See the [release process](docs/RELEASE-PROCESS.md).

After dashboard edits, build first, deploy the workspace function, then promptly push the matching owner page. The HTML and parent CSP hash must match; a stale version fails closed with a refresh message. Deploy only the intended function:

```sh
firebase deploy --only functions:fynx-wallet-workspace:fynxWalletWorkspace --project fynx-c7a28 --config firebase-wallet/firebase.json
firebase deploy --only functions:fynx-wallet-waitlist:joinFynxWalletWaitlist --project fynx-c7a28 --config firebase-waitlist/firebase.json
```

Do not deploy shared database rules or unrelated functions. See [backend setup](firebase-wallet/SETUP.md), [operations](docs/OPERATIONS.md), [security report](security_best_practices_report.md), [threat model](FYNX-Wallet-threat-model.md), and [legal review brief](docs/LEGAL-OPERATING-REVIEW.md).

No public license is granted by this repository.
