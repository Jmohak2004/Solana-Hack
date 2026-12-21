import React from "react";
import { ChevronDown, Wallet, RefreshCw, Plus, Menu } from "lucide-react";
import { PERSONAS } from "../lib/demo-data.js";
import { NETWORK_NAMES } from "../lib/config.js";
import { short } from "../lib/format.js";
export default function Header({
  ws,
  onConnect,
  onCreate,
  onMenu,
  onSettings,
}) {
  return (
    <header className="topbar">
      <div className="topbar-left">
        <button
          className="icon-button mobile-menu"
          onClick={onMenu}
          aria-label="Open navigation"
        >
          <Menu size={21} />
        </button>
        <span className="breadcrumb">
          Workspace <span>/</span> <strong>Protected payments</strong>
        </span>
      </div>
      <div className="topbar-actions">
        <button className="network-pill" onClick={onSettings}>
          <span className="live-dot" />
          {NETWORK_NAMES[ws.mode === "demo" ? "demo" : ws.config.network]}
          <ChevronDown size={14} />
        </button>
        {ws.mode === "demo" ? (
          <label className="persona-select">
            <span className="avatar small">
              {PERSONAS.find((p) => p.address === ws.persona)?.initials}
            </span>
            <select
              aria-label="Demo participant"
              value={ws.persona}
              onChange={(e) => ws.setPersona(e.target.value)}
            >
              {PERSONAS.map((p) => (
                <option key={p.address} value={p.address}>
                  {p.name}
                </option>
              ))}
            </select>
            <ChevronDown size={14} />
          </label>
        ) : (
          <button className="secondary-button wallet-btn" onClick={onConnect}>
            <Wallet size={17} />
            {ws.actor ? short(ws.actor) : "Connect wallet"}
          </button>
        )}
        <button
          className="icon-button refresh-btn"
          onClick={() => ws.refresh()}
          title="Refresh on-chain payments"
        >
          <RefreshCw size={17} />
        </button>
        <button className="primary-button top-create" onClick={onCreate}>
          <Plus size={18} /> New payment
        </button>
      </div>
    </header>
  );
}
