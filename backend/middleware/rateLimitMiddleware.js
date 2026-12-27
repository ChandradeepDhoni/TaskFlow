const { createHash } = require('crypto');

const WINDOW_MS = 15 * 60 * 1000;
const IP_LIMIT = 30;
const EMAIL_LIMIT = 5;
const MAX_BUCKETS = 10000;
const BACKEND_UNAVAILABLE = 'Request protection is temporarily unavailable. Please try again later.';

function bucketKey(type, value) {
    const hash = createHash('sha256').update(value).digest('hex');
    return `${type}:${hash}`;
}

function createRateLimitMiddleware({
    windowMs = WINDOW_MS,
    ipLimit = IP_LIMIT,
    emailLimit = EMAIL_LIMIT,
    maxBuckets = MAX_BUCKETS
} = {}) {
    const buckets = new Map();

    function removeExpired(now) {
        for (const [key, bucket] of buckets) {
            if (bucket.resetAt <= now) buckets.delete(key);
        }
    }

    function getOrCreateBucket(key, now) {
        let bucket = buckets.get(key);
        if (bucket) return bucket;
        if (buckets.size >= maxBuckets) return null;

        bucket = { count: 0, resetAt: now + windowMs };
        buckets.set(key, bucket);
        return bucket;
    }

    function reject(res, status, message, resetAt, now) {
        if (resetAt) res.set('Retry-After', String(Math.max(1, Math.ceil((resetAt - now) / 1000))));
        return res.status(status).json({ message });
    }

    return function rateLimitMiddleware(req, res, next) {
        const now = Date.now();
        removeExpired(now);

        const ip = req.ip || req.socket?.remoteAddress || 'unknown';
        const ipKey = bucketKey('ip', ip);
        let ipBucket = buckets.get(ipKey);

        // Check the IP quota before looking up or creating an email bucket.
        if (ipBucket && ipBucket.count >= ipLimit) {
            return reject(res, 429, 'Too many authentication attempts. Please try again later.', ipBucket.resetAt, now);
        }

        if (!ipBucket) {
            ipBucket = getOrCreateBucket(ipKey, now);
            if (!ipBucket) return reject(res, 503, BACKEND_UNAVAILABLE, null, now);
        }
        ipBucket.count += 1;

        const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
        if (email) {
            const emailKey = bucketKey('email', email);
            let emailBucket = buckets.get(emailKey);
            if (emailBucket && emailBucket.count >= emailLimit) {
                return reject(res, 429, 'Too many authentication attempts for this email. Please try again later.', emailBucket.resetAt, now);
            }

            if (!emailBucket) {
                emailBucket = getOrCreateBucket(emailKey, now);
                if (!emailBucket) return reject(res, 503, BACKEND_UNAVAILABLE, null, now);
            }
            emailBucket.count += 1;
        }

        return next();
    };
}

const rateLimitMiddleware = createRateLimitMiddleware();
rateLimitMiddleware.createRateLimitMiddleware = createRateLimitMiddleware;

module.exports = rateLimitMiddleware;
