import mongoose from 'mongoose';

const teaserSchema = new mongoose.Schema(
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
    campaignId: {
      type: Number,
      required: true
    },
    mgidTeaserId: {
      type: Number,
      required: true
    },
    mediaId: {
      type: Number,
      required: true
    },
    title: {
      type: String,
      required: true,
      trim: true
    },
    destinationUrl: {
      type: String,
      required: true,
      trim: true
    },
    description: {
      type: String,
      default: null
    },
    status: {
      type: String,
      default: 'unknown'
    },
    syncMetadata: {
      lastSyncedAt: { type: Date, default: Date.now },
      syncStatus: { type: String, enum: ['synced', 'pending', 'error'], default: 'synced' }
    }
  },
  { timestamps: true }
);

teaserSchema.index({ mgidAccountId: 1, mgidTeaserId: 1 }, { unique: true });
teaserSchema.index({ userId: 1, campaignId: 1 });

export const Teaser = mongoose.model('Teaser', teaserSchema);
