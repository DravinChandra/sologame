 
import { User, Quest, PenaltyRecord } from '../models.js';

// ==========================================
// SOLO SYSTEM - CENTRAL GAME ENGINE
// ==========================================
export const EXCUSED = 'EXCUSED';

export const XP = {
  Easy: 10,
  Normal: 25,
  Hard: 50,
  Epic: 100,
  Legendary: 200
};

export const DAILY_CAP = 600;

export const ATTRIBUTES = [
  'INTELLIGENCE',
  'STRENGTH',
  'DISCIPLINE',
  'KNOWLEDGE',
  'WEALTH',
  'CHARISMA'
];

// ==========================================
// LEVEL SYSTEM
// ==========================================

export function need(level) {
  const safeLevel = Math.max(1, Math.floor(Number(level) || 1));
  return Math.round(80 + safeLevel * safeLevel * 6);
}

export function levelOf(totalXP = 0) {
  const safeXP = Math.max(0, Number(totalXP) || 0);

  let remainingXP = safeXP;
  let level = 1;

  while (remainingXP >= need(level)) {
    remainingXP -= need(level);
    level++;
  }

  const requiredXP = need(level);

  return {
    level,
    into: remainingXP,
    next: requiredXP,
    totalXP: safeXP,
    progress: Math.floor((remainingXP / requiredXP) * 100),
    rank: getRank(level)
  };
}

export function getRank(level) {
  if (level >= 50) return 'S';
  if (level >= 35) return 'A';
  if (level >= 25) return 'B';
  if (level >= 15) return 'C';
  if (level >= 8) return 'D';
  return 'E';
}

// ==========================================
// DATE HELPERS
// ==========================================

// Uses UTC consistently for daily calculations.
function dateKey(date = new Date()) {
  return date.toISOString().slice(0, 10);
}

function yesterdayKey() {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() - 1);
  return dateKey(date);
}

function startOfToday() {
  const date = new Date();
  date.setUTCHours(0, 0, 0, 0);
  return date;
}

function endOfToday() {
  const date = new Date();
  date.setUTCHours(23, 59, 59, 999);
  return date;
}

// ==========================================
// ATTRIBUTE HELPERS
// ==========================================

function normalizeAttributes(attributes = []) {
  const result = Array(ATTRIBUTES.length).fill(0);

  for (let i = 0; i < ATTRIBUTES.length; i++) {
    result[i] = Math.max(0, Number(attributes[i]) || 0);
  }

  return result;
}

// ==========================================
// STREAK SYSTEM
// ==========================================

function updateStreak(user) {
  const today = dateKey();
  const yesterday = yesterdayKey();

  if (user.lastActive === today) {
    return;
  }

  if (user.lastActive === yesterday) {
    user.streak = (Number(user.streak) || 0) + 1;
  } else {
    user.streak = 1;
  }

  user.lastActive = today;
}

// ==========================================
// XP REWARD SYSTEM
// ==========================================

export async function award(userOrId, quest) {
  const user =
    userOrId && typeof userOrId.save === 'function'
      ? userOrId
      : await User.findById(userOrId);

  if (!user) {
    throw new Error('Game user not found.');
  }

  if (!quest) {
    throw new Error('Quest not found.');
  }

  if (quest.status !== 'done') {
    throw new Error('Only completed quests can award XP.');
  }

  const today = dateKey();

  // Reset daily XP
  if (user.daily?.date !== today) {
    user.daily = {
      date: today,
      xp: 0
    };
  }

  const currentDailyXP = Math.max(
    0,
    Number(user.daily.xp) || 0
  );

  const baseXP =
    XP[quest.difficulty] ??
    Math.max(0, Number(quest.xp) || XP.Normal);

  const remainingXP = Math.max(
    0,
    DAILY_CAP - currentDailyXP
  );

  const awardedXP = Math.min(
    baseXP,
    remainingXP
  );

  // Update total XP
  user.xp = (Number(user.xp) || 0) + awardedXP;

  // Update daily XP
  user.daily.xp = currentDailyXP + awardedXP;

  // Update attribute
  const attrIndex = Number(quest.attr);
  const attributes = normalizeAttributes(user.attr);

  if (
    Number.isInteger(attrIndex) &&
    attrIndex >= 0 &&
    attrIndex < ATTRIBUTES.length
  ) {
    attributes[attrIndex] += 1;
    user.attr = attributes;
  }

  // Update streak only when XP is awarded
  if (awardedXP > 0) {
    updateStreak(user);
  }

  await user.save();

  return {
    success: true,
    awardedXP,
    totalXP: user.xp,
    dailyXP: user.daily.xp,
    dailyCap: DAILY_CAP,
    remainingXP: Math.max(
      0,
      DAILY_CAP - user.daily.xp
    ),
    level: levelOf(user.xp),
    streak: user.streak || 0,
    attributes: user.attr
  };
}

// ==========================================
// DAILY QUEST TEMPLATES
// ==========================================

const QUEST_POOL = [
  {
    title: 'Deep Study Session',
    description: 'Study one important academic topic and write a short summary.',
    category: 'study',
    difficulty: 'Normal',
    attr: 0,
    minutes: 45,
    criteria: 'Complete one topic and write 5 key points.'
  },
  {
    title: 'Coding Challenge',
    description: 'Solve one programming problem and understand its logic.',
    category: 'coding',
    difficulty: 'Normal',
    attr: 3,
    minutes: 40,
    criteria: 'Submit a working solution and understand its complexity.'
  },
  {
    title: 'Project Development',
    description: 'Improve one small feature of your current software project.',
    category: 'development',
    difficulty: 'Hard',
    attr: 4,
    minutes: 50,
    criteria: 'Complete and test one small feature.'
  },
  {
    title: 'Daily Planning',
    description: 'Organize your priorities and prepare a realistic schedule.',
    category: 'discipline',
    difficulty: 'Easy',
    attr: 2,
    minutes: 15,
    criteria: 'Write down three important priorities.'
  },
  {
    title: 'Knowledge Expansion',
    description: 'Learn a new concept related to technology or your interests.',
    category: 'research',
    difficulty: 'Normal',
    attr: 3,
    minutes: 30,
    criteria: 'Write a short explanation of the new concept.'
  },
  {
    title: 'Communication Practice',
    description: 'Practice explaining a technical topic clearly.',
    category: 'communication',
    difficulty: 'Easy',
    attr: 5,
    minutes: 15,
    criteria: 'Explain one technical concept in your own words.'
  },
  {
    title: 'Healthy Movement',
    description: 'Take a comfortable walk or do light movement with breaks.',
    category: 'health',
    difficulty: 'Easy',
    attr: 1,
    minutes: 20,
    criteria: 'Complete a comfortable movement session.'
  },
  {
    title: 'Career Research',
    description: 'Research one internship role and identify its required skills.',
    category: 'career',
    difficulty: 'Normal',
    attr: 4,
    minutes: 30,
    criteria: 'Write down three required skills and one learning goal.'
  }
];

// ==========================================
// AUTOMATIC DAILY QUEST GENERATION
// ==========================================

export async function generateDaily(user) {
  if (!user?._id) {
    throw new Error('Valid user is required to generate quests.');
  }

  const start = startOfToday();
  const end = endOfToday();

  // Check existing quests
  const existing = await Quest.find({
    userId: user._id,
    createdAt: {
      $gte: start,
      $lte: end
    }
  }).sort({ createdAt: 1 });

  if (existing.length > 0) {
    return existing;
  }

  // Find weaker attributes
  const attributes = normalizeAttributes(user.attr);

  const weakAttributes = attributes
    .map((value, index) => ({
      index,
      value
    }))
    .sort((a, b) => a.value - b.value)
    .slice(0, 4)
    .map(item => item.index);

  // Select quests
  const selected = QUEST_POOL
    .filter(quest => weakAttributes.includes(quest.attr))
    .slice(0, 6);

  const quests = selected.map(quest => ({
    userId: user._id,
    ...quest,
    xp: XP[quest.difficulty],
    deadline: end,
    status: 'active',
    recoveryPolicy: 'Create a smaller recovery task if needed.',
    consequencePolicy: 'Review the missed task and plan a realistic recovery.',
    postponed: 0
  }));

  if (quests.length === 0) {
    return [];
  }

  return await Quest.insertMany(quests);
}

// ==========================================
// OVERDUE QUEST EVALUATION
// ==========================================

export async function evaluateOverdue(userId = null) {
  const filter = {
    status: 'active',
    deadline: {
      $lt: new Date()
    }
  };

  if (userId) {
    filter.userId = userId;
  }

  const overdue = await Quest.find(filter);

  let evaluated = 0;
  let penaltiesCreated = 0;

  for (const quest of overdue) {
    // Check existing penalty
    const existingPenalty = await PenaltyRecord.exists({
      questId: quest._id
    });

    // Mark quest as missed
    quest.status = 'missed';
    await quest.save();

    if (!existingPenalty) {
      await PenaltyRecord.create({
        userId: quest.userId,
        questId: quest._id,
        reason: 'Quest deadline passed without completion.',
        consequenceType: 'recovery',
        status: 'open'
      });

      penaltiesCreated++;
    }

    evaluated++;
  }

  return {
    success: true,
    evaluated,
    penaltiesCreated,
    message: `${evaluated} overdue quests evaluated.`
  };
}

// ==========================================
// GAME DASHBOARD DATA
// ==========================================

export function getGameStats(user) {
  const totalXP = Number(user.xp) || 0;
  const level = levelOf(totalXP);
  const attributes = normalizeAttributes(user.attr);

  const dailyXP =
    user.daily?.date === dateKey()
      ? Math.max(0, Number(user.daily.xp) || 0)
      : 0;

  return {
    xp: totalXP,
    level,
    rank: level.rank,

    streak: Number(user.streak) || 0,

    daily: {
      xp: dailyXP,
      cap: DAILY_CAP,
      remaining: Math.max(
        0,
        DAILY_CAP - dailyXP
      )
    },

    attributes: ATTRIBUTES.map((name, index) => ({
      name,
      value: attributes[index]
    }))
  };
}

// ==========================================
// QUEST POOL EXPORT
// ==========================================

export function getQuestPool() {
  return QUEST_POOL.map(quest => ({
    ...quest,
    xp: XP[quest.difficulty]
  }));
}
