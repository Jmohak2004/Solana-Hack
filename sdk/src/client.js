import { PublicKey, Transaction } from "@solana/web3.js";
import {
  createAssociatedTokenAccountIdempotentInstruction,
  getAssociatedTokenAddressSync,
  getMint,
} from "@solana/spl-token";
import { Buffer } from "buffer";
import bs58 from "bs58";
import { DEFAULT_PROGRAM_ID, MAGIC, PAYMENT_SIZE } from "./constants.js";
import { decodePayment } from "./codec.js";
import { fundInstruction, actionInstruction } from "./instructions.js";
import { beneficiaryFor } from "./eligibility.js";

export class TandemClient {
  constructor(connection, programId = DEFAULT_PROGRAM_ID) {
    this.connection = connection;
    this.programId = new PublicKey(programId);
  }

  async payment(address) {
    const key = new PublicKey(address);
    const account = await this.connection.getAccountInfo(key, "confirmed");
    if (!account || !account.owner.equals(this.programId))
      throw new Error("Payment account was not found on this network");
    return decodePayment(account.data, key);
  }

  async paymentsFor(wallet) {
    const key = new PublicKey(wallet).toBase58();
    const base = [
      { dataSize: PAYMENT_SIZE },
      { memcmp: { offset: 0, bytes: bs58.encode(Buffer.from(MAGIC)) } },
    ];
    const lists = await Promise.all(
      [12, 44].map((offset) =>
        this.connection.getProgramAccounts(this.programId, {
          commitment: "confirmed",
          filters: [...base, { memcmp: { offset, bytes: key } }],
        }),
      ),
    );
    const unique = new Map(
      lists
        .flat()
        .map(({ pubkey, account }) => [
          pubkey.toBase58(),
          decodePayment(account.data, pubkey),
        ]),
    );
    return [...unique.values()].sort((a, b) => b.createdAt - a.createdAt);
  }

  async tokenDecimals(mint) {
    return (await getMint(this.connection, new PublicKey(mint))).decimals;
  }

  funding(args) {
    const result = fundInstruction({ ...args, programId: this.programId });
    return {
      transaction: new Transaction().add(result.instruction),
      payment: result.payment,
      vault: result.vault,
    };
  }

  action(action, actor, payment) {
    const transaction = new Transaction();
    if (action !== "accept") {
      const owner = new PublicKey(beneficiaryFor(action, payment)),
        mint = new PublicKey(payment.mint);
      const destination = getAssociatedTokenAddressSync(mint, owner, true);
      transaction.add(
        createAssociatedTokenAccountIdempotentInstruction(
          new PublicKey(actor),
          destination,
          owner,
          mint,
        ),
      );
      transaction.add(
        actionInstruction({
          action,
          actor,
          payment,
          destination,
          programId: this.programId,
        }),
      );
    } else
      transaction.add(
        actionInstruction({
          action,
          actor,
          payment,
          programId: this.programId,
        }),
      );
    return transaction;
  }

  async send(transaction, wallet) {
    const lifetime = await this.connection.getLatestBlockhash("confirmed");
    transaction.feePayer = new PublicKey(wallet.publicKey);
    transaction.recentBlockhash = lifetime.blockhash;
    const signed = await wallet.signTransaction(transaction);
    const signature = await this.connection.sendRawTransaction(
      signed.serialize(),
      { skipPreflight: false, preflightCommitment: "confirmed" },
    );
    const confirmation = await this.connection.confirmTransaction(
      { signature, ...lifetime },
      "confirmed",
    );
    if (confirmation.value.err)
      throw new Error(
        `Transaction failed: ${JSON.stringify(confirmation.value.err)}`,
      );
    return signature;
  }
}
