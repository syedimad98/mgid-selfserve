import mongoose from 'mongoose';

const mgidAccountSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    clientId: {
      type: Number,
      required: true
    },
    encryptedApiToken: {
      type: String,
      required: true,
      select: false
    },
    connectionStatus: {
      type: String,
      enum: ['connected', 'disconnected', 'error', 'unknown'],
      default: 'unknown'
    },
    lastConnectionCheck: {
      type: Date,
      default: null
    },
    lastConnectionError: {
      type: String,
      default: null
    }
  },
  { timestamps: true }
);

mgidAccountSchema.index({ userId: 1, clientId: 1 }, { unique: true });

export const MgidAccount = mongoose.model('MgidAccount', mgidAccountSchema);
