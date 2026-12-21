import React from "react";
import {
  Check,
  Clock3,
  LockKeyhole,
  CircleDollarSign,
  RotateCcw,
} from "lucide-react";
import { datetime, duration } from "../lib/format.js";
export default function Timeline({ payment, now }) {
  const terminal = ["settled", "cancelled", "declined", "expired"].includes(
    payment.status,
  );
  const refunded = terminal && payment.status !== "settled";
  const steps = [
    {
      title: "Funds locked",
      detail: datetime(payment.createdAt),
      complete: true,
      icon: LockKeyhole,
    },
    {
      title: "Recipient accepts",
      detail: payment.acceptedAt
        ? datetime(payment.acceptedAt)
        : `Accept by ${datetime(payment.acceptDeadline)}`,
      complete: !!payment.acceptedAt,
      icon: Check,
    },
    {
      title: "Review period",
      detail: payment.unlockAt
        ? now >= payment.unlockAt
          ? "Review ended"
          : `${duration(payment.unlockAt - now)} remaining`
        : `Starts upon acceptance · ${duration(payment.reviewSeconds)}`,
      complete: !!payment.unlockAt && now >= payment.unlockAt,
      icon: Clock3,
    },
    {
      title: refunded ? "Funds returned" : "Settlement",
      detail: terminal
        ? datetime(payment.finalizedAt)
        : "Release early or settle after review",
      complete: terminal,
      icon: refunded ? RotateCcw : CircleDollarSign,
    },
  ];
  return (
    <ol className="timeline">
      {steps.map(({ title, detail, complete, icon: Icon }, i) => (
        <li
          className={complete ? "complete" : terminal ? "inactive" : "pending"}
          key={title}
        >
          <span className="timeline-node">
            <Icon size={17} />
          </span>
          <div>
            <strong>{title}</strong>
            <p>{detail}</p>
          </div>
          {i === 0 && <span className="timeline-label">ON-CHAIN</span>}
        </li>
      ))}
    </ol>
  );
}
