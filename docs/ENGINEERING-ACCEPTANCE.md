# FYNX Finance World Wallet engineering checks

December 14, 2026 · [Owner workspace](https://www.fynxfinanceworld.com/wallet/owner.html)

The public site remains a waitlist. These tests do not approve customer accounts, custody, real transfers, payments or supported jurisdictions.

## Nine engineering tasks

| Task | Verified work | Remaining condition |
| --- | --- | --- |
| Registration controls | The disabled-by-default HTTP service passed invitation, ownership isolation, request limits, sign-out and revocation tests against Auth and Firestore emulators. | Repeat on the dedicated service with real App Check and an authorized eligibility issuer before admitting customers. |
| Indexed history | Loaded two pages from each test network with separate cursors for native transfers, tokens and internal activity. Tests cover failed fees and deduplication. | Base returned 403 from the mainnet indexer. Only USDC logs are shown there. Obtain supported full indexing and check completeness. |
| Backup connections | With primary reads deliberately unavailable, live backups returned ETH and USDC data for all three networks and both Chainlink prices. Base returned 429 on a log read, then the backup served the full 1,000-block window. | Verify provider terms and capacity for public traffic. Signing stays with the connected wallet. |
| Partner redeployment | Checked the owner function binding against the current sandbox secret version. | No newer approved credential was available. Follow [provider setup](PROVIDER-SETUP.md) once credentials and partner networking are ready. |
| Dedicated security | The isolated browser service passed both browser checks below. | Select and secure the production origin, backend, identities and secrets before repeating the checks there. |
| Alerts | Verified three enabled policies, an email channel and a notification-only project budget. One matching test event was accepted. | Confirm receipt in the intended inbox. [Alert record](ALERTS-SETUP.md) |
| Separate restore | Recovered 29 encrypted synthetic records to a separate Firebase project. All contents matched and direct anonymous reads failed. | Choose production recovery objectives, enable an appropriate backup system and validate real service recovery separately. |
| Country rules | A signed current country must match a reviewed invitation and the server list. Missing, stale or mismatched evidence is denied. | Obtain counsel and provider decisions and connect an approved evidence source. No real country is enabled. |
| Pilot rollback | The isolated pause, revocation, reopen and reconciliation exercises passed. | A second person must participate in a timed rollback and reconciliation of the approved pilot. Record the outcome before approval. |

## Repeating the tests

- Run `npm run check` with root and both Functions dependencies installed. Run `npm run test:registration` and `npm run test:pilot` separately with the Firebase CLI and Java available. The registration test binds only to loopback. Its App Check verifier and synthetic ZZ issuer are test fixtures. It will not contact a public signup endpoint.
- The registration adapter expects a pinned Ed25519 verification key. The signed receipt binds the application, exact origin, bearer digest, body digest, country and single-use nonce for up to 60 seconds. The connection address provides an additional request limit. Configure the trusted edge and cleanup of expired nonces before hosting. Never trust browser-supplied country headers.
- Run `npm run check:failover` to test live public reads with a fixed public address. [Network coverage](SERVICES-SETUP.md) describes limitations. ETH and USDC balances for the public sample matched Blockscout on both test networks. Receipt status and block matched an existing transaction on [Base Sepolia](https://base-sepolia.blockscout.com/tx/0xd2fac5b3fc22b790c8d611ed3f4f23560bb4ee6727ba76bb018171ebf0e0d7ce) and [Ethereum Sepolia](https://eth-sepolia.blockscout.com/tx/0x5390b94058e9a01b2801bd1709701df4b0ed18f1be2930d0aab41db7d7d2bbfe). Repeat with the owner's wallet after the test transfers.
- The [QA browser check](https://fynx-wallet-qa-3e9ee7.web.app/) contains no sign-in or wallet controls. The deployed page returned restrictive response headers and completed App Check exchanges with HTTP 200 in Chrome 159 and WebKit 27.2. Some challenge styles were blocked by CSP. Keep the dedicated production review open. Rebuild with `node pilot/qa/build.mjs <public-web-config.json>` using the QA web app ID, project ID, public API key and Enterprise site key. Never use production credentials.

## Restore record

The source was a paused, synthetic Firebase emulator project. The separate QA project had no linked billing account. A modified AES-256-GCM backup failed authentication. A create-only write restored 29 documents, including three profiles and two verified ownership mappings. The initial restore and comparison took 1.228 seconds. A second read matched the same SHA-256 digest.

`26f6378cca14519f0bfe43606487ef0373698ea9397bee2d9731efa90ec45c97`

The policy remained closed, the country list empty and anonymous reads returned 403. No production records, session hashes, Auth identities or wallet credentials were copied. This measured application data only. It gives no time guarantee for production recovery. See [backup planning](BACKUP-RESTORE.md).

## Owner checks

Chrome signed out after 928 seconds of actual inactivity on an emulator account and cleared the dashboard, account name and password. The original interval checked every 30 seconds. The updated timer checks the exact deadline and rechecks on focus, visibility changes and input. A browser clock exercise covers expiry, renewed activity and a sleeping tab.

A separate local owner session tested denied access for a second identity, email reset and login, virtual passkey enrollment, sign-in and removal. A disposable provider rejected a signature and a transfer, signed a fresh ownership request, and produced a receive code whose decoded chain and address matched. Mainnet send, swap and allowance changes stayed disabled. No transaction was broadcast. Personal Google and email accounts, phone wallets and hardware approval are still separate checks.

[Wallet verification and deployment](https://github.com/elhamamini1/FYNX-Wallet/actions/runs/49374421797) passed for the preceding release. Check each new release against its own manifest.
