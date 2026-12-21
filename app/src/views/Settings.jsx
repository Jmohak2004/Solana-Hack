import React, { useState } from "react";
import { Connection, PublicKey } from "@solana/web3.js";
import { getMint } from "@solana/spl-token";
import {
  Settings2,
  Wallet,
  FlaskConical,
  CheckCircle2,
  Globe2,
} from "lucide-react";
import {
  DEFAULT_CONFIG,
  RPC_URLS,
  validateNetwork,
  verifyNetwork,
} from "../lib/config.js";
export default function Settings({ ws, notify, onConnect }) {
  const [draft, setDraft] = useState(ws.config),
    [test, setTest] = useState(""),
    [error, setError] = useState("");
  const update = (k, v) => setDraft((p) => ({ ...p, [k]: v }));
  async function validate(e) {
    e.preventDefault();
    setError("");
    setTest("Checking RPC…");
    try {
      validateNetwork(draft);
      const program = new PublicKey(draft.program);
      const connection = new Connection(draft.rpc, "confirmed");
      await verifyNetwork(connection, draft.network);
      const version = await connection.getVersion();
      const info = await connection.getAccountInfo(program);
      if (!info?.executable)
        throw new Error(
          "Program is not deployed or executable on this endpoint",
        );
      if (draft.mint) await getMint(connection, new PublicKey(draft.mint));
      ws.setConfig(draft);
      setTest(`Connected · Solana ${version["solana-core"]}`);
      notify("Network verified and saved");
    } catch (e) {
      setTest("");
      setError(e.message);
    }
  }
  return (
    <div className="page">
      <div className="page-heading">
        <div>
          <h1>
            Network settings<span className="heading-dot">.</span>
          </h1>
          <p>
            Choose the interactive simulator or connect Tandem to a deployed
            test-network program.
          </p>
        </div>
      </div>
      <div className="two-column">
        <section className="panel padded">
          <h2>Environment</h2>
          <div className="environment-card">
            <span className="metric-icon mint">
              <FlaskConical size={24} />
            </span>
            <div>
              <h3>Interactive demo</h3>
              <p>
                Explore payments with fictional wallets, balances and a
                controllable clock.
              </p>
            </div>
            <button
              className={
                ws.mode === "demo" ? "selected-mode" : "secondary-button"
              }
              onClick={() => ws.setMode("demo")}
            >
              {ws.mode === "demo" ? "Active" : "Use demo"}
            </button>
          </div>
          <div className="environment-card">
            <span className="metric-icon violet">
              <Wallet size={24} />
            </span>
            <div>
              <h3>Wallet mode</h3>
              <p>
                Transact using a connected wallet and your configured Solana
                test network.
              </p>
            </div>
            <button
              className={
                ws.mode === "live" ? "selected-mode" : "secondary-button"
              }
              onClick={() => {
                ws.setMode("live");
                if (!ws.wallet) onConnect();
              }}
            >
              {ws.mode === "live" ? "Active" : "Connect"}
            </button>
          </div>
          <div className="info-box">
            <Globe2 size={23} />
            <div>
              <strong>Test network only</strong>
              <p>
                Deploy the program on a local validator or devnet and configure
                a classic SPL test mint.
              </p>
            </div>
          </div>
        </section>
        <section className="panel padded">
          <div className="panel-header flush">
            <div>
              <h2>Solana program connection</h2>
              <p>Validate an endpoint, deployed program and optional mint.</p>
            </div>
            <Settings2 size={22} />
          </div>
          <form className="stack-form" onSubmit={validate}>
            <label className="field">
              Network
              <select
                value={draft.network}
                onChange={(e) =>
                  setDraft((p) => ({
                    ...p,
                    network: e.target.value,
                    rpc: RPC_URLS[e.target.value],
                  }))
                }
              >
                <option value="localnet">Local validator</option>
                <option value="devnet">Solana devnet</option>
              </select>
            </label>
            <label className="field">
              RPC URL
              <input
                required
                value={draft.rpc}
                onChange={(e) => update("rpc", e.target.value)}
              />
            </label>
            <label className="field">
              Tandem program address
              <input
                required
                value={draft.program}
                onChange={(e) => update("program", e.target.value)}
              />
            </label>
            <label className="field">
              Classic SPL token mint
              <input
                value={draft.mint}
                onChange={(e) => update("mint", e.target.value)}
                placeholder="Mint address from deployment"
              />
            </label>
            <div className="heading-actions">
              <button
                type="button"
                className="secondary-button"
                onClick={() => setDraft(DEFAULT_CONFIG)}
              >
                Defaults
              </button>
              <button className="primary-button" type="submit">
                Validate & save
              </button>
            </div>
          </form>
          {test && (
            <p className="success-text">
              <CheckCircle2 size={16} /> {test}
            </p>
          )}
          {error && (
            <p className="error-text" role="alert">
              {error}
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
