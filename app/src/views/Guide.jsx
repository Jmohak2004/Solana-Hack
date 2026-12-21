import React from "react";
import {
  LockKeyhole,
  CheckCircle2,
  Clock3,
  Wallet,
  ShieldCheck,
  FileText,
  Code2,
  ArrowRight,
  RotateCcw,
} from "lucide-react";
const stages = [
  [
    "Fund",
    LockKeyhole,
    "The sender commits an invoice hash and locks classic SPL tokens in a payment-specific program-controlled vault.",
  ],
  [
    "Accept",
    CheckCircle2,
    "The designated recipient signs an on-chain acceptance before the acceptance deadline.",
  ],
  [
    "Review",
    Clock3,
    "Both parties see the deterministic settlement timestamp. The sender may cancel or release early while the review period is open.",
  ],
  [
    "Settle",
    Wallet,
    "After review, any transaction payer may trigger settlement to the fixed recipient. Expired unaccepted payments return to the sender.",
  ],
];
export default function Guide({ navigate }) {
  return (
    <div className="page">
      <div className="page-heading">
        <div>
          <h1>
            Protocol guide<span className="heading-dot">.</span>
          </h1>
          <p>
            Understand the guarantees, roles and settlement rules behind every
            payment.
          </p>
        </div>
      </div>
      <div className="guide-steps">
        {stages.map(([name, Icon, copy], i) => (
          <article className="panel guide-step" key={name}>
            <span className="guide-number">0{i + 1}</span>
            <span className="metric-icon mint">
              <Icon size={24} />
            </span>
            <h2>{name}</h2>
            <p>{copy}</p>
          </article>
        ))}
      </div>
      <div className="two-column">
        <section className="panel padded">
          <h2>Enforceable guarantees</h2>
          <ul className="check-list">
            <li>
              <ShieldCheck size={20} />
              <div>
                <strong>Fixed beneficiaries</strong>
                <p>
                  Vault withdrawals can go only to a token account owned by the
                  original sender or designated receiver.
                </p>
              </div>
            </li>
            <li>
              <RotateCcw size={20} />
              <div>
                <strong>Recovery window</strong>
                <p>
                  Cancellation is possible only before the relevant cutoff.
                  Unaccepted expired payments can be refunded permissionlessly.
                </p>
              </div>
            </li>
            <li>
              <FileText size={20} />
              <div>
                <strong>Verifiable terms</strong>
                <p>
                  SHA-256 commitments bind invoice content; signed requests
                  protect the recipient and amount against alteration.
                </p>
              </div>
            </li>
            <li>
              <Code2 size={20} />
              <div>
                <strong>Composable settlement</strong>
                <p>
                  The SDK constructs native instructions for merchants, wallet
                  applications and payment interfaces.
                </p>
              </div>
            </li>
          </ul>
        </section>
        <section className="panel padded">
          <h2>Settlement rules</h2>
          <table className="rules-table">
            <thead>
              <tr>
                <th>State</th>
                <th>Allowed transition</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Funded</td>
                <td>
                  Recipient accepts, sender cancels, recipient declines, or
                  expiry refunds.
                </td>
              </tr>
              <tr>
                <td>Accepted · in review</td>
                <td>Sender releases or cancels; recipient declines.</td>
              </tr>
              <tr>
                <td>Accepted · review ended</td>
                <td>Anyone can settle to recipient.</td>
              </tr>
              <tr>
                <td>Finalized</td>
                <td>Receipt remains available; vault is closed.</td>
              </tr>
            </tbody>
          </table>
          <div className="info-box warning">
            <ShieldCheck size={22} />
            <div>
              <strong>Choose terms carefully</strong>
              <p>
                Invoice hashes establish the integrity of the payment terms.
                Confirm delivery separately. A sender may cancel during review.
                This protocol does not adjudicate off-chain disputes.
              </p>
            </div>
          </div>
        </section>
      </div>
      <button className="primary-button" onClick={() => navigate("lab")}>
        Explore demo lab <ArrowRight size={16} />
      </button>
    </div>
  );
}
