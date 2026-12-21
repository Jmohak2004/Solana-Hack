# Security model and deployment readiness

## Assets and trust boundaries

1. The sender's SPL tokens and SOL transaction fees are controlled by their wallet until a funded instruction succeeds.
2. Locked tokens are held in a canonical vault; the receipt PDA acts as signing authority for terminal transfers.
3. The Solana runtime serializes writable account access and rolls back failed transactions, including CPI transfers and receipt updates.
4. Wallet extensions control private keys and authorize transactions. Tandem does not take custody of user keys. The local CLI fixture creates throwaway test keypairs for developer testing only.
5. RPC responses are used for display, while the program checks roles, deadlines, account ownership and destination at execution time.

## Threats covered by implementation and tests

| Threat | Control |
| --- | --- |
| Unauthorized acceptance or release | Required signer compared to fixed receiver/sender |
| Destination substitution | SPL account owner and mint must match beneficiary and receipt |
| Fake vault or receipt | Program ownership, canonical PDA rederivation and stored bump |
| Wrong token program | Canonical classic SPL Token program ID checked |
| Premature refund or settlement | Validator clock and strict lifecycle transition guards |
| Double settlement | Terminal state prevents further transitions and vault is closed |
| Replay of funding nonce | Persistent receipt address cannot be reinitialized |
| Prefund a future PDA | Create path tops up, allocates and assigns system-owned zero-data accounts |
| Token dust | Whole vault swept to eligible beneficiary before closure |
| Integer overflow and precision | Checked timestamp arithmetic, u64 bound and BigInt amounts |
| Modified invoice | Canonical SHA-256 commitment verification |
| Modified signed request | Ed25519 signature and network/program/expiry binding |

## Explicit limitations

- The program has not undergone an independent audit. Validation on a local validator and host tests provides functional evidence, not assurance against every possible exploit.
- Classic SPL Token only. Token-2022 extensions and transfer fees are unsupported. A mint's freeze authority can freeze a vault or destination, preventing transfers until unfrozen.
- Merchant identity must be established independently. A valid signature proves key ownership, not the real-world identity behind a key. A malicious party may sign its own fraudulent invoice.
- The invoice hash establishes integrity of content voluntarily shared. It cannot prove goods arrived, services were performed, or a dispute is truthful.
- An accepted payment can be cancelled by the sender or declined by the recipient before the unlock time. The contract intentionally allows this; merchant delivery risk should be managed in the commercial terms.
- Terminal payments cannot be undone through Tandem. Users should carefully confirm the recipient before early release or the close of review.
- ATA creation and finalization need a fee payer and a transaction. Permissionless actions can be called by anyone, but a keeper or participant must actually submit them.
- Solana public account metadata and token transfers are visible. Avoid adding confidential data directly to title or description when sharing links or exported receipts. Low-entropy invoice contents can be guessed and hashed independently.
- Program upgrades remain a deployment-specific choice. A production launch requires a documented upgrade-authority policy. The local genesis-loaded demo program is immutable for the lifespan of that ledger.
- No platform fee, fiat custody, compliance workflow, payment dispute tribunal, automated keeper, production indexer or RPC redundancy is implemented.

## Before production

Obtain independent Rust/Solana audit and adversarial testing; design a key and upgrade-authority policy; verify mint/freeze assumptions; address relevant payments regulation with qualified counsel; build reliable indexing, monitoring, recovery alerting, and rate limiting; document consumer terms and merchant UX; run limited devnet pilots before any mainnet deployment.
