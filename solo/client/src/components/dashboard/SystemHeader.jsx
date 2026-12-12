import React from "react";

export default function SystemHeader({ user = {}, onNavigate }) {
  const initials = (user.name || "H").trim().charAt(0).toUpperCase();

  return (
    <header className="system-header">
      <a className="system-brand" href="#dashboard" onClick={(e) => { e.preventDefault(); onNavigate?.("dashboard"); }}>
        <span className="brand-mark">S</span>
        <span>SOLO<span className="brand-accent"> SYSTEM</span><small>PLAYER INTERFACE</small></span>
      </a>
      <nav className="system-nav" aria-label="Dashboard navigation">
        {["Dashboard", "Quests", "Stats"].map((item) => (
          <button key={item} type="button" onClick={() => onNavigate?.(item.toLowerCase())}>{item}</button>
        ))}
      </nav>
      <div className="header-user">
        <div className="header-user-copy"><strong>{user.name || "Hunter"}</strong><small>{user.rank || "E-RANK"} HUNTER</small></div>
        <div className="header-avatar">{initials}</div>
      </div>
    </header>
  );
}
