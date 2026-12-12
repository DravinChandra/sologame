import React from "react";

export default function HunterProfile({ user = {}, progress = 0 }) {
  const initials = (user.name || "H").trim().split(/\s+/).slice(0, 2).map((x) => x[0]).join("").toUpperCase();

  return (
    <article className="panel hunter-profile">
      <div className="panel-kicker">PLAYER PROFILE <span>01 / OVERVIEW</span></div>
      <div className="hunter-profile-content">
        <div className="hunter-avatar-wrap">
          {user.avatar
            ? <img className="hunter-avatar-image" src={user.avatar} alt="Player avatar" />
            : <div className="hunter-avatar-placeholder">{initials}</div>}
          <span className="avatar-level">LV. {user.level || 1}</span>
        </div>
        <div className="hunter-details">
          <p className="eyebrow">ACTIVE HUNTER</p>
          <h2>{user.name || "Hunter"}</h2>
          <span className="rank-chip">{user.rank || "E-RANK"}</span>
          <div className="xp-line"><span>EXPERIENCE</span><strong>{user.xp || 0} / {user.nextLevelXp || 100} XP</strong></div>
          <div className="progress-track"><span style={{ width: `${progress}%` }} /></div>
        </div>
      </div>
    </article>
  );
}
