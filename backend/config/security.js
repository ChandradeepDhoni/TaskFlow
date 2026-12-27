const { randomBytes } = require('crypto');

// Local runs get a private key for this process. Set JWT_SECRET in the process
// environment when a stable key is needed; never put it in source control.
const jwtSecret = process.env.JWT_SECRET || randomBytes(32).toString('hex');

module.exports = jwtSecret;
