import React, { useState } from "react";
import { availableActions, effectiveStatus } from "@tandem/sdk";
import {
  ArrowUpRight,
  Copy,
  Download,
  ShieldCheck,
  AlertTriangle,
  Clock3,
  Check,
  ExternalLink,
} from "lucide-react";
import {
  datetime,
  duration,
  money,
  personName,
  short,
  tokenLabel,
} from "../lib/format.js";
import { copyText, downloadJson } from "../lib/storage.js";
import { explorerLink } from "../lib/config.js";
import Modal from "./Modal.jsx";
import StatusBadge from "./StatusBadge.jsx";
import Timeline from "./Timeline.jsx";

const actionInfo = {
  accept: [
    "Accept payment",
    "Accept the payment terms and start the review window.",
  ],
  cancel: ["Cancel & refund", "Return the locked funds to the sender."],
  decline: ["Decline payment", "Decline the terms and return the funds."],
  release: [
    "Release now",
    "Immediately settle to the recipient. This is final.",
  ],
  settle: [
    "Settle payment",
    "Transfer the locked tokens to the designated recipient.",
  ],
  refundExpired: [
    "Recover funds",
    "Return an unaccepted, expired payment to the sender.",
  ],
};
export default function PaymentDetail({ payment, ws, onClose, notify }) {
  const [action, setAction] = useState(null),
    [error, setError] = useState("");
  if (!payment)
    return (
      <Modal title="Payment receipt" onClose={onClose}>
        <div className="empty">
          <p>Loading or receipt unavailable in this workspace.</p>
        </div>
      </Modal>
    );
  const available = availableActions(payment, ws.actor, ws.now),
    status = effectiveStatus(payment, ws.now);
  const link = explorerLink(payment.address, ws.config.network);
  async function run() {
    setError("");
    try {
      const signature = await ws.action(payment, action);
      notify(
        signature
          ? `Confirmed on Solana: ${short(signature, 8)}`
          : `${actionInfo[action][0]} completed in demo`,
      );
      setAction(null);
    } catch (e) {
      setError(e.message);
    }
  }
  const copy = async (value) => {
    try {
      await copyText(value);
      notify("Copied to clipboard");
    } catch {
      notify("Clipboard unavailable");
    }
  };
  return (
    <Modal
      title="Payment receipt"
      description={payment.invoice?.reference || short(payment.address, 9)}
      onClose={() => {
        if (!ws.busy) onClose();
      }}
      wide
    >
      <div className="modal-body">
        <div className="receipt-hero">
          <div>
            <StatusBadge payment={payment} now={ws.now} />
            <h2>{payment.invoice?.title || "Protected payment"}</h2>
            <p>
              {personName(payment.sender, ws.mode)} <ArrowUpRight size={15} />{" "}
              {personName(payment.receiver, ws.mode)}
            </p>
          </div>
          <div className="receipt-amount">
            {money(payment.amount, payment.decimals, tokenLabel(payment))}
          </div>
        </div>
        {["refundable", "claimable"].includes(status) && (
          <div className="info-box success">
            <Check size={19} />
            <div>
              <strong>
                {status === "refundable"
                  ? "Refund is available"
                  : "Review completed"}
              </strong>
              <p>
                {status === "refundable"
                  ? "Any participant can trigger the refund to the original sender."
                  : "Anyone can settle this payment to its designated recipient."}
              </p>
            </div>
          </div>
        )}
        <h3 className="subheading">Payment journey</h3>
        <Timeline payment={payment} now={ws.now} />
        <div className="receipt-fields">
          <div>
            <span>Sender</span>
            <button className="copy-link" onClick={() => copy(payment.sender)}>
              {short(payment.sender, 9)} <Copy size={13} />
            </button>
          </div>
          <div>
            <span>Recipient</span>
            <button
              className="copy-link"
              onClick={() => copy(payment.receiver)}
            >
              {short(payment.receiver, 9)} <Copy size={13} />
            </button>
          </div>
          <div>
            <span>Acceptance deadline</span>
            <b>{datetime(payment.acceptDeadline)}</b>
          </div>
          <div>
            <span>Review window</span>
            <b>{duration(payment.reviewSeconds)}</b>
          </div>
          <div className="span-two">
            <span>Evidence SHA-256</span>
            <button
              className="copy-link hash"
              onClick={() => copy(payment.evidence)}
            >
              {payment.evidence} <Copy size={13} />
            </button>
          </div>
          {payment.invoice?.description && (
            <div className="span-two">
              <span>Payment terms</span>
              <p>{payment.invoice.description}</p>
            </div>
          )}
        </div>
        <div className="receipt-tools">
          <button
            className="secondary-button"
            onClick={() =>
              downloadJson(`tandem-${short(payment.address, 8)}.json`, payment)
            }
          >
            <Download size={16} /> Export receipt
          </button>
          <button
            className="secondary-button"
            onClick={() => copy(payment.address)}
          >
            <Copy size={16} /> Copy address
          </button>
          {ws.mode === "live" && link && (
            <a
              className="secondary-button"
              href={link}
              target="_blank"
              rel="noreferrer"
            >
              Explorer <ExternalLink size={15} />
            </a>
          )}
        </div>
        {ws.mode === "demo" && (
          <div className="info-box">
            <ShieldCheck size={20} />
            <div>
              <strong>Demo receipt</strong>
              <p>
                Simulated token movements. In wallet mode, receipts are read
                from Solana program accounts.
              </p>
            </div>
          </div>
        )}
        {action ? (
          <div className="confirm-box">
            <div>
              <AlertTriangle size={20} />
              <strong>{actionInfo[action][0]}</strong>
            </div>
            <p>{actionInfo[action][1]}</p>
            <div className="modal-actions">
              <button
                className="secondary-button"
                disabled={ws.busy}
                onClick={() => setAction(null)}
              >
                Back
              </button>
              <button
                className="primary-button"
                disabled={ws.busy}
                onClick={run}
              >
                {ws.busy ? "Processing…" : "Confirm action"}
              </button>
            </div>
          </div>
        ) : available.length ? (
          <div className="modal-actions actions-wrap">
            {available.map((a) => (
              <button
                key={a}
                className={
                  ["cancel", "decline"].includes(a)
                    ? "secondary-button danger-text"
                    : "primary-button"
                }
                onClick={() => setAction(a)}
              >
                {actionInfo[a][0]}
              </button>
            ))}
          </div>
        ) : (
          <p className="quiet-note">
            <Clock3 size={15} />{" "}
            {["settled", "cancelled", "declined", "expired"].includes(
              payment.status,
            )
              ? "This receipt is finalized."
              : "No actions are available for your role at this time."}
          </p>
        )}
        {error && (
          <p className="error-text" role="alert">
            {error}
          </p>
        )}
      </div>
    </Modal>
  );
}
