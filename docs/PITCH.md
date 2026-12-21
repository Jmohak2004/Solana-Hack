# Tandem | pitch narrative

## 1. The opening

You receive an invoice for a design project or supplier order and send a stablecoin payment. A moment later you discover the destination is wrong, the invoice was substituted, or the recipient has disappeared. The speed that makes stablecoin payments attractive also makes a completed transfer difficult to recover.

**Tandem gives payments an acceptance and recovery phase before final settlement.**

## 2. The problem

- The FBI's 2025 IC3 report attributes roughly $3.05B of reported losses to business email compromise and $503M to non-payment/non-delivery. These are broad reported crime categories, and only a subset could benefit from protected payment rails. [FBI report](https://www.ic3.gov/AnnualReport/Reports/2025_IC3Report.pdf#page=8)
- The FTC reports $3.5B in 2025 imposter-scam losses, illustrating the broader trust problem. [FTC, June 2026](https://www.ftc.gov/news-events/news/press-releases/2026/06/ftc-data-show-people-reported-losing-3-point-5-billion-imposter-scams-2025)
- New vendors, freelancers and cross-border merchants need a way to agree on the payment before the transfer becomes final.

## 3. The product

A recipient creates a signed payment request. The payer verifies the signed terms and funds a vault. Recipient acceptance starts the review period. The payer can release early; otherwise permissionless settlement becomes eligible at the published unlock time. When a payment is mistaken or unaccepted, eligible cancellation, decline or expiry restores the tokens to their original sender.

Show the dashboard, receipt timeline, signed request verifier and evidence integrity check. Explain that the program ensures the beneficiary and deadline, while the actual invoice and goods are verified by the parties.

## 4. The live demonstration

1. Open the $2,400 Studio North payment. Explain its review window and fixed recipient.
2. Create a new payment, switch to the recipient, accept it, switch back and cancel. Show the returned balance.
3. Advance the demo clock two days, recover the unanswered supplier payment, and show its final receipt.
4. Alter an invoice amount in the evidence verifier. The commitment mismatch is immediate.
5. Run the chain demonstration on a validator. Show the real transaction signatures and SPL balance conservation.

## 5. Why Solana

PDAs provide a program-controlled authority over a vault without a private signing key for the vault itself. Native instruction batching makes token deposits and receipt creation atomic, and the Solana clock makes deadline enforcement deterministic. Stablecoin transfers are already an ecosystem use case. [Solana PDAs](https://solana.com/developers/docs/core/pda) · [Solana payments](https://solana.com/developers/docs/payments)

## 6. Initial wedge

Start with independent studios, small agencies and digital service marketplaces paying a new vendor. The first narrow use case is deposits that require the recipient's confirmation and a short review period. Sellers can establish terms and retain an auditable receipt, while buyers can recover unaccepted or mistaken transfers in the time allowed by the program.

## 7. Differentiation

Ordinary SPL transfers settle immediately. Escrow and delivery-versus-payment systems use other settlement conditions, including asset exchanges. Tandem combines a recipient-signed invoice context, explicit acceptance, a visible cooling-off window, permissionless finalization and locally verifiable invoice commitments in a single reusable payment workflow. The protocol and app currently implement this combination. No claim is made that every individual mechanism is novel.

## 8. Business model hypotheses

Offer a free developer SDK and monetise a merchant product via optional invoicing, accounting exports, hosted webhook delivery, configurable organisation workflows, and transaction orchestration. Test a modest per-successful-payment orchestration charge against a subscription tier. The present protocol charges no platform fee; validators still charge transaction fees and account rent.

Hypothetical example: 500 merchants each processing $8,000 per month gives $4M monthly volume. At a hypothetical 0.25% service fee, gross monthly platform revenue would be $10,000 before costs. This is a model for customer discovery, with no claimed customers, realised fees or projections.

## 9. Evidence today

- Native SBF program compiles and runs on a local validator.
- Actual SPL vault deposits, settlement, cancellation, decline and expired refunds pass integration tests.
- SDK, invoice signatures, demo invariants, Rust boundary tests, and Chromium product flows are covered by repeatable tests.
- Signed request links and receipt exports are implemented in the product.

## 10. Next milestones

Run discovery interviews with payment teams and independent merchants, obtain an independent program audit, deploy to devnet with reproducible transaction demonstrations, test integrations with design partners, and design a production deployment and monitoring strategy. Funding would support protocol/security engineering and distribution, contingent on validation.

## 30-second version

Tandem is protected payments for Solana. Instead of an irreversible transfer in one click, parties agree to a signed invoice, lock the tokens, accept the payment, and have a visible review interval before settlement. If the recipient never accepts or the sender spots a mistake in time, the funds return directly to the original sender. We built and tested the native Solana vault, SDK, wallet dashboard, cryptographic evidence verification and full interactive demo. Our initial customers are marketplaces and service businesses paying unfamiliar counterparties.
