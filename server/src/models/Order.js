import mongoose from 'mongoose';

const schema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  symbol: { type: String, required: true },
  side: { type: String, enum: ['BUY', 'SELL'], required: true },
  qtyUnits: { type: Number, required: true },
  priceCents: { type: Number, required: true },
  totalCents: { type: Number, required: true },
  idempotencyKey: { type: String, required: true },
  status: { type: String, default: 'FILLED' }
}, { timestamps: true });

schema.index({ userId: 1, idempotencyKey: 1 }, { unique: true });
schema.index({ userId: 1, createdAt: -1 });
export const Order = mongoose.model('Order', schema);
