import React, { useState } from "react";
import {
  ArrowRight,
  ShieldCheck,
  Clock3,
  CheckCircle2,
  AlertCircle,
  LockKeyhole,
} from "lucide-react";
import { PublicKey } from "@solana/web3.js";
import { parseAmount } from "@tandem/sdk";
import { PERSONAS } from "../lib/demo-data.js";
import { duration, short } from "../lib/format.js";
import Modal from "./Modal.jsx";

export default function PaymentForm({ ws, onClose, onCreated, prefill }) {
  const verified = prefill?.verified ?? false;
  const request = prefill?.request;
  const [form, setForm] = useState({
    title: request?.invoice.title ?? "",
    reference: request?.invoice.reference ?? "",
    description: request?.invoice.description ?? "",
    receiver: request?.invoice.receiver ?? "",
    mint: request?.invoice.mint ?? ws.mint,
    amount: request?.invoice.amount ?? "",
    reviewSeconds: request?.reviewSeconds ?? 86400,
    acceptanceSeconds: 86400,
  });
  const [stage, setStage] = useState(0);
  const [error, setError] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const update = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));
  function review(e) {
    e.preventDefault();
    setError("");
    try {
      if (!ws.actor)
        throw new Error("Connect a wallet before funding a payment");
      if (new PublicKey(form.receiver).toBase58() === ws.actor)
        throw new Error("Recipient must differ from your wallet");
      new PublicKey(form.mint);
      if (!form.title.trim()) throw new Error("Add a payment title");
      if (ws.decimals !== null && form.mint === ws.mint)
        parseAmount(form.amount, ws.decimals);
      else if (!/^\d+(\.\d+)?$/.test(form.amount) || Number(form.amount) <= 0)
        throw new Error("Enter a positive payment amount");
      if (verified && request.expiresAt <= ws.now)
        throw new Error("The signed payment request has expired");
      setStage(1);
    } catch (e) {
      setError(e.message);
    }
  }
  async function submit() {
    setError("");
    try {
      const address = await ws.fund({
        ...form,
        acceptDeadline: Math.min(
          ws.now + form.acceptanceSeconds,
          request?.expiresAt ?? Infinity,
        ),
      });
      onCreated(address);
    } catch (e) {
      setError(e.message);
    }
  }
  return (
    <Modal
      title={stage === 0 ? "Create protected payment" : "Review and fund"}
      description={
        stage === 0
          ? "Lock funds against clear terms and a recipient."
          : "Confirm where the tokens will go and when."
      }
      onClose={() => {
        if (!ws.busy) onClose();
      }}
      wide
    >
      <div className="modal-body">
        <div className="step-indicator">
          <span className="current">
            1 <b>Payment details</b>
          </span>
          <i />
          <span className={stage ? "current" : ""}>
            2 <b>Review & fund</b>
          </span>
        </div>
        {verified && (
          <div className="info-box success">
            <CheckCircle2 size={21} />
            <div>
              <strong>Recipient signature verified</strong>
              <p>
                Amount, recipient, token and terms are bound to the signed
                request.
              </p>
            </div>
          </div>
        )}
        {stage === 0 ? (
          <form className="form-grid" onSubmit={review}>
            <label className="field span-two">
              Payment title
              <input
                required
                maxLength={120}
                value={form.title}
                disabled={verified}
                onChange={(e) => update("title", e.target.value)}
                placeholder="e.g. Design project deposit"
              />
            </label>
            <label className="field span-two">
              Recipient wallet
              {ws.mode === "demo" && !verified ? (
                <select
                  required
                  value={form.receiver}
                  onChange={(e) => update("receiver", e.target.value)}
                >
                  <option value="">Choose demo participant</option>
                  {PERSONAS.filter((p) => p.address !== ws.actor).map((p) => (
                    <option key={p.address} value={p.address}>
                      {p.name} · {short(p.address)}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  required
                  value={form.receiver}
                  disabled={verified}
                  onChange={(e) => update("receiver", e.target.value)}
                  placeholder="Solana public key"
                />
              )}
            </label>
            <label className="field">
              Amount
              <input
                required
                inputMode="decimal"
                value={form.amount}
                disabled={verified}
                onChange={(e) => update("amount", e.target.value)}
                placeholder="0.00"
              />
            </label>
            <label className="field">
              Invoice reference
              <input
                maxLength={80}
                value={form.reference}
                disabled={verified}
                onChange={(e) => update("reference", e.target.value)}
                placeholder="INV-001"
              />
            </label>
            {ws.mode === "live" && (
              <label className="field span-two">
                Token mint
                <input
                  required
                  value={form.mint}
                  disabled={verified}
                  onChange={(e) => update("mint", e.target.value)}
                  placeholder="SPL token mint address"
                />
              </label>
            )}
            <label className="field span-two">
              Terms / description
              <textarea
                rows={3}
                maxLength={2000}
                value={form.description}
                disabled={verified}
                onChange={(e) => update("description", e.target.value)}
                placeholder="Describe what this payment covers"
              />
            </label>
            <label className="field">
              Acceptance deadline
              <select
                value={form.acceptanceSeconds}
                onChange={(e) =>
                  update("acceptanceSeconds", Number(e.target.value))
                }
              >
                <option value={3600}>1 hour</option>
                <option value={86400}>24 hours</option>
                <option value={172800}>48 hours</option>
                <option value={604800}>7 days</option>
              </select>
            </label>
            <label className="field">
              Review window
              <select
                value={form.reviewSeconds}
                disabled={verified}
                onChange={(e) =>
                  update("reviewSeconds", Number(e.target.value))
                }
              >
                <option value={60}>1 minute</option>
                <option value={3600}>1 hour</option>
                <option value={43200}>12 hours</option>
                <option value={86400}>24 hours</option>
                <option value={172800}>48 hours</option>
                <option value={604800}>7 days</option>
                {![60, 3600, 43200, 86400, 172800, 604800].includes(
                  form.reviewSeconds,
                ) && (
                  <option value={form.reviewSeconds}>
                    {duration(form.reviewSeconds)}
                  </option>
                )}
              </select>
            </label>
            <div className="info-box span-two">
              <ShieldCheck size={23} />
              <div>
                <strong>Your tokens remain protected</strong>
                <p>
                  Until acceptance and the review window close, you can cancel.
                  If the recipient never accepts, the full payment is
                  refundable.
                </p>
              </div>
            </div>
            {error && (
              <p role="alert" className="error-text span-two">
                {error}
              </p>
            )}
            <div className="modal-actions span-two">
              <button
                type="button"
                className="secondary-button"
                onClick={onClose}
              >
                Cancel
              </button>
              <button className="primary-button" type="submit">
                Review payment <ArrowRight size={17} />
              </button>
            </div>
          </form>
        ) : (
          <>
            <div className="review-summary">
              <div>
                <span>Payment amount</span>
                <strong>
                  {form.amount}{" "}
                  {ws.mode === "demo" ? "demo USD" : short(form.mint, 4)}
                </strong>
              </div>
              <div>
                <span>Recipient</span>
                <b>{short(form.receiver, 10)}</b>
              </div>
              <div>
                <span>Acceptance deadline</span>
                <b>
                  {duration(
                    Math.min(
                      form.acceptanceSeconds,
                      (request?.expiresAt ?? Infinity) - ws.now,
                    ),
                  )}
                </b>
              </div>
              <div>
                <span>Review after acceptance</span>
                <b>{duration(form.reviewSeconds)}</b>
              </div>
              <div>
                <span>Settlement</span>
                <b>Recipient after review / early release</b>
              </div>
            </div>
            <div className="info-box warning">
              <AlertCircle size={22} />
              <div>
                <strong>Check the recipient carefully</strong>
                <p>
                  Once the review window closes or you release early, the
                  payment is final.
                </p>
              </div>
            </div>
            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={confirmed}
                onChange={(e) => setConfirmed(e.target.checked)}
              />{" "}
              I checked the recipient, amount, and settlement terms.
            </label>
            {error && (
              <p className="error-text" role="alert">
                {error}
              </p>
            )}
            <div className="modal-actions">
              <button
                className="secondary-button"
                disabled={ws.busy}
                onClick={() => setStage(0)}
              >
                Back
              </button>
              <button
                className="primary-button"
                disabled={!confirmed || ws.busy}
                onClick={submit}
              >
                <LockKeyhole size={17} />
                {ws.busy ? "Funding…" : "Fund protected payment"}
              </button>
            </div>
          </>
        )}
      </div>
    </Modal>
  );
}
