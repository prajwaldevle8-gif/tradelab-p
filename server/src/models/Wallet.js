import mongoose from 'mongoose';

// One wallet per user. Holdings are EMBEDDED in the wallet document.
// Example: { BTC: 100000, ETH: 0 }
//
// Reasons:
// 1. Holdings are always read together with the cash balance.
// 2. A single-document update is atomic in MongoDB.
// 3. Cash and holdings can change together safely using one $inc.

const walletSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },

    cashCents: {
      type: Number,
      default: 0,
    },

    depositedCents: {
      type: Number,
      default: 0,
    }, // Denormalized: total fake money ever loaded.

    holdings: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    }, // { BTC: units, ... } Units = 1e-8 coin.
  },
  {
    timestamps: true,
    minimize: false,
  }
);

// Ensure one wallet per user.
walletSchema.index({ userId: 1 }, { unique: true });

export const Wallet = mongoose.model('Wallet', walletSchema);