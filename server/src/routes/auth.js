import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';
import { Wallet } from '../models/Wallet.js';
import { env } from '../config/env.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
const publicUser = (user) => ({ id: user._id, name: user.name, email: user.email });

router.post('/register', async (req, res, next) => {
  try {
    const { name, email, password } = req.body || {};
    if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 40) throw Object.assign(new Error('Name must be 2-40 characters'), { status: 400 });
    if (typeof email !== 'string' || !/^\S+@\S+\.\S+$/.test(email)) throw Object.assign(new Error('Valid email required'), { status: 400 });
    if (typeof password !== 'string' || password.length < 8) throw Object.assign(new Error('Password must be at least 8 characters'), { status: 400 });
    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({ name: name.trim(), email, passwordHash });
    await Wallet.create({ userId: user._id });
    const token = jwt.sign({ userId: String(user._id) }, env.JWT_SECRET, { expiresIn: '7d' });
    res.status(201).json({ token, user: publicUser(user) });
  } catch (e) { next(e); }
});

router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body || {};
    const user = await User.findOne({ email: String(email || '').toLowerCase().trim() });
    if (!user || !(await bcrypt.compare(String(password || ''), user.passwordHash))) {
      return res.status(401).json({ error: { code: 'BAD_CREDENTIALS', message: 'Email or password is incorrect' } });
    }
    const token = jwt.sign({ userId: String(user._id) }, env.JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, user: publicUser(user) });
  } catch (e) { next(e); }
});

router.get('/me', requireAuth, async (req, res, next) => {
  try {
    const user = await User.findById(req.user.userId).select('name email');
    const wallet = await Wallet.findOne({ userId: req.user.userId }).lean();
    if (!user || !wallet) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'User not found' } });
    res.json({ user: publicUser(user), wallet });
  } catch (e) { next(e); }
});

export default router;
