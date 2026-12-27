const mongoose = require('mongoose');

const revokedTokenSchema = new mongoose.Schema({
    tokenHash: { type: String, required: true, unique: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    expiresAt: { type: Date, required: true, expires: 0 }
}, { timestamps: { createdAt: true, updatedAt: false } });

module.exports = mongoose.model('RevokedToken', revokedTokenSchema);
