import React from "react";
import SystemHeader from "./SystemHeader";
import HunterProfile from "./HunterProfile";
import StatusWindow from "./StatusWindow";
import QuestBoard from "./QuestBoard";
import StatsPanel from "./StatsPanel";
import RankProgress from "./RankProgress";
import ActivityPanel from "./ActivityPanel";
import "./dashboard.css";

/**
 * Props expected from the app:
 * user: { name, email, level, rank, xp, nextLevelXp, avatar }
 * stats: { completed, total, streak, totalXp }
 * attributes: { intelligence, strength, discipline, knowledge, wealth, charisma }
 * quests: [{ _id/id, title, description, category, difficulty, xp, completed }]
 * activities: [{ id, title, description, time, type }]
 * onQuestComplete(quest): callback to connect your backend later.
 */
export default function MasterDashboard({
  user = {},
  stats = {},
  attributes = {},
  quests = [],
  activities = [],
  onQuestComplete,
  onNavigate,
}) {
  const displayUser = {
    name: user.name || "Hunter",
    email: user.email || "",
    level: Number(user.level || 1),
    rank: user.rank || "E-RANK",
    xp: Number(user.xp || 0),
    nextLevelXp: Number(user.nextLevelXp || 100),
    avatar: user.avatar || "",
  };

  const displayStats = {
    completed: Number(stats.completed || 0),
    total: Number(stats.total || quests.length || 0),
    streak: Number(stats.streak || 0),
    totalXp: Number(stats.totalXp ?? displayUser.xp),
  };

  const safeAttributes = {
    intelligence: attributes.intelligence ?? 0,
    strength: attributes.strength ?? 0,
    discipline: attributes.discipline ?? 0,
    knowledge: attributes.knowledge ?? 0,
    wealth: attributes.wealth ?? 0,
    charisma: attributes.charisma ?? 0,
  };

  const progress = displayUser.nextLevelXp > 0
    ? Math.min(100, (displayUser.xp / displayUser.nextLevelXp) * 100)
    : 0;

  return (
    <main className="solo-dashboard">
      <div className="dashboard-glow dashboard-glow-one" />
      <div className="dashboard-glow dashboard-glow-two" />
      <SystemHeader user={displayUser} onNavigate={onNavigate} />

      <section className="dashboard-welcome">
        <div>
          <p className="eyebrow">HUNTER MANAGEMENT SYSTEM</p>
          <h1>Welcome back, <span>{displayUser.name}</span></h1>
          <p className="muted">Your next level starts with what you do today.</p>
        </div>
        <div className="system-status"><span className="status-dot" /> SYSTEM ONLINE</div>
      </section>

      <section className="dashboard-top-grid">
        <HunterProfile user={displayUser} progress={progress} />
        <RankProgress user={displayUser} progress={progress} />
      </section>

      <section className="dashboard-stats-grid">
        <StatsPanel stats={displayStats} />
      </section>

      <section className="dashboard-main-grid">
        <div className="dashboard-main-column">
          <QuestBoard quests={quests} onQuestComplete={onQuestComplete} />
          <ActivityPanel activities={activities} />
        </div>
        <aside className="dashboard-side-column">
          <StatusWindow attributes={safeAttributes} />
          <div className="system-tip">
            <span className="tip-icon">✦</span>
            <div><strong>SYSTEM TIP</strong><p>Consistency builds your stats. Complete one quest at a time.</p></div>
          </div>
        </aside>
      </section>
    </main>
  );
}
