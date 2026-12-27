const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { createHash } = require('crypto');
const jwtSecret = require('../config/security');
const User = require('../models/User');
const RevokedToken = require('../models/RevokedToken');
const authMiddleware = require('../middleware/authMiddleware');
const rateLimitMiddleware = require('../middleware/rateLimitMiddleware');
const asyncHandler = require('../utils/asyncHandler');

const router = express.Router();
const safeUser = (user) => ({
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    createdAt: user.createdAt.toISOString()
});
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const createToken = (user) => jwt.sign({ sub: user.id }, jwtSecret, { expiresIn: '1d' });

router.post('/register', rateLimitMiddleware, asyncHandler(async (req, res) => {
    const { name, email, password } = req.body || {};
    if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 80) return res.status(400).json({ message: 'Name must be between 2 and 80 characters.' });
    if (typeof email !== 'string' || !emailPattern.test(email.trim()) || email.trim().length > 254) return res.status(400).json({ message: 'Enter a valid email address.' });
    if (typeof password !== 'string' || password.length < 8 || password.length > 128) return res.status(400).json({ message: 'Password must be between 8 and 128 characters.' });
    const normalizedEmail = email.trim().toLowerCase();
    if (await User.exists({ email: normalizedEmail })) return res.status(409).json({ message: 'An account with this email already exists.' });
    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({ name: name.trim(), email: normalizedEmail, passwordHash });
    return res.status(201).json({ user: safeUser(user), token: createToken(user) });
}));

router.post('/login', rateLimitMiddleware, asyncHandler(async (req, res) => {
    const { email, password } = req.body || {};
    if (typeof email !== 'string' || !emailPattern.test(email.trim()) || typeof password !== 'string') return res.status(400).json({ message: 'A valid email and password are required.' });
    const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+passwordHash');
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) return res.status(401).json({ message: 'Email or password is incorrect.' });
    return res.json({ user: safeUser(user), token: createToken(user) });
}));

router.post('/logout', authMiddleware, asyncHandler(async (req, res) => {
    const payload = jwt.decode(req.token);
    const tokenHash = createHash('sha256').update(req.token).digest('hex');
    await RevokedToken.updateOne({ tokenHash }, {
        tokenHash,
        userId: req.user._id,
        expiresAt: new Date(payload.exp * 1000)
    }, { upsert: true });
    res.json({ message: 'Logged out successfully.' });
}));

router.get('/me', authMiddleware, (req, res) => res.json({ user: safeUser(req.user) }));

module.exports = router;
