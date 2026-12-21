import React, { useState } from "react";
import { hashInvoice, verifyInvoice } from "@tandem/sdk";
import {
  ScanLine,
  CheckCircle2,
  AlertTriangle,
  FileJson,
  ShieldCheck,
} from "lucide-react";
import { short } from "../lib/format.js";
export default function Verify({ ws, notify }) {
  const [selected, setSelected] = useState(""),
    [text, setText] = useState(""),
    [expected, setExpected] = useState(""),
    [result, setResult] = useState(null),
    [error, setError] = useState("");
  const payment = ws.payments.find((p) => p.address === selected);
  function select(address) {
    const p = ws.payments.find((x) => x.address === address);
    setSelected(address);
    setExpected(p?.evidence ?? "");
    setText(p?.invoice ? JSON.stringify(p.invoice, null, 2) : "");
    setResult(null);
    setError("");
  }
  async function check(e) {
    e.preventDefault();
    setError("");
    setResult(null);
    try {
      const invoice = JSON.parse(text);
      const actual = await hashInvoice(invoice);
      const matches = await verifyInvoice(invoice, expected);
      setResult({ actual, matches });
      if (matches && payment && ws.mode === "live") {
        await ws.attachEvidence(payment, invoice);
        notify("Verified invoice attached to receipt");
      }
    } catch (e) {
      setError(e.message);
    }
  }
  return (
    <div className="page">
      <div className="page-heading">
        <div>
          <h1>
            Verify evidence<span className="heading-dot">.</span>
          </h1>
          <p>
            Check whether invoice terms match the cryptographic commitment in a
            payment receipt.
          </p>
        </div>
      </div>
      <div className="two-column">
        <section className="panel padded">
          <div className="panel-header flush">
            <div>
              <h2>Evidence verifier</h2>
              <p>Choose a receipt or enter a SHA-256 commitment.</p>
            </div>
            <span className="metric-icon mint">
              <ScanLine size={22} />
            </span>
          </div>
          <form className="stack-form" onSubmit={check}>
            <label className="field">
              Payment receipt
              <select value={selected} onChange={(e) => select(e.target.value)}>
                <option value="">Verify a custom commitment</option>
                {ws.payments.map((p) => (
                  <option key={p.address} value={p.address}>
                    {p.invoice?.title || short(p.address, 7)}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              Expected hash
              <input
                value={expected}
                required
                pattern="[0-9a-fA-F]{64}"
                onChange={(e) => {
                  setExpected(e.target.value);
                  setSelected("");
                }}
                placeholder="64-character SHA-256 digest"
              />
            </label>
            <label className="field">
              Invoice JSON
              <textarea
                className="code-input"
                rows={12}
                required
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder={
                  '{\n  "title": "Design deposit",\n  "reference": "INV-001",\n  "description": "Agreed work",\n  "receiver": "...",\n  "mint": "...",\n  "decimals": 6,\n  "amount": "100"\n}'
                }
              />
            </label>
            <button className="primary-button" type="submit">
              <ScanLine size={17} /> Verify commitment
            </button>
            {error && (
              <p className="error-text" role="alert">
                {error}
              </p>
            )}
          </form>
        </section>
        <section className="panel padded">
          <div className="panel-header flush">
            <div>
              <h2>Verification result</h2>
              <p>Canonical invoice hash compared to the expected commitment.</p>
            </div>
          </div>
          {result ? (
            <div
              className={`verify-result ${result.matches ? "verified" : "mismatch"}`}
            >
              {result.matches ? (
                <CheckCircle2 size={47} />
              ) : (
                <AlertTriangle size={47} />
              )}
              <h3>
                {result.matches ? "Evidence matches" : "Evidence has changed"}
              </h3>
              <p>
                {result.matches
                  ? "The provided terms match the committed invoice."
                  : "The evidence differs from the original commitment. Check the amount, recipient and terms."}
              </p>
              <code>{result.actual}</code>
            </div>
          ) : (
            <div className="empty">
              <FileJson size={44} />
              <h3>Ready to verify</h3>
              <p>Submit an invoice and commitment to check its integrity.</p>
            </div>
          )}
          <div className="info-box">
            <ShieldCheck size={24} />
            <div>
              <strong>Private by design</strong>
              <p>
                The program stores the hash. The invoice content stays with the
                parties who exchange it. Matching a hash confirms integrity,
                while the parties remain responsible for verifying delivery.
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
