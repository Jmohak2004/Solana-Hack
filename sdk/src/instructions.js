import {
  PublicKey,
  SystemProgram,
  TransactionInstruction,
} from "@solana/web3.js";
import {
  TOKEN_PROGRAM_ID,
  getAssociatedTokenAddressSync,
} from "@solana/spl-token";
import { paymentAddress, vaultAddress } from "./addresses.js";
import { encodeFund, encodeAction } from "./codec.js";
import { DEFAULT_PROGRAM_ID } from "./constants.js";

const meta = (pubkey, isWritable = false, isSigner = false) => ({
  pubkey: new PublicKey(pubkey),
  isWritable,
  isSigner,
});

export function fundInstruction({
  sender,
  receiver,
  mint,
  source,
  terms,
  programId = DEFAULT_PROGRAM_ID,
}) {
  const payer = new PublicKey(sender),
    asset = new PublicKey(mint),
    program = new PublicKey(programId);
  const [payment] = paymentAddress(payer, terms.nonce, program);
  const [vault] = vaultAddress(payment, program);
  const tokenSource = source
    ? new PublicKey(source)
    : getAssociatedTokenAddressSync(asset, payer);
  const instruction = new TransactionInstruction({
    programId: program,
    data: encodeFund(terms),
    keys: [
      meta(payer, true, true),
      meta(receiver),
      meta(payment, true),
      meta(vault, true),
      meta(asset),
      meta(tokenSource, true),
      meta(TOKEN_PROGRAM_ID),
      meta(SystemProgram.programId),
    ],
  });
  return { instruction, payment, vault };
}

export function actionInstruction({
  action,
  actor,
  payment,
  destination,
  programId = DEFAULT_PROGRAM_ID,
}) {
  const program = new PublicKey(programId),
    address = new PublicKey(payment.address),
    asset = new PublicKey(payment.mint);
  const keys = [meta(actor, false, true), meta(address, true)];
  if (action !== "accept") {
    const [vault] = vaultAddress(address, program);
    const beneficiary = new PublicKey(
      ["settle", "release"].includes(action)
        ? payment.receiver
        : payment.sender,
    );
    const target = destination
      ? new PublicKey(destination)
      : getAssociatedTokenAddressSync(asset, beneficiary, true);
    keys.push(
      meta(vault, true),
      meta(asset),
      meta(target, true),
      meta(payment.sender, true),
      meta(TOKEN_PROGRAM_ID),
    );
  }
  return new TransactionInstruction({
    programId: program,
    keys,
    data: encodeAction(action),
  });
}
