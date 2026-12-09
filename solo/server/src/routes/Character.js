
import express from "express";

const router = express.Router();

// Character evolution stages
const EVOLUTION_STAGES = [
  {
    name: "Novice Hunter",
    minLevel: 1,
    maxLevel: 4,
    rank: "E",
    title: "Awakened",
  },
  {
    name: "Advanced Hunter",
    minLevel: 5,
    maxLevel: 9,
    rank: "D",
    title: "Rising Hunter",
  },
  {
    name: "Elite Hunter",
    minLevel: 10,
    maxLevel: 19,
    rank: "C",
    title: "Elite Warrior",
  },
  {
    name: "Shadow Hunter",
    minLevel: 20,
    maxLevel: 29,
    rank: "B",
    title: "Shadow Awakened",
  },
  {
    name: "Master Hunter",
    minLevel: 30,
    maxLevel: 49,
    rank: "A",
    title: "Shadow Master",
  },
  {
    name: "Monarch",
    minLevel: 50,
    maxLevel: Infinity,
    rank: "S",
    title: "Shadow Monarch",
  },
];

// Default character stats
const DEFAULT_STATS = {
  strength: 10,
  intelligence: 10,
  discipline: 10,
  knowledge: 10,
  wealth: 10,
  charisma: 10,
};

// Get evolution stage
function getEvolution(level) {
  return (
    EVOLUTION_STAGES.find(
      (stage) =>
        level >= stage.minLevel &&
        level <= stage.maxLevel
    ) || EVOLUTION_STAGES[0]
  );
}

// XP required for next level
function getNextLevelXP(level) {
  return level * 100;
}

// Get authenticated user ID
function getUserId(req) {
  return req.user?._id?.toString() || req.user?.id?.toString();
}

// Temporary character storage
// Replace with MongoDB model later.
const characters = new Map();

function getCharacter(userId) {
  if (!characters.has(userId)) {
    characters.set(userId, {
      level: 1,
      xp: 0,
      totalXP: 0,
      stats: { ...DEFAULT_STATS },
      createdAt: new Date(),
    });
  }

  return characters.get(userId);
}

// Build character response
function buildCharacter(character) {
  const evolution = getEvolution(character.level);

  return {
    level: character.level,
    xp: character.xp,
    totalXP: character.totalXP,
    nextLevelXP: getNextLevelXP(character.level),

    progress: Math.min(
      100,
      Math.round(
        (character.xp / getNextLevelXP(character.level)) * 100
      )
    ),

    evolution: {
      stage: evolution.name,
      rank: evolution.rank,
      title: evolution.title,
    },

    stats: character.stats,
    createdAt: character.createdAt,
  };
}

// GET: Character profile
router.get("/", (req, res) => {
  const userId = getUserId(req);

  if (!userId) {
    return res.status(401).json({
      success: false,
      message: "Authentication required",
    });
  }

  const character = getCharacter(userId);

  res.json({
    success: true,
    character: buildCharacter(character),
  });
});

// GET: Evolution information
router.get("/evolution", (req, res) => {
  const userId = getUserId(req);

  if (!userId) {
    return res.status(401).json({
      success: false,
      message: "Authentication required",
    });
  }

  const character = getCharacter(userId);
  const current = getEvolution(character.level);

  const next = EVOLUTION_STAGES.find(
    (stage) => stage.minLevel > character.level
  );

  res.json({
    success: true,
    currentEvolution: current,
    nextEvolution: next || null,
    remainingLevels: next
      ? Math.max(0, next.minLevel - character.level)
      : 0,
  });
});

// GET: Character stats
router.get("/stats", (req, res) => {
  const userId = getUserId(req);

  if (!userId) {
    return res.status(401).json({
      success: false,
      message: "Authentication required",
    });
  }

  const character = getCharacter(userId);

  res.json({
    success: true,
    stats: character.stats,
  });
});

// GET: Character appearance configuration
router.get("/appearance", (req, res) => {
  const userId = getUserId(req);

  if (!userId) {
    return res.status(401).json({
      success: false,
      message: "Authentication required",
    });
  }

  const character = getCharacter(userId);

  res.json({
    success: true,
    appearance: {
      model: "hunter",
      evolution: getEvolution(character.level).name,
      level: character.level,
      animation: "idle",
    },
  });
});

export default router;
