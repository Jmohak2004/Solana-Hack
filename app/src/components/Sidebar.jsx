import React from "react";
import {
  LayoutDashboard,
  ArrowLeftRight,
  ReceiptText,
  ScanLine,
  Settings2,
  BookOpen,
  FlaskConical,
  ChevronDown,
  PanelLeftClose,
  PanelLeftOpen,
  ShieldCheck,
} from "lucide-react";
import Logo from "./Logo.jsx";
const sections = [
  {
    label: "WORKSPACE",
    items: [
      ["overview", "Overview", LayoutDashboard],
      ["payments", "Payments", ArrowLeftRight],
      ["requests", "Payment requests", ReceiptText],
      ["verify", "Verify evidence", ScanLine],
    ],
  },
  {
    label: "TOOLS",
    items: [
      ["lab", "Demo lab", FlaskConical],
      ["settings", "Network settings", Settings2],
      ["guide", "Protocol guide", BookOpen],
    ],
  },
];
export default function Sidebar({ view, navigate, ws, collapsed, onToggle }) {
  return (
    <aside className={`sidebar ${collapsed ? "collapsed" : ""}`}>
      <div className="sidebar-head">
        <Logo />
        <button
          className="icon-button sidebar-toggle"
          onClick={onToggle}
          aria-label={collapsed ? "Expand navigation" : "Collapse navigation"}
        >
          {collapsed ? (
            <PanelLeftOpen size={18} />
          ) : (
            <PanelLeftClose size={18} />
          )}
        </button>
      </div>
      <div className="workspace-label">
        <span className="workspace-icon">
          <ShieldCheck size={18} />
        </span>
        <div>
          <strong>Personal workspace</strong>
          <small>
            {ws.mode === "demo" ? "Demo environment" : "Wallet environment"}
          </small>
        </div>
        <ChevronDown size={15} />
      </div>
      {sections.map((section) => (
        <div className="nav-section" key={section.label}>
          <p>{section.label}</p>
          {section.items.map(([key, label, Icon]) => (
            <button
              key={key}
              title={label}
              aria-current={view === key ? "page" : undefined}
              onClick={() => navigate(key)}
              className={`nav-item ${view === key ? "active" : ""}`}
            >
              <Icon size={19} />
              <span>{label}</span>
            </button>
          ))}
        </div>
      ))}
      <div className="sidebar-bottom">
        <div className="protocol-card">
          <ShieldCheck size={22} />
          <strong>Protected by design</strong>
          <p>Every payment follows on-chain rules.</p>
          <button onClick={() => navigate("guide")}>
            How it works <span>↗</span>
          </button>
        </div>
        <div className="sidebar-foot">
          <span className="solana-symbol">
            <i />
            <i />
            <i />
          </span>
          <span>Built on Solana</span>
        </div>
      </div>
    </aside>
  );
}
