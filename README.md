# Tandem — protected payments on Solana

**Make the payment. Keep the peace of mind.**

Tandem is a payment protection protocol and wallet application for invoices, deposits, creator services and first-time business payments. A sender locks tokens, the recipient explicitly accepts the terms, and a configurable review period provides time to detect mistakes before final settlement. Expired unaccepted payments can be recovered by either party or an automation worker without redirecting the funds.

[Product pitch](docs/PITCH.md) · [Live demo guide](docs/DEMO.md) · [Protocol specification](docs/PROTOCOL.md) · [Security model](docs/SECURITY.md) · [Startup roadmap](docs/ROADMAP.md)

![Tandem dashboard](docs/screenshots/overview.png)

## Why this matters

Payment fraud is a real cross-border problem. FBI IC3 recorded approximately $3.05 billion in reported business email compromise losses in 2025 and approximately $503 million in reported non-payment/non-delivery losses. Those figures include many payment methods and are evidence of the underlying problem, independent of the potential addressable market for Tandem. [FBI 2025 Internet Crime Report, p. 8](https://www.ic3.gov/AnnualReport/Reports/2025_IC3Report.pdf#page=8)

Solana is increasingly used for merchant acceptance, invoicing, international transfers and stablecoin settlement. Its programmable account model lets Tandem enforce payment terms directly in a native program, while transactions remain fast enough for an interactive wallet experience. [Solana payment developer documentation](https://solana.com/developers/docs/payments)

## What you can build with Tandem

- **Protected payment:** lock classic SPL tokens in a program-controlled per-payment vault with an acceptance deadline and review duration.
- **Signed invoice requests:** a recipient signs the invoice, token mint, amount, expiry, review period and network context. The payer verifies the signature before funding.
- **Time-bounded cancellation:** the sender may cancel while the relevant window is open. A recipient may decline, returning the funds.
- **Permissionless recovery and settlement:** anyone can trigger eligible finalization, while fixed beneficiaries prevent fund redirection.
- **Verifiable receipts:** a persistent account records the sender, recipient, mint, amount, invoice hash, timestamps and final status. The vault closes after payout and its rent returns to the original sender.
- **Wallet dashboard:** create payments, filter receipts, inspect signed requests, verify evidence, export JSON and configure a local or devnet connection.
- **Interactive demo lab:** switch fictional counterparties and advance time to experience success, mistaken payments and expired requests without wallets or real tokens.
- **Composable SDK:** deterministic PDA derivation, exact-precision token amounts, instruction builders, receipt decoding, signed request helpers and RPC discovery.

## Start the app

Requires Node.js 20+ and npm.

```bash
git clone https://github.com/Jmohak2004/Solana-Hack.git
cd Solana-Hack
npm ci
npm run dev
```

Open the URL printed by Vite (normally `http://127.0.0.1:5173`). The default interactive demo needs no wallet, validator, faucet or external API. Balances are fictional and stored locally. Use **Demo lab** to reset or manipulate its clock and switch participants.

```bash
npm run build         # production web bundle in app/dist
npm test              # SDK, cryptography, state and balance tests
npm run test:e2e       # browser end-to-end flows (after npx playwright install chromium)
```

## Run real Solana transactions locally

Install an Agave/Solana CLI with `cargo build-sbf`, `solana-test-validator`, and Rust. The program was built using Solana CLI 3.0.11 with SBF platform-tools v1.51, Rust 1.84.1. The lockfile pins MSRV-compatible dependencies.

In terminal 1:

```bash
npm run program:build
scripts/local-validator.sh
```

The validator loads `protocol/target/deploy/tandem_protocol.so` at this public demo address:

```text
9s5t6y1kg9DH7wSWhSt5Nb98h9BKjn2q3jHe4BVMZCKh
```

A fresh ledger loads the program at genesis. If a ledger exists from another deployment, use a new path, e.g. `TANDEM_LEDGER=.local/ledger-v2 scripts/local-validator.sh`.

In terminal 2:

```bash
npm run test:chain     # actual SPL balance changes and adversarial instructions
npm run test:browser-chain # optional real browser wallet flow using a test-only signer
npm run demo:chain     # actual funding, settlement and refund transaction signatures
cargo test --locked --manifest-path protocol/Cargo.toml
```

The chain harness creates throwaway keypairs and a classic SPL test mint. Local airdrops are used entirely on the isolated validator.

For front-end wallet interaction, run `npm run setup:local` once to provision local test-wallet fixtures and a mint. The fixture writes private local-test keypairs to the gitignored `.local/` directory with restricted file permissions. Choose a compatible wallet that supports localnet, import the **local test** wallet using its supported procedure, then open **Network settings** and enter the printed RPC URL, program ID and mint. Validate the connection, connect the wallet and use the payment workspace. Wallet extensions differ in their support for custom networks and key import formats; terminal tests require no browser extension.

### Devnet deployment

Generate your own program keypair, fund the devnet deployer with devnet SOL, and deploy the built binary. Supply an existing classic SPL test mint or create one on devnet. The default address is for the genesis-loaded local demonstration; the generated deployment address will differ.

```bash
mkdir -p .local
solana-keygen new --outfile .local/devnet-program.json
solana program deploy --url devnet --program-id .local/devnet-program.json protocol/target/deploy/tandem_protocol.so
solana-keygen pubkey .local/devnet-program.json
```

Configure **Network settings** with the resulting devnet address, a devnet RPC URL and a classic SPL devnet mint. Deployment and wallet funding depend on having devnet SOL. The repository contains no deployed mainnet program or production credentials.

## Payment lifecycle

```mermaid
stateDiagram-v2
  [*] --> Funded: Lock SPL tokens
  Funded --> Accepted: Recipient accepts before deadline
  Funded --> Cancelled: Sender cancels before deadline
  Funded --> Declined: Recipient declines before deadline
  Funded --> Expired: Anyone refunds after deadline
  Accepted --> Cancelled: Sender cancels before unlock
  Accepted --> Declined: Recipient declines before unlock
  Accepted --> Settled: Sender releases or anyone settles at unlock
  Settled --> [*]
  Cancelled --> [*]
  Declined --> [*]
  Expired --> [*]
```

The status machine is enforced in Rust with `Clock::get()` and canonical program-derived addresses. All terminal actions transfer the entire vault balance to the authorized token account, close the SPL vault, return its rent to the original sender, and preserve the receipt. On-chain expiry/review cutoffs are exclusive for acceptance/cancellation and inclusive for refund/settlement.

## Architecture

```text
React payment workspace      Merchant / wallet integration
          │                              │
          └────────── @tandem/sdk ──────┘
                      │ wallet-signed transaction
                      ▼
             Native Solana program
                 ┌──────────┐
                 │ Receipt  │ ← invoice hash, roles, clock, amount
                 │ PDA      │
                 └────┬─────┘
                      │ PDA authority
                 ┌────▼─────┐
                 │ SPL vault│ ──→ fixed receiver or original sender
                 └──────────┘
```

| Directory | Purpose |
| --- | --- |
| `protocol/` | Native Rust program and lifecycle tests |
| `sdk/` | JavaScript SDK and wire-format helpers |
| `app/` | React/Vite wallet and demo application |
| `scripts/` | Local validator setup and transaction integration tests |
| `tests/` | SDK and sandbox behavior tests |
| `e2e/` | Chromium browser flows |
| `docs/` | Pitch, demo script, specification and security model |

## Verification

The verification suite covers exact integer amounts, canonical PDAs, strict instruction and receipt layout, signatures, invoice tampering, clock boundaries, role restrictions, destination substitution, duplicate funding, repeated settlement, pre-funded PDAs, token dust, receipt persistence, mobile layout, and actual token conservation. See [demo guide](docs/DEMO.md) for the recorded test commands and expected outcomes.

## Scope

Tandem's current product is a functional test-network MVP. It uses the classic SPL Token program, holds funds until explicit transaction-driven finalization, and publishes receipts on-chain. Invoice material is kept by the parties and its hash is committed. Wallet signatures authenticate a public key; real-world merchant identity and delivery still require independent trust. Eligible sender cancellation is intentional, so merchants should deliver only according to the terms they accept. There is no dispute court, automatic transaction scheduler, production monitoring or independent security audit. Mainnet use requires a formal audit, key-management and upgrade policy, payment compliance assessment, user research, and a deployment/security review.

## License

Apache-2.0. See [LICENSE](LICENSE).
