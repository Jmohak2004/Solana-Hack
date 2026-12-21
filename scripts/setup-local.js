import { mkdir, writeFile } from "node:fs/promises";
import { fixture, RPC } from "./chain-fixture.js";

const url = new URL(RPC);
if (!["127.0.0.1", "localhost", "[::1]"].includes(url.hostname))
  throw new Error("This wallet fixture is for a local validator only");
const f = await fixture();
await mkdir(".local", { recursive: true, mode: 0o700 });
await Promise.all(
  [
    ["sender", f.sender],
    ["receiver", f.receiver],
    ["operator", f.outsider],
  ].map(([name, key]) =>
    writeFile(`.local/${name}.json`, JSON.stringify([...key.secretKey]), {
      mode: 0o600,
      flag: "wx",
    }),
  ),
);
const config = {
  network: "localnet",
  rpc: RPC,
  program: f.client.programId.toBase58(),
  mint: f.mint.toBase58(),
};
await writeFile(".local/network.json", JSON.stringify(config, null, 2), {
  mode: 0o600,
  flag: "wx",
});
console.log(
  "Local test wallet fixtures are in .local/ (gitignored). Use a fresh directory if files already exist.",
);
console.log(JSON.stringify(config, null, 2));
console.log(
  `Sender: ${f.sender.publicKey.toBase58()}\nRecipient: ${f.receiver.publicKey.toBase58()}\nSender holds 100 test tokens; both wallets hold test SOL.`,
);
