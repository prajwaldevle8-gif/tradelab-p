import mongoose from 'mongoose';

const schema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  kind: { type: String, enum: ['DEPOSIT', 'BUY', 'SELL'], required: true },
  asset: { type: String, default: 'USD' },
  amount: { type: Number, required: true },
  cashDeltaCents: { type: Number, required: true },
  orderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order' },
  idempotencyKey: { type: String, required: true }
}, { timestamps: true });

schema.index({ userId: 1, idempotencyKey: 1 }, { unique: true });
export const LedgerEntry = mongoose.model('LedgerEntry', schema);
