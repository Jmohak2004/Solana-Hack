import React, { useState } from "react";
import {
  decodeRequest,
  encodeRequest,
  signRequest,
  verifyRequest,
} from "@tandem/sdk";
import {
  Copy,
  ReceiptText,
  ShieldCheck,
  Link2,
  ArrowRight,
  Signature,
} from "lucide-react";
import { copyText } from "../lib/storage.js";
import { short } from "../lib/format.js";
export default function Requests({ ws, notify, onPay, onConnect }) {
  const [form, setForm] = useState({
    title: "",
    reference: "",
    description: "",
    amount: "",
    reviewSeconds: 86400,
  });
  const incoming = window.location.hash.startsWith("#request=")
    ? window.location.href
    : "";
  const [link, setLink] = useState(""),
    [input, setInput] = useState(incoming),
    [result, setResult] = useState(() => {
      try {
        return incoming
          ? verifyRequest(decodeRequest(incoming.split("#request=")[1]), ws.now)
          : null;
      } catch {
        return null;
      }
    }),
    [error, setError] = useState("");
  const update = (key, value) => setForm((p) => ({ ...p, [key]: value }));
  async function create(e) {
    e.preventDefault();
    setError("");
    try {
      if (ws.mode !== "live" || !ws.wallet?.signMessage)
        throw new Error(
          "Connect a wallet with message-signing support to generate signed requests",
        );
      if (!ws.mint || ws.decimals === null)
        throw new Error("Configure a token mint in Network settings first");
      const signed = await signRequest(
        {
          network: ws.config.network,
          program: ws.config.program,
          expiresAt: ws.now + 86400,
          reviewSeconds: form.reviewSeconds,
          invoice: {
            ...form,
            receiver: ws.actor,
            mint: ws.mint,
            decimals: ws.decimals,
          },
        },
        ws.wallet,
      );
      const url = new URL(window.location.href);
      url.search = "";
      url.hash = `request=${encodeRequest(signed)}`;
      setLink(url.toString());
      notify("Signed request ready to share");
    } catch (e) {
      setError(e.message);
    }
  }
  function inspect(e) {
    e.preventDefault();
    setError("");
    setResult(null);
    try {
      const raw = input.includes("#request=")
        ? input.split("#request=")[1]
        : input;
      const request = decodeRequest(raw.trim());
      const checked = verifyRequest(request, ws.now);
      setResult(checked);
      if (!checked.valid) setError(checked.reason);
    } catch (e) {
      setError(e.message);
    }
  }
  return (
    <div className="page">
      <div className="page-heading">
        <div>
          <h1>
            Payment requests<span className="heading-dot">.</span>
          </h1>
          <p>
            Share a signed invoice that binds the amount, recipient and
            settlement terms.
          </p>
        </div>
      </div>
      <div className="two-column">
        <section className="panel padded">
          <div className="panel-header flush">
            <div>
              <h2>Create a signed request</h2>
              <p>
                Recipient wallet signs the invoice. Requests expire after 24
                hours.
              </p>
            </div>
            <span className="metric-icon mint">
              <ReceiptText size={21} />
            </span>
          </div>
          {ws.mode === "demo" && (
            <div className="info-box">
              <Signature size={22} />
              <div>
                <strong>Wallet signing required</strong>
                <p>
                  Connect a test-network wallet to generate a cryptographically
                  signed request.
                </p>
                <button className="text-button" onClick={onConnect}>
                  Connect wallet <ArrowRight size={15} />
                </button>
              </div>
            </div>
          )}
          <form className="stack-form" onSubmit={create}>
            <label className="field">
              Invoice title
              <input
                required
                maxLength={120}
                value={form.title}
                onChange={(e) => update("title", e.target.value)}
                placeholder="Website design"
              />
            </label>
            <div className="form-grid">
              <label className="field">
                Amount
                <input
                  required
                  inputMode="decimal"
                  value={form.amount}
                  onChange={(e) => update("amount", e.target.value)}
                  placeholder="1000.00"
                />
              </label>
              <label className="field">
                Reference
                <input
                  maxLength={80}
                  value={form.reference}
                  onChange={(e) => update("reference", e.target.value)}
                  placeholder="INV-001"
                />
              </label>
            </div>
            <label className="field">
              Description
              <textarea
                rows={3}
                maxLength={2000}
                value={form.description}
                onChange={(e) => update("description", e.target.value)}
              />
            </label>
            <label className="field">
              Review window
              <select
                value={form.reviewSeconds}
                onChange={(e) =>
                  update("reviewSeconds", Number(e.target.value))
                }
              >
                <option value={3600}>1 hour</option>
                <option value={43200}>12 hours</option>
                <option value={86400}>24 hours</option>
                <option value={172800}>48 hours</option>
              </select>
            </label>
            <button className="primary-button" type="submit">
              <Signature size={18} /> Sign payment request
            </button>
          </form>
          {link && (
            <div className="generated-link">
              <label className="field">
                Shareable request link
                <input readOnly value={link} />
              </label>
              <button
                className="secondary-button"
                onClick={async () => {
                  try {
                    await copyText(link);
                    notify("Request link copied");
                  } catch {
                    notify("Clipboard unavailable");
                  }
                }}
              >
                <Copy size={16} /> Copy link
              </button>
            </div>
          )}
        </section>
        <section className="panel padded">
          <div className="panel-header flush">
            <div>
              <h2>Inspect a request</h2>
              <p>Verify the recipient’s signature before funding.</p>
            </div>
            <span className="metric-icon blue">
              <Link2 size={21} />
            </span>
          </div>
          <form className="stack-form" onSubmit={inspect}>
            <label className="field">
              Request link or encoded payload
              <textarea
                required
                rows={5}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Paste the payment request URL"
              />
            </label>
            <button type="submit" className="secondary-button">
              <ShieldCheck size={17} /> Verify request
            </button>
          </form>
          {result?.valid && (
            <div className="verify-result verified">
              <ShieldCheck size={37} />
              <h3>Signature valid</h3>
              <p>
                {result.request.invoice.title} · {result.request.invoice.amount}
              </p>
              <p>Recipient {short(result.request.invoice.receiver, 8)}</p>
              <button
                className="primary-button"
                onClick={() => onPay(result.request)}
              >
                Fund this request <ArrowRight size={16} />
              </button>
            </div>
          )}
          {error && (
            <p role="alert" className="error-text">
              {error}
            </p>
          )}
          <div className="info-box">
            <ShieldCheck size={21} />
            <div>
              <strong>Invoice substitution protection</strong>
              <p>
                Changing the recipient, amount, mint, review period or network
                invalidates the signed link.
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
