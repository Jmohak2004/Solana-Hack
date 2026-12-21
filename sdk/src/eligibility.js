export const TERMINAL = Object.freeze([
  "settled",
  "cancelled",
  "declined",
  "expired",
]);

export function availableActions(payment, actor, now) {
  if (!actor || TERMINAL.includes(payment.status)) return [];
  const sender = actor === payment.sender,
    receiver = actor === payment.receiver;
  if (payment.status === "funded") {
    if (now >= payment.acceptDeadline) return ["refundExpired"];
    return sender ? ["cancel"] : receiver ? ["accept", "decline"] : [];
  }
  if (payment.status === "accepted") {
    if (now >= payment.unlockAt)
      return sender ? ["release", "settle"] : ["settle"];
    return sender ? ["release", "cancel"] : receiver ? ["decline"] : [];
  }
  return [];
}

export function beneficiaryFor(action, payment) {
  return ["release", "settle"].includes(action)
    ? payment.receiver
    : payment.sender;
}

export function effectiveStatus(payment, now) {
  if (payment.status === "funded" && now >= payment.acceptDeadline)
    return "refundable";
  if (payment.status === "accepted" && now >= payment.unlockAt)
    return "claimable";
  return payment.status;
}
