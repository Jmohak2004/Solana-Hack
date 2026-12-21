import React from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  ArrowRight,
  Search,
  Inbox,
  ChevronRight,
  X,
} from "lucide-react";
import { effectiveStatus } from "@tandem/sdk";
import { date, money, personName, short, tokenLabel } from "../lib/format.js";
import StatusBadge from "./StatusBadge.jsx";

export default function PaymentTable({
  payments,
  actor,
  now,
  mode,
  onSelect,
  compact = false,
  onAll,
}) {
  const [search, setSearch] = React.useState("");
  const [filter, setFilter] = React.useState("all");
  const visible = payments
    .filter((p) => {
      const status = effectiveStatus(p, now);
      const matches =
        filter === "all" ||
        (filter === "active" &&
          ["funded", "accepted", "refundable", "claimable"].includes(status)) ||
        (filter === "settled" && status === "settled") ||
        (filter === "recovered" &&
          ["cancelled", "declined", "expired"].includes(status));
      return (
        matches &&
        [
          p.invoice?.title,
          p.invoice?.reference,
          p.address,
          p.sender,
          p.receiver,
          personName(p.sender, mode),
          personName(p.receiver, mode),
        ].some((value) =>
          String(value ?? "")
            .toLowerCase()
            .includes(search.toLowerCase()),
        )
      );
    })
    .sort((a, b) => b.createdAt - a.createdAt);
  const rows = compact ? visible.slice(0, 5) : visible;
  return (
    <section className="panel table-panel">
      <div className="panel-header">
        <div>
          <h2>{compact ? "Recent payments" : "All payments"}</h2>
          <p>{payments.length} payment receipts in this workspace</p>
        </div>
        {compact && (
          <button className="text-button" onClick={onAll}>
            View all <ArrowRight size={15} />
          </button>
        )}
      </div>
      <div className="table-toolbar">
        <div
          className="filter-tabs"
          role="group"
          aria-label="Payment status filter"
        >
          {[
            ["all", "All"],
            ["active", "Active"],
            ["settled", "Settled"],
            ["recovered", "Recovered"],
          ].map(([key, label]) => (
            <button
              key={key}
              className={filter === key ? "selected" : ""}
              onClick={() => setFilter(key)}
            >
              {label}
            </button>
          ))}
        </div>
        <label className="search-field">
          <Search size={16} />
          <input
            placeholder="Search payments"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {search && (
            <button
              className="icon-button"
              onClick={() => setSearch("")}
              aria-label="Clear search"
            >
              <X size={15} />
            </button>
          )}
        </label>
      </div>
      {rows.length ? (
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Payment</th>
                <th>Amount</th>
                <th>Status</th>
                <th>Date</th>
                <th>
                  <span className="sr-only">Open receipt</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => {
                const outgoing = p.sender === actor;
                const other = outgoing ? p.receiver : p.sender;
                return (
                  <tr key={p.address} onClick={() => onSelect(p.address)}>
                    <td>
                      <div className="payment-name">
                        <span
                          className={`direction-icon ${outgoing ? "outgoing" : "incoming"}`}
                        >
                          {outgoing ? (
                            <ArrowUpRight size={19} />
                          ) : (
                            <ArrowDownLeft size={19} />
                          )}
                        </span>
                        <div>
                          <strong>
                            {p.invoice?.title ||
                              `Payment ${short(p.address, 4)}`}
                          </strong>
                          <small>
                            {outgoing ? "To" : "From"} {personName(other, mode)}{" "}
                            · {p.invoice?.reference || short(p.address, 4)}
                          </small>
                        </div>
                      </div>
                    </td>
                    <td className="amount-cell">
                      {outgoing ? "−" : "+"}
                      {money(p.amount, p.decimals, tokenLabel(p))}
                    </td>
                    <td>
                      <StatusBadge payment={p} now={now} />
                    </td>
                    <td className="date-cell">{date(p.createdAt)}</td>
                    <td>
                      <button
                        className="icon-button"
                        aria-label={`Open ${p.invoice?.title || p.address}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelect(p.address);
                        }}
                      >
                        <ChevronRight size={18} />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="empty">
          <Inbox size={37} />
          <h3>No matching payments</h3>
          <p>New payment receipts will appear here.</p>
        </div>
      )}
    </section>
  );
}
