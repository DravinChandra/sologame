import React from "react";

const SAMPLE_QUESTS = [
  { id: "sample-1", title: "Morning Focus Session", description: "Complete one focused study session.", category: "STUDY", difficulty: "EASY", xp: 20, completed: false },
  { id: "sample-2", title: "Build Something", description: "Make progress on your current project.", category: "CODING", difficulty: "MEDIUM", xp: 40, completed: false },
  { id: "sample-3", title: "Read and Reflect", description: "Read for 20 minutes and note one idea.", category: "KNOWLEDGE", difficulty: "EASY", xp: 15, completed: true },
];

export default function QuestBoard({ quests = [], onQuestComplete }) {
  const items = quests.length ? quests : SAMPLE_QUESTS;

  return (
    <section className="panel quest-board">
      <div className="panel-heading">
        <div><p className="eyebrow">YOUR OBJECTIVES</p><h2>Daily Quests</h2></div>
        <span className="quest-count">{items.filter((q) => q.completed).length}/{items.length} COMPLETE</span>
      </div>
      <div className="quest-list">
        {items.map((quest, index) => {
          const id = quest._id || quest.id || index;
          return (
            <article className={`quest-item ${quest.completed ? "quest-completed" : ""}`} key={id}>
              <div className="quest-check">{quest.completed ? "✓" : String(index + 1).padStart(2, "0")}</div>
              <div className="quest-info">
                <div className="quest-meta"><span>{quest.category || "GENERAL"}</span><span>{quest.difficulty || "NORMAL"}</span></div>
                <h3>{quest.title || "Untitled Quest"}</h3>
                <p>{quest.description || "Complete this objective to earn experience."}</p>
              </div>
              <div className="quest-reward"><strong>+{quest.xp || 0}</strong><small>XP</small></div>
              <button
                className="quest-action"
                type="button"
                disabled={Boolean(quest.completed) || !onQuestComplete}
                onClick={() => onQuestComplete?.(quest)}
                title={!onQuestComplete ? "Connect onQuestComplete to enable completion" : ""}
              >{quest.completed ? "DONE" : "COMPLETE"}</button>
            </article>
          );
        })}
      </div>
      {!quests.length && <p className="demo-note">Sample quests are shown. Connect your API quest data to display real quests.</p>}
    </section>
  );
}
