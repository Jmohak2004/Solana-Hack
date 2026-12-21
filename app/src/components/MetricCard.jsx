import React from "react";
export default function MetricCard({
  label,
  value,
  unit,
  caption,
  icon: Icon,
  tone,
}) {
  return (
    <article className="metric-card">
      <div className="metric-top">
        <span>{label}</span>
        <span className={`metric-icon ${tone}`}>
          <Icon size={19} />
        </span>
      </div>
      <div className="metric-value">
        {value} <small>{unit}</small>
      </div>
      <div className="metric-caption">{caption}</div>
    </article>
  );
}
