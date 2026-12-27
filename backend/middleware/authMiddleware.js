const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const { createHash } = require('crypto');
const jwtSecret = require('../config/security');
const User = require('../models/User');
const RevokedToken = require('../models/RevokedToken');
const asyncHandler = require('../utils/asyncHandler');

const authMiddleware = asyncHandler(async (req, res, next) => {
    const header = req.get('authorization') || '';
    const [scheme, token] = header.split(' ');
    if (scheme !== 'Bearer' || !token) return res.status(401).json({ message: 'A valid bearer token is required.' });

    let payload;
    try {
        payload = jwt.verify(token, jwtSecret);
    } catch {
        return res.status(401).json({ message: 'Token is invalid or expired.' });
    }
    if (!mongoose.isValidObjectId(payload.sub)) return res.status(401).json({ message: 'Token is invalid or expired.' });

    const user = await User.findById(payload.sub);
    if (!user) return res.status(401).json({ message: 'User session is no longer valid.' });
    const tokenHash = createHash('sha256').update(token).digest('hex');
    if (await RevokedToken.exists({ tokenHash })) return res.status(401).json({ message: 'This session has been logged out.' });

    req.user = user;
    req.token = token;
    next();
});

module.exports = authMiddleware;
