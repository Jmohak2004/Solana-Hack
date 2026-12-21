import React from "react";
import { effectiveStatus } from "@tandem/sdk";
export const STATUS_LABELS = {
  funded: "Awaiting acceptance",
  accepted: "In review",
  settled: "Settled",
  cancelled: "Cancelled",
  declined: "Declined",
  expired: "Refunded · expired",
  refundable: "Refund available",
  claimable: "Ready to settle",
};
export default function StatusBadge({ payment, now }) {
  const status = effectiveStatus(payment, now);
  return (
    <span className={`status-badge status-${status}`}>
      <span className="status-dot" />
      {STATUS_LABELS[status] ?? status}
    </span>
  );
}
