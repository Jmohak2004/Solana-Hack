# Verified product build — December 21, 2026

The following were executed against the build during development.

| Check | Observed result |
| --- | --- |
| `npm test` | 11 passed |
| `cargo test --locked --offline --manifest-path protocol/Cargo.toml` | 6 passed |
| `cargo build-sbf` (Agave 3.0.11, SBF Rust 1.84.1) | `tandem_protocol.so` compiled |
| `npm run test:chain` | All 17 reported validator checks passed |
| `npm run test:e2e` | 5 passed, optional validator test skipped by default |
| `npm run test:browser-chain` | 1 passed, actual browser funding and refund with test-only signer |
| `npm run demo:chain` | All three real local-validator payment scenarios completed |
| `npm run build` | Production bundle built |
| `npm run capture` | Desktop overview, receipt and mobile workspace captured |

## Observed actual local-validator transactions

Program `9s5t6y1kg9DH7wSWhSt5Nb98h9BKjn2q3jHe4BVMZCKh`, test mint `JiP9FNCh6BgEss8gdwhC5sS9hVfnv3BYY1spcet1sQV`.

| Scenario | Amount (test tokens) | Final state | Final transaction signature |
| --- | ---: | --- | --- |
| Website deposit | 30 | Settled | `2adwKCKELvzsBw5eBqyA92SGsbdMBUhe89uDC4TWD2jfnpruCPrs4pWx6PQNmqofvnhhVzUb7XuAojbsdCBhRc2` |
| Wrong invoice | 20 | Cancelled | `oDppog4ih7c3LnbPxQcux7rmDE7X74h3CrKLNWykkFypG1S8Ddqq62qwc72DoLmNLGU4LzSoaq9n9V1WRMp6kFH` |
| Unanswered request | 10 | Expired/refunded | `2BxXdwq7PMq8fk7Q6uzR1qwyYtDTCXXMr93iFsx7nrVdr3mG8GZgdnqrRVGj2kaFbDo9TeZpLmVTnfbKR1jvrvwb` |

The final sender balance was 70 test tokens and the recipient held 30, conserving the 100-token initial balance. The local receipts were preserved after vault closure. These signatures belong to a private ephemeral validator, so they are reproducible through the scripts rather than through a public explorer. No external deployment is implied.

## Actual browser captures

- [Desktop overview](screenshots/overview.png)
- [Payment receipt](screenshots/receipt.png)
- [Mobile workspace](screenshots/mobile.png)
