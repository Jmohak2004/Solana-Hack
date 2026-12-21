import React, { useCallback, useEffect, useState } from "react";
import { AlertCircle, CheckCircle2, X } from "lucide-react";
import { decodeRequest, verifyRequest } from "@tandem/sdk";
import { useWorkspace } from "./lib/useWorkspace.js";
import Sidebar from "./components/Sidebar.jsx";
import Header from "./components/Header.jsx";
import PaymentForm from "./components/PaymentForm.jsx";
import PaymentDetail from "./components/PaymentDetail.jsx";
import WalletDialog from "./components/WalletDialog.jsx";
import Overview from "./views/Overview.jsx";
import Payments from "./views/Payments.jsx";
import Requests from "./views/Requests.jsx";
import Verify from "./views/Verify.jsx";
import Lab from "./views/Lab.jsx";
import Settings from "./views/Settings.jsx";
import Guide from "./views/Guide.jsx";
const views = [
  "overview",
  "payments",
  "requests",
  "verify",
  "lab",
  "settings",
  "guide",
];
export default function App() {
  const ws = useWorkspace();
  const [view, setView] = useState("overview"),
    [collapsed, setCollapsed] = useState(false),
    [mobileOpen, setMobileOpen] = useState(false),
    [modal, setModal] = useState(null),
    [selected, setSelected] = useState(null),
    [prefill, setPrefill] = useState(null),
    [toast, setToast] = useState("");
  const notify = useCallback((value) => setToast(value), []);
  const navigate = (key) => {
    if (views.includes(key)) {
      setView(key);
      setMobileOpen(false);
      window.scrollTo({ top: 0, behavior: "instant" });
    }
  };
  const close = useCallback(() => {
    setModal(null);
    setSelected(null);
    setPrefill(null);
  }, []);
  const select = (address) => {
    setSelected(address);
    setModal("receipt");
  };
  const create = () => {
    if (ws.mode === "live" && !ws.actor) setModal("wallet");
    else {
      setPrefill(null);
      setModal("fund");
    }
  };
  function payRequest(request) {
    if (ws.mode !== "live" || !ws.wallet) {
      notify("Connect a wallet in the request network before funding");
      setModal("wallet");
      return;
    }
    if (
      request.network !== ws.config.network ||
      request.program !== ws.config.program
    ) {
      notify(
        "Configure the request network and program in Settings before funding",
      );
      navigate("settings");
      return;
    }
    setPrefill({ verified: true, request });
    setModal("fund");
  }
  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(""), 5000);
    return () => clearTimeout(id);
  }, [toast]);
  useEffect(() => {
    const hash = window.location.hash;
    if (hash.startsWith("#request=")) {
      try {
        const result = verifyRequest(decodeRequest(hash.slice(9)));
        if (!result.valid) {
          notify(result.reason);
          return;
        }
        setView("requests");
        setToast(
          "Signed request verified. Inspect the terms and fund with a connected test wallet.",
        );
      } catch {
        notify("Invalid payment request link");
      }
    }
  }, [notify]);
  const props = {
    ws,
    navigate,
    onCreate: create,
    onSelect: select,
    notify,
    onConnect: () => setModal("wallet"),
  };
  let content;
  switch (view) {
    case "payments":
      content = <Payments {...props} />;
      break;
    case "requests":
      content = <Requests {...props} onPay={payRequest} />;
      break;
    case "verify":
      content = <Verify {...props} />;
      break;
    case "lab":
      content = <Lab {...props} />;
      break;
    case "settings":
      content = <Settings {...props} />;
      break;
    case "guide":
      content = <Guide {...props} />;
      break;
    default:
      content = <Overview {...props} />;
  }
  return (
    <div
      className={`app-shell ${collapsed ? "nav-collapsed" : ""} ${mobileOpen ? "mobile-nav-open" : ""}`}
    >
      <Sidebar
        view={view}
        navigate={navigate}
        ws={ws}
        collapsed={collapsed}
        onToggle={() => setCollapsed((v) => !v)}
      />
      {mobileOpen && (
        <button
          className="mobile-backdrop"
          aria-label="Close navigation"
          onClick={() => setMobileOpen(false)}
        />
      )}
      <main className="main">
        <Header
          ws={ws}
          onConnect={() => setModal("wallet")}
          onCreate={create}
          onMenu={() => setMobileOpen((v) => !v)}
          onSettings={() => navigate("settings")}
        />
        {ws.error && !modal && (
          <div className="global-error" role="alert">
            <AlertCircle size={19} />
            <span>{ws.error}</span>
            <button
              className="icon-button"
              onClick={ws.clearError}
              aria-label="Dismiss error"
            >
              <X size={17} />
            </button>
          </div>
        )}
        {content}
      </main>
      {modal === "fund" && (
        <PaymentForm
          ws={ws}
          onClose={close}
          prefill={prefill}
          onCreated={(address) => {
            notify(
              ws.mode === "demo"
                ? "Protected payment funded in demo"
                : "Payment confirmed on Solana",
            );
            setSelected(address);
            setModal("receipt");
          }}
        />
      )}
      {modal === "receipt" && (
        <PaymentDetail
          key={selected}
          payment={ws.payments.find((p) => p.address === selected)}
          ws={ws}
          onClose={close}
          notify={notify}
        />
      )}
      {modal === "wallet" && <WalletDialog ws={ws} onClose={close} />}
      {toast && (
        <div className="toast" role="status">
          <CheckCircle2 size={20} />
          <span>{toast}</span>
          <button
            className="icon-button"
            onClick={() => setToast("")}
            aria-label="Dismiss notification"
          >
            <X size={16} />
          </button>
        </div>
      )}
    </div>
  );
}
