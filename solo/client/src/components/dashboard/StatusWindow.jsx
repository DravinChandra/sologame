import React from "react";

const ITEMS = [
  ["intelligence", "INTELLIGENCE", "✧"],
  ["strength", "STRENGTH", "◈"],
  ["discipline", "DISCIPLINE", "⌁"],
  ["knowledge", "KNOWLEDGE", "▤"],
  ["wealth", "WEALTH", "◇"],
  ["charisma", "CHARISMA", "✦"],
];

export default function StatusWindow({ attributes = {} }) {
  return (
    <section className="panel status-window">
      <div className="panel-heading"><div><p className="eyebrow">PLAYER ATTRIBUTES</p><h2>Status Window</h2></div><span className="panel-code">STAT / 06</span></div>
      <div className="attribute-list">
        {ITEMS.map(([key, label, icon]) => {
          const value = Math.max(0, Number(attributes[key] || 0));
          const bar = Math.min(100, value);
          return (
            <div className="attribute-row" key={key}>
              <div className="attribute-label"><span className="attribute-icon">{icon}</span><span>{label}</span><strong>{value}</strong></div>
              <div className="attribute-track"><span style={{ width: `${bar}%` }} /></div>
            </div>
          );
        })}
      </div>
      <p className="panel-footnote">Attribute values are read from your player data.</p>
    </section>
  );
}
