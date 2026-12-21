import {
  Connection,
  Keypair,
  LAMPORTS_PER_SOL,
  PublicKey,
  sendAndConfirmTransaction,
} from "@solana/web3.js";
import {
  createMint,
  getOrCreateAssociatedTokenAccount,
  mintTo,
  getAccount,
} from "@solana/spl-token";
import { DEFAULT_PROGRAM_ID, TandemClient } from "@tandem/sdk";

export const RPC = process.env.TANDEM_RPC ?? "http://127.0.0.1:8899";
export const PROGRAM = new PublicKey(
  process.env.TANDEM_PROGRAM_ID ?? DEFAULT_PROGRAM_ID,
);
export async function fixture() {
  const connection = new Connection(RPC, "confirmed");
  const program = await connection.getAccountInfo(PROGRAM);
  if (!program?.executable)
    throw new Error(
      `Program ${PROGRAM} is not deployed on ${RPC}. Run scripts/local-validator.sh first.`,
    );
  const sender = Keypair.generate(),
    receiver = Keypair.generate(),
    outsider = Keypair.generate();
  for (const key of [sender, receiver, outsider]) {
    const signature = await connection.requestAirdrop(
      key.publicKey,
      3 * LAMPORTS_PER_SOL,
    );
    await connection.confirmTransaction(signature, "confirmed");
  }
  const mint = await createMint(connection, sender, sender.publicKey, null, 6);
  const [source, target, foreign] = await Promise.all(
    [sender, receiver, outsider].map((key) =>
      getOrCreateAssociatedTokenAccount(
        connection,
        sender,
        mint,
        key.publicKey,
      ),
    ),
  );
  await mintTo(connection, sender, mint, source.address, sender, 100_000_000n);
  const client = new TandemClient(connection, PROGRAM);
  const balance = async (account) =>
    (await getAccount(connection, account.address ?? account)).amount;
  const send = async (tx, signer) =>
    sendAndConfirmTransaction(connection, tx, [signer], {
      commitment: "confirmed",
    });
  const action = async (name, key, payment) =>
    send(client.action(name, key.publicKey, payment), key);
  return {
    connection,
    sender,
    receiver,
    outsider,
    mint,
    source,
    target,
    foreign,
    client,
    balance,
    send,
    action,
  };
}

export async function chainTime(connection) {
  for (let retry = 0; retry < 10; retry++) {
    const time = await connection.getBlockTime(
      await connection.getSlot("confirmed"),
    );
    if (time !== null) return time;
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error("Validator clock unavailable");
}

export async function waitUntil(connection, timestamp) {
  const start = Date.now();
  while ((await chainTime(connection)) < timestamp) {
    if (Date.now() - start > 35_000)
      throw new Error("Timed out waiting for validator clock");
    await new Promise((resolve) => setTimeout(resolve, 400));
  }
}
