import mongoose from 'mongoose';

const campaignSchema = new mongoose.Schema(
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
    mgidCampaignId: {
      type: Number,
      required: true
    },
    name: {
      type: String,
      required: true,
      trim: true
    },
    type: {
      type: String,
      enum: ['product', 'push', 'content', 'search_feed'],
      required: true
    },
    status: {
      type: String,
      default: 'unknown'
    },
    localData: {
      type: mongoose.Schema.Types.Mixed,
      default: {}
    },
    syncMetadata: {
      lastSyncedAt: { type: Date, default: Date.now },
      syncStatus: { type: String, enum: ['synced', 'pending', 'error'], default: 'synced' }
    }
  },
  { timestamps: true }
);

campaignSchema.index({ mgidAccountId: 1, mgidCampaignId: 1 }, { unique: true });
campaignSchema.index({ userId: 1, createdAt: -1 });

export const Campaign = mongoose.model('Campaign', campaignSchema);
