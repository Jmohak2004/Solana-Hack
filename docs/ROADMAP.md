# Startup development plan

## Initial product hypothesis

Independent service businesses and marketplaces pay unfamiliar suppliers, freelancers and subcontractors. They need mutually visible payment terms and a predictable cutoff to reduce address errors, invoice substitution and abandoned transfers. The first product is a protected deposit workflow supporting classic SPL test tokens.

## Customer discovery

Interview 15–25 payment operators, agency owners and marketplace managers. Ask about their recent mistaken or disputed payment, current review procedure, authorization delays, recovery experience and willingness to add a protection phase. Do not lead with crypto or presumed demand. Identify whether separate buyers and merchants will accept a configurable review interval.

Pilot metrics: payment completion rate, acceptance time, proportion of early releases, eligible recovery rate, average value locked, abandoned requests, integration time and user-reported confidence. Measure legitimate transaction friction as well as recovery.

## Product phases

| Phase | Deliverable | Validation |
| --- | --- | --- |
| Existing | Native program, SDK, wallet dashboard, test-token demo, evidence and signed requests | Local-chain and browser tests |
| Devnet pilot | Reproducible deployment, public test program, controlled liquidity, merchant interviews | Transactions and signed requests with independent wallets |
| Integration | Idempotent merchant webhook relay, optional keeper, accounting exports, organisation policies | Partner workflow completed and measured |
| Security readiness | Independent audit, threat modelling, mint policies, deployment and monitoring | Audit findings remediated, operational drills |
| Commercial readiness | Pricing experiments, merchant onboarding, compliance review, distribution partners | Real willingness to pay and retention |

## Distribution hypothesis

Launch via a drop-in payment request API and wallet SDK; integrate with crypto-native invoicing, marketplace payouts, and cross-border payment platforms. Design partners should bring existing transaction flows to avoid relying on speculative token incentives. Evaluate the trade-off between the additional funding/acceptance instructions and the benefit of explicit recovery windows.

## Revenue hypothesis

The existing protocol has no application fee. Commercial extensions can offer hosting, request tracking, notification and reconciliation, while keeping settlement composable. Test subscription and per-settled-payment plans with real buyers. Gross volume and revenue examples in the pitch are hypothetical, and require demand, compliance and security validation.
