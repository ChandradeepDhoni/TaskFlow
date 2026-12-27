const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createRateLimitMiddleware } = require('../middleware/rateLimitMiddleware');

function invoke(middleware, { ip = '192.0.2.1', email = 'user@example.test' } = {}) {
    let nextCalled = false;
    let statusCode;
    let responseBody;
    const headers = {};
    const req = { ip, body: email === undefined ? {} : { email } };
    const res = {
        set(name, value) { headers[name] = value; return this; },
        status(code) { statusCode = code; return this; },
        json(body) { responseBody = body; return this; }
    };
    middleware(req, res, () => { nextCalled = true; });
    return { nextCalled, statusCode, responseBody, headers };
}

test('checks the IP quota before creating another email bucket', () => {
    const middleware = createRateLimitMiddleware({ ipLimit: 1, emailLimit: 5, maxBuckets: 2 });
    assert.equal(invoke(middleware, { email: 'first@example.test' }).nextCalled, true);

    const limited = invoke(middleware, { email: 'different@example.test' });
    assert.equal(limited.nextCalled, false);
    assert.equal(limited.statusCode, 429);
    assert.equal(limited.headers['Retry-After'] !== undefined, true);
});

test('refuses new buckets when the bounded store is full', () => {
    const middleware = createRateLimitMiddleware({ ipLimit: 10, emailLimit: 10, maxBuckets: 2 });
    assert.equal(invoke(middleware, { ip: '192.0.2.1', email: 'one@example.test' }).nextCalled, true);

    const full = invoke(middleware, { ip: '192.0.2.2', email: 'two@example.test' });
    assert.equal(full.nextCalled, false);
    assert.equal(full.statusCode, 503);
    assert.equal(full.responseBody.message, 'Request protection is temporarily unavailable. Please try again later.');
});

test('applies the email quota across IP addresses', () => {
    const middleware = createRateLimitMiddleware({ ipLimit: 10, emailLimit: 1, maxBuckets: 10 });
    assert.equal(invoke(middleware, { ip: '192.0.2.1', email: 'shared@example.test' }).nextCalled, true);

    const limited = invoke(middleware, { ip: '192.0.2.2', email: 'SHARED@example.test' });
    assert.equal(limited.nextCalled, false);
    assert.equal(limited.statusCode, 429);
});
