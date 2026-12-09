import mongoose from 'mongoose';
const { Schema, model } = mongoose, ref = (m) => ({ type: Schema.Types.ObjectId, ref: m, index: true });
export const User = model('User', new Schema({
  email: { type: String, unique: true, required: true }, passwordHash: String, name: String,
  xp: { type: Number, default: 0 }, attr: { type: [Number], default: [0, 0, 0, 0, 0, 0] },
  streak: { type: Number, default: 0 }, lastActive: String, paused: { type: Boolean, default: false },
  daily: { date: String, xp: { type: Number, default: 0 } },
  avatar: { color: { type: Number, default: 0 }, seenStage: { type: Number, default: 1 } } }, { timestamps: true }));
  export const Quest = model('Quest', new Schema({
  userId: ref('User'), title: String, description: String, category: String,
  difficulty: { type: String, enum: ['Easy', 'Normal', 'Hard', 'Epic', 'Legendary'] },
  priority: { type: String, default: 'medium' }, minutes: Number, xp: Number, attr: Number, deadline: Date,
  criteria: String, recoveryPolicy: String, consequencePolicy: String, postponed: { type: Number, default: 0 },
  status: { type: String, default: 'active', enum: ['active', 'done', 'skipped', 'missed'] }, recoveryOf: ref('Quest') }, { timestamps: true }));
export const PenaltyRecord = model('PenaltyRecord', new Schema({
  userId: ref('User'), questId: ref('Quest'), reason: { type: String, default: '' }, consequenceType: String,
  status: { type: String, default: 'open', enum: ['open', 'recovering', 'appealed', 'resolved'] }, resolvedAt: Date }, { timestamps: true }));
export const RecoveryQuest = model('RecoveryQuest', new Schema({
  originalQuestId: ref('Quest'), userId: ref('User'), recoveryDescription: String, deadline: Date,
  status: { type: String, default: 'active' }, reward: Number, questId: ref('Quest') }, { timestamps: true }));
export const ResearchProject = model('ResearchProject', new Schema({
  userId: ref('User'), title: String, domain: String, objectives: String, notes: String, sources: [ref('ResearchSource')],
  attachments: [String], findings: String, conclusion: String, evaluation: Schema.Types.Mixed, progress: { type: Number, default: 0 },
  submitted: { type: Boolean, default: false } }, { timestamps: true }));
export const ResearchSource = model('ResearchSource', new Schema({
  researchProjectId: ref('ResearchProject'), userId: ref('User'), title: String, author: String, publisher: String, URL: String, DOI: String,
  sourceType: String, verificationStatus: { type: String, default: 'unverified', enum: ['unverified', 'verified-by-user'] } }));
export const AccountabilityReport = model('AccountabilityReport', new Schema({
  userId: ref('User'), period: String, completionRate: Number, missedQuests: Number, recoveredQuests: Number,
  recommendations: [String], accepted: { type: Boolean, default: false } }, { timestamps: true }));

// ==========================================
// CHARACTER MODEL
// ==========================================

const characterSchema = new Schema(
  {
    userId: {
      ...ref("User"),
      required: true,
      unique: true,
    },

    name: {
      type: String,
      default: "Shadow Hunter",
    },

    characterClass: {
      type: String,
      default: "Hunter",
    },

    // Existing GLB 3D model
    modelUrl: {
      type: String,
      default: "",
    },

    animation: {
      type: String,
      default: "idle",
    },

    skin: {
      type: String,
      default: "default",
    },

    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

export const Character = model("Character", characterSchema);


// ==========================================
// INVENTORY MODEL
// ==========================================

const ownedItemSchema = new Schema(
  {
    itemId: {
      type: String,
      required: true,
    },

    unlockedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const inventorySchema = new Schema(
  {
    userId: {
      ...ref("User"),
      required: true,
      unique: true,
    },

    ownedItems: {
      type: [ownedItemSchema],
      default: () => [
        { itemId: "starter-outfit" },
      ],
    },

    equipped: {
      outfit: {
        type: String,
        default: "starter-outfit",
      },

      armor: {
        type: String,
        default: null,
      },

      weapon: {
        type: String,
        default: null,
      },

      accessory: {
        type: String,
        default: null,
      },
    },
  },
  { timestamps: true }
);


export const Inventory = model("Inventory", inventorySchema);
 
// ==========================================
// AI CONVERSATION MODEL
// ==========================================

const aiMessageSchema = new Schema(
  {
    role: {
      type: String,
      enum: ['user', 'model'],
      required: true
    },

    text: {
      type: String,
      required: true,
      maxlength: 5000
    },

    createdAt: {
      type: Date,
      default: Date.now
    }
  },
  { _id: true }
);

const aiConversationSchema = new Schema(
  {
    userId: {
      ...ref('User'),
      required: true,
      unique: true
    },

    messages: {
      type: [aiMessageSchema],
      default: []
    }
  },
  { timestamps: true }
);

export const AIConversation = model(
  'AIConversation',
  aiConversationSchema
);
