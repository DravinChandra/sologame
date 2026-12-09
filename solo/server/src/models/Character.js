
import mongoose from "mongoose";

const characterSchema = new mongoose.Schema(
  {
    // Link character to registered user
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      index: true,
    },

    // Character identity
    name: {
      type: String,
      default: "Shadow Hunter",
      trim: true,
    },

    class: {
      type: String,
      default: "Hunter",
    },

    // Character progression
    level: {
      type: Number,
      default: 1,
      min: 1,
    },

    xp: {
      type: Number,
      default: 0,
      min: 0,
    },

    totalXP: {
      type: Number,
      default: 0,
      min: 0,
    },

    evolution: {
      stage: {
        type: String,
        default: "Novice Hunter",
      },

      rank: {
        type: String,
        enum: ["E", "D", "C", "B", "A", "S"],
        default: "E",
      },

      title: {
        type: String,
        default: "Awakened",
      },
    },

    // Character attributes
    stats: {
      strength: {
        type: Number,
        default: 10,
        min: 0,
      },

      intelligence: {
        type: Number,
        default: 10,
        min: 0,
      },

      discipline: {
        type: Number,
        default: 10,
        min: 0,
      },

      knowledge: {
        type: Number,
        default: 10,
        min: 0,
      },

      wealth: {
        type: Number,
        default: 10,
        min: 0,
      },

      charisma: {
        type: Number,
        default: 10,
        min: 0,
      },
    },

    // 3D character configuration
    appearance: {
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

      equippedItems: {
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

    // Progress tracking
    questsCompleted: {
      type: Number,
      default: 0,
      min: 0,
    },

    lastEvolutionAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// Prevent duplicate character records per user
characterSchema.index({ user: 1 }, { unique: true });

const Character = mongoose.model(
  "Character",
  characterSchema
);

export default Character;
