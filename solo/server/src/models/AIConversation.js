
import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema(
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
  { _id: false }
);

const aiConversationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      ref: 'User'
    },

    messages: {
      type: [messageSchema],
      default: []
    }
  },
  { timestamps: true }
);

// Unique index: one conversation document per user
aiConversationSchema.index({ userId: 1 }, { unique: true });

export default mongoose.models.AIConversation ||
  mongoose.model('AIConversation', aiConversationSchema);
