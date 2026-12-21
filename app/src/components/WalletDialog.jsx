import React from "react";
import { Wallet, ArrowUpRight, LogOut } from "lucide-react";
import Modal from "./Modal.jsx";
import { discoverWallets } from "../lib/wallet.js";
import { short } from "../lib/format.js";
export default function WalletDialog({ ws, onClose }) {
  const wallets = discoverWallets();
  return (
    <Modal
      title="Connect a wallet"
      description="Sign transactions with your own Solana wallet."
      onClose={onClose}
    >
      <div className="modal-body">
        {ws.wallet ? (
          <>
            <div className="info-box">
              <Wallet size={23} />
              <div>
                <strong>{short(ws.actor, 9)}</strong>
                <p>Connected wallet</p>
              </div>
            </div>
            <button
              className="secondary-button full"
              onClick={() => {
                ws.disconnect();
                onClose();
              }}
            >
              <LogOut size={17} /> Disconnect
            </button>
          </>
        ) : wallets.length ? (
          wallets.map(({ name, provider }) => (
            <button
              className="wallet-option"
              key={name}
              disabled={ws.busy}
              onClick={async () => {
                try {
                  await ws.connect(provider);
                  onClose();
                } catch {}
              }}
            >
              <span className="metric-icon violet">
                <Wallet size={20} />
              </span>
              <strong>{name}</strong>
              <ArrowUpRight size={17} />
            </button>
          ))
        ) : (
          <div className="empty">
            <Wallet size={38} />
            <h3>No Solana wallet detected</h3>
            <p>
              Install Phantom or Solflare, or continue with the interactive
              demo.
            </p>
            <a
              href="https://phantom.com/download"
              target="_blank"
              rel="noreferrer"
            >
              Get Phantom <ArrowUpRight size={14} />
            </a>
          </div>
        )}
        {ws.error && (
          <p className="error-text" role="alert">
            {ws.error}
          </p>
        )}
        <button
          className="text-button full"
          onClick={() => {
            ws.setMode("demo");
            onClose();
          }}
        >
          Open interactive demo
        </button>
      </div>
    </Modal>
  );
}
