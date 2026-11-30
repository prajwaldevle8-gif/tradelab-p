import { Router } from 'express';
import mongoose from 'mongoose';
import { requireAuth } from '../middleware/auth.js';
import { Wallet } from '../models/Wallet.js';
import { Order } from '../models/Order.js';
import { LedgerEntry } from '../models/LedgerEntry.js';
import { quantityToUnits, tradeCostCents } from '../lib/money.js';
import { getPrice } from '../services/marketService.js';

const router = Router();
router.use(requireAuth);

router.post('/', async (req, res, next) => {
  const session = await mongoose.startSession();
  try {
    const key = req.get('Idempotency-Key');
    if (!key || key.length > 120) return res.status(400).json({ error: { code: 'IDEMPOTENCY_KEY_REQUIRED', message: 'Send Idempotency-Key header' } });
    const { symbol, side } = req.body || {};
    if (!['BTCUSDT', 'ETHUSDT', 'SOLUSDT'].includes(symbol)) throw Object.assign(new Error('Unsupported symbol'), { status: 400 });
    if (!['BUY', 'SELL'].includes(side)) throw Object.assign(new Error('Side must be BUY or SELL'), { status: 400 });
    const qtyUnits = quantityToUnits(req.body?.qty);
    const market = getPrice(symbol); // Server chooses price; browser never supplies it.
    const totalCents = tradeCostCents(qtyUnits, market.priceCents);
    if (totalCents <= 0) throw Object.assign(new Error('Trade value is too small'), { status: 400 });
    let result;
    await session.withTransaction(async () => {
      const previous = await Order.findOne({ userId: req.user.userId, idempotencyKey: key }).session(session);
      if (previous) { result = previous.toObject(); return; }

      const wallet = await Wallet.findOne({ userId: req.user.userId }).session(session);
      if (!wallet) throw Object.assign(new Error('Wallet not found'), { status: 404 });
      const asset = symbol.replace('USDT', '');
      const currentUnits = Number(wallet.holdings?.get?.(asset) ?? wallet.holdings?.[asset] ?? 0);
      if (side === 'BUY') {
        const updated = await Wallet.updateOne(
          { _id: wallet._id, cashCents: { $gte: totalCents } },
          { $inc: { cashCents: -totalCents, [`holdings.${asset}`]: qtyUnits } },
          { session }
        );
        if (updated.modifiedCount !== 1) throw Object.assign(new Error('Insufficient funds'), { code: 'INSUFFICIENT_FUNDS', status: 400 });
      } else {
        const updated = await Wallet.updateOne(
          { _id: wallet._id, [`holdings.${asset}`]: { $gte: qtyUnits } },
          { $inc: { cashCents: totalCents, [`holdings.${asset}`]: -qtyUnits } },
          { session }
        );
        if (updated.modifiedCount !== 1) throw Object.assign(new Error('Insufficient holdings'), { code: 'INSUFFICIENT_HOLDINGS', status: 400 });
      }
      const [order] = await Order.create([{
        userId: req.user.userId, symbol, side, qtyUnits,
        priceCents: market.priceCents, totalCents, idempotencyKey: key
      }], { session });
      await LedgerEntry.create([{
        userId: req.user.userId, kind: side, asset,
        amount: qtyUnits, cashDeltaCents: side === 'BUY' ? -totalCents : totalCents,
        orderId: order._id, idempotencyKey: `trade:${key}`
      }], { session });
      result = order.toObject();
    });
    res.status(201).json({ order: result });
  } catch (e) { next(e); } finally { await session.endSession(); }
});

router.get('/', async (req, res, next) => {
  try {
    const orders = await Order.find({ userId: req.user.userId }).sort({ createdAt: -1 }).limit(50).lean();
    res.json({ orders });
  } catch (e) { next(e); }
});
export default router;
