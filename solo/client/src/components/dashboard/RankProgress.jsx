import React from "react";

const RANKS = ["E-RANK", "D-RANK", "C-RANK", "B-RANK", "A-RANK", "S-RANK"];

export default function RankProgress({ user = {}, progress = 0 }) {
  const currentIndex = Math.max(0, RANKS.indexOf(user.rank || "E-RANK"));
  const nextRank = RANKS[Math.min(currentIndex + 1, RANKS.length - 1)];
  return (
    <article className="panel rank-progress">
      <div className="panel-kicker">RANK CLASSIFICATION <span>02 / GROWTH</span></div>
      <div className="rank-main">
        <div><p className="eyebrow">CURRENT RANK</p><div className="rank-value">{user.rank || "E-RANK"}</div></div>
        <div className="rank-emblem">✧</div>
      </div>
      <div className="rank-progress-copy"><span>PROGRESS TO NEXT LEVEL</span><strong>{Math.round(progress)}%</strong></div>
      <div className="progress-track rank-track"><span style={{ width: `${progress}%` }} /></div>
      <div className="rank-next"><span>NEXT MILESTONE</span><strong>{nextRank === (user.rank || "E-RANK") ? "MAX RANK REACHED" : nextRank}</strong></div>
    </article>
  );
}
