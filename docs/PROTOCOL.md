# Protocol version 1

## Account model

- Payment address: `find_program_address([b"payment-v1", sender, nonce], program_id)`.
- Vault address: `find_program_address([b"vault-v1", payment_address], program_id)`.
- The 16-byte nonce is chosen by the sender. The canonical bumps are recorded and checked.
- The vault is a classic SPL Token account with the receipt PDA as its token authority. The payment receipt is a program-owned account.
- Payment receipt remains after finalization. Vault rent is returned to the sender. Receipt rent remains locked as the cost of persistent receipt storage.

### Account wire format

All integers use little-endian encoding. Public keys and nonce/hash fields use raw bytes. Size: 212 bytes.

| Offset | Bytes | Field |
| ---: | ---: | --- |
| 0 | 8 | ASCII `TANDEM01` |
| 8 | 1 | Payment bump |
| 9 | 1 | Vault bump |
| 10 | 1 | Status (1 funded, 2 accepted, 3 settled, 4 cancelled, 5 declined, 6 expired) |
| 11 | 1 | Reserved zero |
| 12 | 32 | Sender |
| 44 | 32 | Recipient |
| 76 | 32 | Token mint |
| 108 | 16 | Nonce |
| 124 | 32 | SHA-256 evidence |
| 156 | 8 | Principal (u64 base units) |
| 164 | 8 | Created timestamp |
| 172 | 8 | Acceptance deadline |
| 180 | 8 | Review seconds |
| 188 | 8 | Accepted timestamp, initially zero |
| 196 | 8 | Unlock timestamp, initially zero |
| 204 | 8 | Finalization timestamp, initially zero |

Timestamps and review seconds are signed i64 values. The program permits 1 second to 7 days of review and acceptance deadlines up to 30 days after funding. Amount must be positive; nonce and commitment must be nonzero. Sender and recipient must differ.

## Instructions

The first byte is the tag. Fund is exactly 73 bytes with tag, nonce (16), hash (32), amount (u64), deadline (i64), review (i64). Remaining actions are tag-only. Unknown and trailing bytes are rejected. Signer and writable accounts are validated by runtime and program constraints.

| Tag | Instruction | Authorized actor | Accounts after actor |
| ---: | --- | --- | --- |
| 0 | Fund | Sender | receiver, receipt, vault, mint, sender token account, SPL token program, system program |
| 1 | Accept | Recipient before deadline | receipt |
| 2 | Cancel | Sender before deadline/unlock | receipt, vault, mint, sender token account, sender, SPL token program |
| 3 | Decline | Recipient before deadline/unlock | same as refund |
| 4 | Release | Sender after acceptance | receipt, vault, mint, recipient token account, sender, SPL token program |
| 5 | Settle | Any signer after unlock | same as release |
| 6 | RefundExpired | Any signer at/after unaccepted deadline | same as refund |

The SDK optionally creates a missing associated token account using an idempotent ATA instruction paid by the actor. CPI transfer uses `TransferChecked`, passing the mint's real decimal count. The destination wallet owner and mint are independently verified on-chain. The vault balance must be at least the committed principal; additional unsolicited tokens follow the terminal beneficiary so dust cannot block closure.

## Signed requests and evidence

The SDK builds a canonical JSON invoice with fixed field order: version, title, reference, description, receiver, mint, decimals and amount in base units. Input is normalized, with trimmed text, canonical public keys and exact integer amounts. SHA-256 of UTF-8 canonical JSON is committed. The original display-form invoice remains with the parties.

A signed request has version, network, program, expiry, review period and normalized invoice with human decimal amount. The message is UTF-8 `Tandem payment request v1\n` followed by the canonical request JSON. The recipient signs using Ed25519. The link is base64url JSON with a base64url signature. The SDK checks real signature validity and expiry. Wallet UI checks the configured network and program against the signed request before applying locked invoice fields. Acceptance on-chain always requires the designated recipient signature independently of the off-chain request.

## SDK example

```js
import { Connection } from '@solana/web3.js';
import { TandemClient, randomNonce, hashInvoice, parseAmount } from '@tandem/sdk';
import { Buffer } from 'buffer';

const client = new TandemClient(new Connection(rpcUrl), programId);
const decimals = await client.tokenDecimals(mint);
const invoice = { title: 'Design deposit', reference: 'INV-1', description: 'Approved terms', receiver: receiverAddress, mint, decimals, amount: '100.50' };
const hash = await hashInvoice(invoice);
const { transaction, payment } = client.funding({
  sender: wallet.publicKey, receiver: receiverAddress, mint,
  terms: {
    nonce: randomNonce(), evidence: Buffer.from(hash, 'hex'),
    amount: parseAmount(invoice.amount, decimals),
    acceptDeadline: Math.floor(Date.now() / 1000) + 86400,
    reviewSeconds: 3600,
  },
});
const signature = await client.send(transaction, wallet);
const receipt = await client.payment(payment);
console.log(signature, receipt);
```

`wallet` supplies the public key and `signTransaction` implementation. No vault keypair exists. The client verifies transaction confirmation and surfaces failures.
