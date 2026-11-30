import { Router } from 'express';
import mongoose from 'mongoose';
import { requireAuth } from '../middleware/auth.js';
import { Wallet } from '../models/Wallet.js';
import { LedgerEntry } from '../models/LedgerEntry.js';
import { usdToCents } from '../lib/money.js';

const router = Router();
router.use(requireAuth);

router.post('/deposit', async (req, res, next) => {
  const session = await mongoose.startSession();
  try {
    const key = req.get('Idempotency-Key');
    if (!key || key.length > 120) return res.status(400).json({ error: { code: 'IDEMPOTENCY_KEY_REQUIRED', message: 'Send Idempotency-Key header' } });
    const cents = usdToCents(req.body?.amountUsd);
    if (cents > 10_000_00) throw Object.assign(new Error('Single deposit limit is $10,000'), { status: 400 });
    let wallet;
    await session.withTransaction(async () => {
      const existing = await LedgerEntry.findOne({ userId: req.user.userId, idempotencyKey: key }).session(session);
      if (existing) { wallet = await Wallet.findOne({ userId: req.user.userId }).session(session).lean(); return; }
      wallet = await Wallet.findOneAndUpdate(
        { userId: req.user.userId },
        { $inc: { cashCents: cents, depositedCents: cents } },
        { new: true, session }
      );
      if (!wallet) throw Object.assign(new Error('Wallet not found'), { status: 404 });
      await LedgerEntry.create([{ userId: req.user.userId, kind: 'DEPOSIT', amount: cents, cashDeltaCents: cents, idempotencyKey: key }], { session });
    });
    res.json({ wallet, message: 'Deposit applied (simulated funds)' });
  } catch (e) { next(e); } finally { await session.endSession(); }
});

router.get('/ledger', async (req, res, next) => {
  try {
    const limit = Math.min(Math.max(Number(req.query.limit) || 20, 1), 100);
    const entries = await LedgerEntry.find({ userId: req.user.userId }).sort({ _id: -1 }).limit(limit).lean();
    res.json({ entries });
  } catch (e) { next(e); }
});
export default router;
