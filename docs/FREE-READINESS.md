# FYNX Finance World Wallet readiness evidence

December 14, 2026

Public access remains limited to the waitlist. The owner signs in at [the FYNX workspace](https://www.fynxfinanceworld.com/wallet/owner.html). The Dashboard tab contains sample data. **Crypto tools → Portfolio & history** reads a verified address with permission. **Launch readiness** tracks the outstanding approvals.

See the [follow-up engineering checks](ENGINEERING-ACCEPTANCE.md) for the separate project restore, browser checks, registration service and alert status.

## What was tested

| Area | Test and result | Remaining acceptance |
| --- | --- | --- |
| Account boundaries | Five synthetic Firebase Auth identities in local emulators. Verified invitations produced three profiles and two unique wallet owners. Unverified and uninvited identities were denied. Cross-account session substitution, direct database reads and writes, unapproved test jurisdictions, expired evidence and duplicate wallet claims failed. | Provision a separate project and origin. Bind verified App Check and trusted eligibility evidence at an authenticated entry point. Protect identity registration itself, then retest against staging. |
| Access and shutdown | Test-only wallet proofs used one-time signed messages. Invalid signatures, replay and expired proofs failed. The pilot enforced enrollment limits, session expiration, account and IP rate limits, invite withdrawal, sign-out and Firebase revocation. Pausing blocked an active profile read and a new challenge. Reopening invalidated earlier sessions. | Test real client authentication, abuse handling, alert delivery and device recovery. Carry out the staffed rollback exercise. |
| Backup | Exported only local synthetic Auth and Firestore data after pausing and clearing session hashes. Imported into a fresh emulator process. Compared records by digest and rechecked both wallet ownership links, invitations, audit rows, identities and closed state. | Choose retention and recovery objectives. The separate QA restore has passed for synthetic application data. Test the selected production recovery system independently. |
| Free reads | Chrome and WebKit used a local owner fixture with the public burn address ending in dEaD. Both loaded live ETH and USDC balances on three networks, Chainlink reference prices, and two Base Sepolia pages. Clearing consent removed results. Direct read checks also loaded Ethereum Sepolia history and recent Base USDC log windows. | Verify on real owner devices and compare with explorers. Establish data rights, availability, complete indexed coverage and limits for public use. |
| Transfers | A local Base Sepolia fork ran both ETH/USDC swap directions, exact approval, allowance revocation and insufficient-balance checks. The recipient gained exactly 0.0001 ETH and 0.1 USDC. Receipt data reconciled with recipient deltas. A second attempt to use the same ETH review failed. | Actual testnet, hardware wallet, rejection and recovery tests remain open. No public transfer was sent. |
| Reconciliation | A rehearsal flagged an unexplained outgoing transfer, detected a 0.01 USDC discrepancy, then matched a complete synthetic ledger. Partial provider histories cannot report a balanced ledger. | Save a report for a supervised pilot and get a second participant for the rollback practice. |
| Operations | The on-demand release check detects a changed script, mismatched releases or a missing consent control. The owner can run network health checks. Dependency updates passed clean installs and audits locally. | Confirm the single alert email and assign monitored contacts. The backend dependency updates require a separate deployment. |

## How to repeat the checks

Use Node 22. Install locked dependencies with `npm ci --ignore-scripts` in the repository root, `firebase-wallet/functions` and `firebase-waitlist/functions`. Run `npm run check` at the root and `npm audit --omit=dev` in each package.

- **Local pilot** — With Java 21 and Firebase CLI installed, run `npm run test:pilot`. Optionally set `PILOT_REPORT` to a new local Markdown path to keep synthetic reconciliation reports. The runner uses project `demo-fynx-wallet`, loopback emulators, two fresh processes, and a temporary export that it removes. It supplies a test app context and fictitious country code ZZ. It never authorizes an actual market. The service is disabled by default and excluded from the website and both Functions trees. Its deny-all rules are for the isolated emulator only. Never deploy them over shared Firebase rules.
- **Local chain** — Use a separate tooling directory containing Ganache 7.9.2 and set `FYNX_GANACHE_MODULE` to its absolute `dist/node/core.js` path. Set `FORK_REPORT` to a new local Markdown path and run `node scripts/verify-crypto-fork.mjs`. The fork requests public Base Sepolia state through a read-only method filter. The generated accounts and transfers exist solely on the local fork.
- **Published site** — Run `npm run check:live -- <wallet-commit-sha>` after both Pages releases finish. This reads both manifests, checks original asset digests, compares published code and styles, checks critical HTML elements and probes the public networks and reference prices. The FYNX edge may rewrite email links in HTML. No registration, wallet address or sign-in is used. Run again after any failure and inspect the affected service. This command does not run continuously or contact a recipient.

## Before opening registration

The gate and policy are server-owned. A real deployment needs controlled membership provisioning and an independent source of current jurisdiction. A missing country, empty list, mismatched evidence or expired review closes access. Never derive eligibility from client-provided fields. Changing the policy or an invitation must also increment its epoch to invalidate existing sessions. Maintain revocations across restoration. Enforce retention on proofs, audit and rate-limit records and review data deletion before enrollment.

Follow the [launch checklist](LAUNCH-CHECKLIST.md) for device, incident, provider and external review steps. No test here supplies legal approval, an independent security assessment or permission to enable real funds.
