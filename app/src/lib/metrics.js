import { effectiveStatus } from "@tandem/sdk";

export function summarize(payments, actor, mint, now) {
  const selected = payments.filter((p) => p.mint === mint);
  const locked = selected.filter((p) =>
    ["funded", "accepted"].includes(p.status),
  );
  const settled = selected.filter((p) => p.status === "settled");
  const recovered = selected.filter(
    (p) =>
      p.sender === actor &&
      ["cancelled", "declined", "expired"].includes(p.status),
  );
  const sum = (list) =>
    list.reduce((total, p) => total + BigInt(p.amount), 0n).toString();
  return {
    locked: sum(locked),
    settled: sum(settled),
    recovered: sum(recovered),
    activeCount: locked.length,
    needsAttention: locked.filter(
      (p) =>
        ["refundable", "claimable"].includes(effectiveStatus(p, now)) ||
        (p.status === "funded" && p.receiver === actor),
    ).length,
    settledCount: settled.length,
  };
}
