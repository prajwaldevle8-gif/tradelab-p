import { Router } from 'express';
import { getPrices } from '../services/marketService.js';
const router = Router();
router.get('/prices', (_req, res) => res.json({ prices: getPrices() }));
export default router;
