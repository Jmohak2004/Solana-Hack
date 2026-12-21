import React from "react";
import {
  ArrowRight,
  ArrowUpRight,
  ShieldCheck,
  Wallet,
  RotateCcw,
  CircleCheck,
  LockKeyhole,
  Check,
  Clock3,
  Plus,
  Sparkles,
} from "lucide-react";
import { summarize } from "../lib/metrics.js";
import { money, personName, short } from "../lib/format.js";
import MetricCard from "../components/MetricCard.jsx";
import PaymentTable from "../components/PaymentTable.jsx";

export default function Overview({
  ws,
  navigate,
  onCreate,
  onSelect,
  onConnect,
}) {
  const metrics = summarize(ws.payments, ws.actor, ws.mint, ws.now);
  const symbol =
    ws.mode === "demo" ? "demo USD" : ws.mint ? short(ws.mint, 4) : "tokens";
  const show = (value) =>
    ws.decimals === null ? "—" : money(value, ws.decimals, "").trim();
  const name =
    ws.mode === "demo" ? personName(ws.actor, "demo").split(" ")[0] : "there";
  const cards = [
    [
      "Protected balance",
      metrics.locked,
      `${metrics.activeCount} active payment${metrics.activeCount === 1 ? "" : "s"}`,
      LockKeyhole,
      "mint",
    ],
    [
      "Settled volume",
      metrics.settled,
      `${metrics.settledCount} completed payments`,
      CircleCheck,
      "blue",
    ],
    [
      "Recovered funds",
      metrics.recovered,
      "Returned to your wallet",
      RotateCcw,
      "amber",
    ],
    [
      "Available balance",
      ws.balance,
      ws.mode === "demo" ? "Demo token wallet" : "Selected token account",
      Wallet,
      "violet",
    ],
  ];
  return (
    <div className="page overview">
      <div className="page-heading">
        <div>
          <div className="eyebrow">
            <span className="live-dot" />{" "}
            {ws.mode === "demo" ? "DEMO WORKSPACE" : "SOLANA WORKSPACE"}
          </div>
          <h1>
            Good to see you, {name}
            <span className="heading-dot">.</span>
          </h1>
          <p>Manage payments with built-in acceptance, review and recovery.</p>
        </div>
        <button className="secondary-button" onClick={() => navigate("guide")}>
          <ShieldCheck size={17} /> How protection works
        </button>
      </div>
      <section className="hero">
        <div className="hero-content">
          <span className="hero-kicker">
            <ShieldCheck size={17} /> PROTECTED SETTLEMENT
          </span>
          <h2>
            Make the payment.
            <br />
            Keep the peace of mind.
          </h2>
          <p>
            Tokens stay in a smart-contract vault while both sides confirm the
            terms. Settle with confidence or recover eligible funds.
          </p>
          <div className="hero-actions">
            <button
              className="light-button"
              onClick={ws.mode === "live" && !ws.actor ? onConnect : onCreate}
            >
              {ws.mode === "live" && !ws.actor
                ? "Connect wallet"
                : "Create protected payment"}{" "}
              <ArrowRight size={17} />
            </button>
            <button className="hero-link" onClick={() => navigate("lab")}>
              Try a scenario <ArrowUpRight size={15} />
            </button>
          </div>
        </div>
        <div
          className="hero-visual"
          aria-label="Payment flow: funded, accepted, settled"
        >
          <div className="orbit orbit-one" />
          <div className="orbit orbit-two" />
          <div className="orbit orbit-three" />
          <div className="float-card float-fund">
            <span className="float-icon">
              <LockKeyhole size={20} />
            </span>
            <div>
              <small>Payment funded</small>
              <strong>2,400.00</strong>
            </div>
            <span className="float-check">
              <Check size={14} />
            </span>
          </div>
          <div className="hero-shield">
            <ShieldCheck size={64} strokeWidth={1.5} />
            <span>VAULT</span>
          </div>
          <div className="float-card float-review">
            <span className="float-icon amber">
              <Clock3 size={19} />
            </span>
            <div>
              <small>Review window</small>
              <strong>Protection active</strong>
            </div>
          </div>
          <div className="float-card float-settle">
            <span className="float-icon mint">
              <CircleCheck size={19} />
            </span>
            <div>
              <small>Settlement</small>
              <strong>Recipient verified</strong>
            </div>
          </div>
        </div>
      </section>
      <div className="section-title">
        <h2>Payment overview</h2>
        <span>
          {symbol} ·{" "}
          {ws.mode === "demo" ? "Simulated balances" : "On-chain balances"}
        </span>
      </div>
      <div className="metrics-grid">
        {cards.map(([label, value, caption, Icon, tone]) => (
          <MetricCard
            key={label}
            label={label}
            value={value === null ? "—" : show(value)}
            unit={symbol}
            caption={caption}
            icon={Icon}
            tone={tone}
          />
        ))}
      </div>
      <div className="attention-strip">
        <span className="attention-icon">
          <Sparkles size={19} />
        </span>
        <div>
          <strong>
            {metrics.needsAttention
              ? `${metrics.needsAttention} payment${metrics.needsAttention === 1 ? " needs" : "s need"} your attention`
              : "You’re up to date"}
          </strong>
          <span>
            {metrics.needsAttention
              ? "Review pending acceptance and available settlement or refunds."
              : "Your active payments remain governed by their terms."}
          </span>
        </div>
        <button className="text-button" onClick={() => navigate("payments")}>
          Review payments <ArrowRight size={15} />
        </button>
      </div>
      <PaymentTable
        payments={ws.payments}
        actor={ws.actor}
        now={ws.now}
        mode={ws.mode}
        compact
        onSelect={onSelect}
        onAll={() => navigate("payments")}
      />
      <div className="page-footer">
        Tandem Protocol <span>•</span> Solana-powered protected payments{" "}
        <span>•</span>{" "}
        {ws.mode === "demo" ? "Interactive simulator" : "Test network"}
      </div>
    </div>
  );
}
