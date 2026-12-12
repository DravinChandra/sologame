import React from "react";

const SAMPLE = [
  { id: "a1", title: "System initialized", description: "Your hunter dashboard is ready.", time: "Just now", type: "system" },
  { id: "a2", title: "Daily objectives loaded", description: "Review your quest board.", time: "Today", type: "quest" },
];

export default function ActivityPanel({ activities = [] }) {
  const items = activities.length ? activities : SAMPLE;
  return (
    <section className="panel activity-panel">
      <div className="panel-heading"><div><p className="eyebrow">PLAYER LOG</p><h2>Recent Activity</h2></div><span className="panel-code">LIVE LOG</span></div>
      <div className="activity-list">
        {items.map((item, index) => (
          <div className="activity-item" key={item.id || index}>
            <span className="activity-marker">{item.type === "quest" ? "✓" : "✦"}</span>
            <div><strong>{item.title || "Activity"}</strong><p>{item.description || ""}</p></div>
            <time>{item.time || ""}</time>
          </div>
        ))}
      </div>
      {!activities.length && <p className="demo-note">Sample activity only. Pass your real activity records as a prop.</p>}
    </section>
  );
}
