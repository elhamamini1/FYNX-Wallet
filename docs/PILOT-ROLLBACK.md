# Pilot rollback and reconciliation plan

**[December 14, 2026 update](FREE-READINESS.md)** — The current release locks Base transfers in code. There is no owner switch. The switch instructions below concern a potential future release. The local pilot pause and fresh-process restore passed. The staffed exercise remains open.

This is the plan for the **pilot / rollback** launch step: how to stop a small real-money pilot quickly and safely, and how to prove afterwards that every transfer is accounted for. It does not switch anything on. Real-money sending on Base stays off until you turn it on yourself ([SERVICES-SETUP.md](SERVICES-SETUP.md#turning-on-real-money-sending-base)).

FYNX is self-custody: FYNX never holds customer funds and cannot reverse, freeze or recover an on-chain transfer. "Rollback" therefore means **stop new activity, put the software back to the last good version, and reconcile** — not undoing transfers.

The launch step stays open until you have (1) run the rollback practice below with at least one other person and (2) saved a reconciliation report for a real pilot or test session. Record both in Launch readiness with a short note (dates and outcome only, no addresses or keys).

## When to roll back

Roll back as soon as any of these happens during the pilot. Do not wait to find the cause first.

- A reconciliation shows **Needs a look** that you cannot explain within one hour: an outgoing transfer nobody recognises, a transfer above your per-transfer limit, or a USDC balance that does not match the history.
- A signed-in session, passkey or wallet that is not yours appears (follow [OPERATIONS.md](OPERATIONS.md#incident-response) as well).
- A release changed the wallet, transfer or sign-in code and something behaves differently from the test sessions.
- Support receives the same complaint from two pilot users within a day (for example "my transfer shows the wrong amount").
- The history or network provider is down long enough that you can no longer check transfers (see "Your services" in Launch readiness).

## Roll back, step by step

Write the UTC time next to each step as you do it.

1. **Stop new real-money transfers.** Crypto tools → Real-money sending → **Turn off**. It takes effect at once, also for a transfer someone was reviewing, and is written to the security audit log (`mainnet.off`). If the workspace cannot be reached, contain the owner function as described in OPERATIONS.md step 2 (deny-all handler for `fynxWalletWorkspace` only; never touch other services in the shared project).
2. **Tell the pilot group** in the agreed support channel: new transfers are paused, funds in their own wallets are not affected, and when the next update will come. Do not promise a cause or a date you do not know.
3. **Freeze releases.** No new commits to `main` until the rollback is closed, except the rollback itself.
4. **Put the website back** to the last good version: revert the faulty commit in Git, run `npm run check`, push, and confirm the GitHub Actions run and the published manifest ([RELEASE-PROCESS.md](RELEASE-PROCESS.md#backend-changes-and-rollback)).
5. **Put the server back** if the server changed: deploy the last reviewed source of the owner function only, with its matching website version. Never roll back database data or delete customer records.
6. **Reconcile** every network used in the pilot (next section) and keep the reports.
7. **Decide on reopening.** Reopen only when the reconciliation is **Balanced** (or every flag is explained in writing), the cause is fixed and retested, and you give written approval. Turning real-money sending back on needs a fresh sign-in and the typed confirmation, as before.

**Rollback record.** Launch readiness → **Rollback record** keeps these times for you in that browser: choose *A real rollback* (or *A practice*) and the reason, then press **Done now** as you finish each step (steps 4 and 5 can be marked **Not needed**). Each step has a button to the place where it is done; the record itself never switches anything off or on. Step 7 has the three reopening conditions as tick boxes, and the record can only end as *Reopened* once all three are ticked and every step is recorded; otherwise close it as *Pilot stays paused*. While a real rollback is open, Today leads with it and Pilot go / no-go says *stop*. **Copy record** or **Download record** gives the timed table for the pilot files (step names, UTC times and your short notes; no keys, addresses or customer details). A rollback trigger in the support tally offers **Start a rollback record** with the reason filled in. Started on one device and continuing on another? The record travels in the Launch readiness test report (section "Rollback records": record id, real or practice, the reason, each step's UTC time or *not needed*, ticked reopening conditions and how it ended; notes stay on the device where they were typed). Paste the report under **Bring in results from another device**: steps recorded on either device are kept, and a record ended on one device ends on the other. A second open record is never created: finish the open one first. While a real rollback is open it is also in **Your dates** (and the calendar file) as due today, every day until it is closed.

## Reconcile after a rollback

Use **Crypto tools → Portfolio & history** (read-only; nothing is signed or sent):

1. Press **Check balances** (reads the verified wallet on every network).
2. Choose the network and press **Load history**. The **Reconciliation** box then compares three things:
   - every ETH and USDC transfer in the history with the transactions submitted from this page session,
   - outgoing transfers on Base with your per-transfer limit (or the pilot ceiling of 0.1 ETH / 250 USDC when sending is off),
   - the USDC balance with what the history explains (it must match exactly) and the ETH balance (normally a little lower, because network fees are not listed in the history).
3. Read the result:
   - **Balanced** — everything is explained.
   - **Needs a look** — an outgoing transfer was not started from this page, a transfer is above the limit, or the USDC balance differs. Explain each one in writing before reopening.
   - **Not finished** — balances not checked yet, a transaction is still waiting, or the history has more than 100 transfers (only the newest 100 are checked; use the explorer for older ones).
4. **Copy** or **Download** the report and keep it with the pilot records. It contains totals, findings, dates, shortened addresses and public transaction IDs — never keys or full addresses.

Every transaction you submit from the owner workspace is remembered in that browser (public transaction ID, network, wallet, label and time; nothing else), so a reconciliation on a later day still knows it came from FYNX. Outgoing transfers that were not submitted from FYNX on that browser are listed under "Outgoing transfers to check": open each on the explorer and, if it was yours, choose how it was sent (earlier FYNX session, another device, another wallet app, between your own wallets) and press "Mark as mine". The reason appears in the saved report. If you do not recognise a transfer, do not mark it: follow the rollback steps above. A marked transfer above the limit is still flagged. "Forget remembered transfers" clears the list in that browser. If a waiting transaction settles in Track while a history is loaded, the reconciliation updates. When a transaction is confirmed on-chain but the history provider has not listed it yet (provider lag), the workspace loads the history again by itself after about 45 seconds, at most twice for the same transactions, and says when it will do so; "Don't reload automatically" turns this off for those transactions. Each re-load is the same read-only history call. It waits while the page is hidden and stops when you sign out.

Using more than one device? The remembered transactions and your "Mark as mine" reasons travel in the Launch readiness test report (section "Pilot transfer register": public transaction IDs, network, time and the FYNX label or reason; no wallet addresses). On the other device, paste the report under **Bring in results from another device**; new entries are added and, when both devices marked the same transfer differently, the later mark wins. Each FYNX transfer also carries what its last status check said (confirmed, confirmed and settled, failed on-chain, replaced in the wallet, dropped) with the UTC minute, written as `[last check: … · … UTC]` at the end of the line; the other device takes that answer only when it was checked later than its own, so the Dashboard "wallet tests recorded" tile gives the same answer on both devices. "Undo" and "Forget remembered transfers" do not travel: do them on each device.

## Practise it

Before the pilot, practise the rollback once:

1. Launch readiness → **Incident practice run** → choose **Pilot transfers do not add up**. Walk through all seven stages with at least one other person and note any gaps as follow-ups.
2. On a test network, send one small test transfer from Crypto tools, then run the reconciliation and save the report. It should read **Balanced** once the transfer is confirmed and the balances are checked.
3. Optionally, keep a **Rollback record** in Launch readiness while you practise (choose *A practice*) so you know how long each step takes; Pilot go / no-go shows the finished practice.
4. Record the pilot / rollback step in Launch readiness with the date of the practice run and of the saved report.

## Before you approve the pilot

Launch readiness → **Pilot go / no-go** gathers everything above in one list: the steps your approval waits for, whether your pilot limits fit FYNX's ceiling and the Real-money sending limits, the pilot practice run, a confirmed transfer from FYNX, and anything overdue. **Copy approval** or **Download approval** gives a one-page written approval with a signature line (marked DRAFT until every check is finished). Sign it, keep it with the pilot records, then record "Give final written approval" as Passed with the date. The workspace never approves or switches anything on by itself.
