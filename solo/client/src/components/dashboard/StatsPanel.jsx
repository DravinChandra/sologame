import React from "react";

export default function StatsPanel({ stats = {} }) {
  const cards = [
    { label: "QUESTS COMPLETED", value: stats.completed ?? 0, suffix: "", icon: "✓" },
    { label: "TOTAL QUESTS", value: stats.total ?? 0, suffix: "", icon: "▣" },
    { label: "CURRENT STREAK", value: stats.streak ?? 0, suffix: " DAYS", icon: "↗" },
    { label: "TOTAL EXPERIENCE", value: stats.totalXp ?? 0, suffix: " XP", icon: "✦" },
  ];
  return (
    <>
      {cards.map((card) => (
        <article className="panel stat-card" key={card.label}>
          <div className="stat-card-top"><span>{card.label}</span><i>{card.icon}</i></div>
          <strong>{card.value}{card.suffix}</strong>
        </article>
      ))}
    </>
  );
}
