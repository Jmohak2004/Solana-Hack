import React from "react";
import {
  Clock3,
  RotateCcw,
  ArrowRight,
  ShieldCheck,
  AlertTriangle,
  TimerReset,
  CheckCircle2,
  FlaskConical,
  UsersRound,
} from "lucide-react";
import { PERSONAS } from "../lib/demo-data.js";
export default function Lab({ ws, navigate, onSelect, onCreate, notify }) {
  const scenarios = [
    {
      title: "The legitimate invoice",
      description:
        "Studio North accepts a 2,400 demo USD payment. Review the terms, then release or settle after the review window.",
      icon: CheckCircle2,
      tone: "mint",
      target: "INV-2026-041",
    },
    {
      title: "Wrong recipient or invoice",
      description:
        "Open an active payment and cancel before settlement. The full principal is returned to the payer.",
      icon: AlertTriangle,
      tone: "amber",
      target: "PO-1082",
    },
    {
      title: "Recipient never responds",
      description:
        "Fast-forward past an acceptance deadline, then recover the unpaid invoice directly to the original payer.",
      icon: TimerReset,
      tone: "violet",
      target: "PO-1082",
    },
  ];
  async function reset() {
    await ws.resetDemo();
    ws.setMode("demo");
    notify("Demo restored to its original state");
  }
  function open(s) {
    ws.setMode("demo");
    const payment = ws.payments.find((p) => p.invoice?.reference === s.target);
    if (payment && ws.mode === "demo") onSelect(payment.address);
    else navigate("payments");
  }
  return (
    <div className="page">
      <div className="page-heading">
        <div>
          <div className="eyebrow">
            <FlaskConical size={15} /> INTERACTIVE SANDBOX
          </div>
          <h1>
            Demo lab<span className="heading-dot">.</span>
          </h1>
          <p>
            Explore normal settlement and recovery paths using fictional
            balances.
          </p>
        </div>
        <button className="secondary-button" onClick={reset}>
          <RotateCcw size={17} /> Reset demo
        </button>
      </div>
      {ws.mode !== "demo" && (
        <div className="info-box">
          <FlaskConical size={22} />
          <div>
            <strong>Sandbox controls are isolated</strong>
            <p>
              Switch to demo mode to manipulate the sample clock and
              participants.
            </p>
          </div>
          <button
            className="secondary-button"
            onClick={() => ws.setMode("demo")}
          >
            Open demo
          </button>
        </div>
      )}
      <div className="scenario-grid">
        {scenarios.map((s) => (
          <article className="panel scenario-card" key={s.title}>
            <span className={`metric-icon ${s.tone}`}>
              <s.icon size={26} />
            </span>
            <h2>{s.title}</h2>
            <p>{s.description}</p>
            <button className="text-button" onClick={() => open(s)}>
              Open scenario <ArrowRight size={17} />
            </button>
          </article>
        ))}
      </div>
      <div className="two-column">
        <section className="panel padded">
          <div className="panel-header flush">
            <div>
              <h2>Time machine</h2>
              <p>Advance the demo clock to test the deadline logic.</p>
            </div>
            <Clock3 size={24} />
          </div>
          <div className="clock-display">
            {new Date(ws.now * 1000).toLocaleString()}
          </div>
          <div className="clock-controls">
            {[
              [60, "+1 min"],
              [3600, "+1 hour"],
              [86400, "+1 day"],
              [172800, "+2 days"],
            ].map(([seconds, label]) => (
              <button
                key={seconds}
                className="secondary-button"
                disabled={ws.mode !== "demo"}
                onClick={() => {
                  ws.advance(seconds);
                  notify(`Demo clock advanced ${label}`);
                }}
              >
                {label}
              </button>
            ))}
          </div>
          <p className="quiet-note">
            The actual Solana program uses the validator clock.
          </p>
        </section>
        <section className="panel padded">
          <div className="panel-header flush">
            <div>
              <h2>Switch participant</h2>
              <p>See the same payment from different wallets.</p>
            </div>
            <UsersRound size={23} />
          </div>
          <div className="participant-list">
            {PERSONAS.map((p) => (
              <button
                className={`participant ${ws.persona === p.address ? "chosen" : ""}`}
                key={p.address}
                disabled={ws.mode !== "demo"}
                onClick={() => ws.setPersona(p.address)}
              >
                <span className={`avatar ${p.color}`}>{p.initials}</span>
                <div>
                  <strong>{p.name}</strong>
                  <small>{p.address.slice(0, 12)}…</small>
                </div>
                {ws.persona === p.address && <CheckCircle2 size={19} />}
              </button>
            ))}
          </div>
        </section>
      </div>
      <section className="panel padded lab-bottom">
        <div>
          <h2>Build your own scenario</h2>
          <p>
            Create a fresh simulated payment, switch to the recipient and test
            the review window.
          </p>
        </div>
        <button
          className="primary-button"
          onClick={() => {
            ws.setMode("demo");
            onCreate();
          }}
        >
          Create payment <ArrowRight size={17} />
        </button>
      </section>
    </div>
  );
}
