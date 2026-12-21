import React from "react";
import { Plus, Download } from "lucide-react";
import PaymentTable from "../components/PaymentTable.jsx";
import { downloadJson } from "../lib/storage.js";
export default function Payments({ ws, onCreate, onSelect }) {
  return (
    <div className="page">
      <div className="page-heading">
        <div>
          <h1>
            Payments<span className="heading-dot">.</span>
          </h1>
          <p>Track funding, acceptance, settlement and recovery.</p>
        </div>
        <div className="heading-actions">
          <button
            className="secondary-button"
            onClick={() => downloadJson("tandem-payments.json", ws.payments)}
          >
            <Download size={16} /> Export
          </button>
          <button className="primary-button" onClick={onCreate}>
            <Plus size={17} /> New payment
          </button>
        </div>
      </div>
      <PaymentTable
        payments={ws.payments}
        actor={ws.actor}
        now={ws.now}
        mode={ws.mode}
        onSelect={onSelect}
      />
    </div>
  );
}
