# Hackathon demo runbook

## Four-minute walkthrough

| Time | Action |
| --- | --- |
| 0:00–0:30 | Present the payment mistake and invoice substitution problem. Cite the FBI figures in the pitch. |
| 0:30–1:00 | Open the dashboard. Explain protected balance, settled volume and recovered funds. |
| 1:00–1:45 | Create a demo payment to Studio North. Enter the title and amount, review the terms and fund. Switch the top-right participant to Studio North. Open the receipt, accept, and show the on-chain-style review timeline. |
| 1:45–2:15 | Switch back to Alex Morgan, cancel the payment, and show the terminal receipt and recovered balance. |
| 2:15–2:45 | Demo lab, advance by two days, open December supplier order, recover the funds. |
| 2:45–3:10 | Verify evidence for Brand identity & design. Change its amount in the invoice JSON. Show the mismatch. |
| 3:10–4:00 | Switch to terminal and show real validator evidence: `npm run demo:chain`. Explain the program-controlled vault, exact beneficiary, permissionless finalization and tested failure cases. |

The default app is unmistakably labelled as a demo. The demo clock is local. The real-chain demo uses validator time and actual test SPL transfers. Do not present simulated balances as real transactions.

## Browser demo

```bash
npm ci
npm run dev
```

The default seed contains accepted, funded, settled, cancelled and expired receipts. Use **Demo lab → Reset demo** to restore the initial state. A new payment can use a one-minute review window for a fast walkthrough. The time machine can fast-forward it.

![Payment receipt](screenshots/receipt.png)

![Mobile workspace](screenshots/mobile.png)

## Actual program demo

```bash
npm run program:build
scripts/local-validator.sh
```

In another terminal:

```bash
npm run demo:chain
npm run test:chain
```

The first script outputs real local transaction signatures for funding, acceptance, settlement, cancellation and expiry. The second asserts actual token-account balances, vault closure, fixed destinations and state transitions. It also attempts unauthorized acceptance and release, premature settlement/refund, late acceptance, duplicate payment creation, duplicate settlement and destination substitution. A rent-exempt prefunding attempt is supported; token dust is swept so it cannot strand the vault.

The local test validator stores temporary test data in `.ledger/`. To launch a fresh chain without deleting it, set a different `TANDEM_LEDGER` path. No real tokens are used.

## Test commands

| Command | Coverage |
| --- | --- |
| `npm test` | 11 JavaScript tests for exact amounts, addresses, wire layout, signatures, hash verification and sandbox balance invariants |
| `cargo test --locked --manifest-path protocol/Cargo.toml` | 6 Rust tests for receipt layout, instruction validation, deadlines, roles and terminal receipts |
| `npm run program:build` | Native SBF program binary |
| `npm run test:chain` | Real local validator transfers and adversarial instruction tests |
| `npm run test:e2e` | Five Chromium scenarios: payment creation, acceptance, cancellation, expiry refund, evidence tampering, signed request verification and mobile navigation |
| `npm run test:browser-chain` | Real browser wallet flow through a test-only signer and a local validator |
| `npm run capture` | Regenerate product screenshots |
| `npm run build` | Production frontend bundle |

## Judge Q&A

**Can the recipient settle without the payer?** Yes, after the accepted review window. Any fee-paying transaction signer can initiate settlement to the immutable receiver.

**Can a sender reverse a settled transfer?** No. The receipt is terminal and the vault is closed. Review is the deliberate protection phase.

**What if the seller delivers before review ends?** They accept cancellation risk according to the payment terms. The recommended commercial flow is to release goods or irreversible services after settlement or early release.

**Can a malicious worker redirect funds?** The token account's owner and mint must match the beneficiary and mint recorded in the receipt. Integration tests attempt redirection and verify rejection.

**Is the invoice public?** The hash and payment metadata are public. Invoice details are exchanged privately between participants, unless they voluntarily share a signed request link or export.
