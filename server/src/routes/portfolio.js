import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { Wallet } from '../models/Wallet.js';
import { getPrices } from '../services/marketService.js';

const router = Router();
router.get('/portfolio', requireAuth, async (req, res, next) => {
  try {
    const wallet = await Wallet.findOne({ userId: req.user.userId }).lean();
    if (!wallet) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Wallet not found' } });
    const holdings = wallet.holdings || {};
    const prices = getPrices();
    const positions = Object.entries(holdings instanceof Map ? Object.fromEntries(holdings) : holdings)
      .filter(([, units]) => units > 0)
      .map(([asset, units]) => {
        const quote = prices.find((p) => p.symbol === `${asset}USDT`);
        return { asset, units, quantity: units / 100_000_000, priceUsd: quote?.priceUsd ?? null,
          valueUsd: quote ? (units / 100_000_000) * quote.priceUsd : null };
      });
    const marketValue = positions.reduce((sum, p) => sum + (p.valueUsd || 0), 0);
    res.json({ cashUsd: wallet.cashCents / 100, depositedUsd: wallet.depositedCents / 100,
      positions, marketValueUsd: marketValue, totalValueUsd: wallet.cashCents / 100 + marketValue });
  } catch (e) { next(e); }
});
export default router;
