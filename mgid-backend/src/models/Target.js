import mongoose from 'mongoose';

const targetSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    mgidAccountId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'MgidAccount',
      required: true
    },
    mgidTargetId: {
      type: Number,
      required: true
    },
    targetType: {
      type: String,
      enum: ['url', 'event', 'postback'],
      required: true
    },
    name: {
      type: String,
      required: true,
      trim: true
    },
    details: {
      type: mongoose.Schema.Types.Mixed,
      default: {}
    }
  },
  { timestamps: true }
);

targetSchema.index({ mgidAccountId: 1, mgidTargetId: 1 }, { unique: true });
targetSchema.index({ userId: 1, targetType: 1 });

export const Target = mongoose.model('Target', targetSchema);
