const mongoose = require('mongoose');

function collectDriverErrors(rootError) {
    const queue = [rootError];
    const found = [];
    const seen = new Set();

    while (queue.length && found.length < 20) {
        const error = queue.shift();
        if (!error || (typeof error !== 'object' && typeof error !== 'function') || seen.has(error)) continue;
        seen.add(error);
        found.push(error);

        for (const nested of [error.cause, error.reason, error.error]) {
            if (nested && typeof nested === 'object') queue.push(nested);
        }

        const servers = error.reason?.servers;
        if (servers instanceof Map) {
            for (const server of servers.values()) {
                if (server?.error) queue.push(server.error);
            }
        }
    }

    return found;
}

function classifyMongoError(rootError) {
    const errors = collectDriverErrors(rootError);
    const details = errors.map((error) => ({
        name: String(error.name || ''),
        code: String(error.code ?? ''),
        message: String(error.message || '')
    }));
    const allText = details.map(({ name, code, message }) => `${name} ${code} ${message}`).join(' ');

    let category;
    let sanitizedMessage;
    if (/authentication|bad auth|auth failed|scram|code\s*18/i.test(allText)) {
        category = 'Authentication';
        sanitizedMessage = 'MongoDB rejected the supplied authentication details.';
    } else if (/not authorized|unauthorized|code\s*13/i.test(allText)) {
        category = 'Authorization';
        sanitizedMessage = 'The MongoDB user does not have permission for this operation.';
    } else if (/TLS|SSL|certificate|CERT_|ERR_TLS|ERR_SSL|handshake|unable to verify|self.signed/i.test(allText)) {
        category = 'TLS';
        sanitizedMessage = 'The TLS handshake or certificate validation failed.';
    } else if (/ENOTFOUND|EAI_AGAIN|SERVFAIL|NXDOMAIN|getaddrinfo/i.test(allText)) {
        category = 'DNS';
        sanitizedMessage = 'The database server address could not be resolved.';
    } else if (/ECONNREFUSED/i.test(allText)) {
        category = 'Connection refused';
        sanitizedMessage = 'The remote database endpoint refused the connection.';
    } else if (/ECONNRESET|EPIPE/i.test(allText)) {
        category = 'Connection reset';
        sanitizedMessage = 'The remote endpoint closed the connection unexpectedly.';
    } else if (/ETIMEDOUT|ESOCKETTIMEDOUT|server selection timed out|timed out/i.test(allText)) {
        category = 'Timeout';
        sanitizedMessage = 'A connection to the database could not be established before the timeout.';
    } else {
        category = 'Other';
        sanitizedMessage = 'The database connection failed; raw driver details were withheld.';
    }

    const selected = details.find(({ name, code, message }) =>
        /TLS|SSL|CERT_|ERR_TLS|ERR_SSL|handshake|ENOTFOUND|EAI_AGAIN|SERVFAIL|NXDOMAIN|ECONNREFUSED|ECONNRESET|EPIPE|ETIMEDOUT|ESOCKETTIMEDOUT|authentication|unauthorized/i.test(`${name} ${code} ${message}`)
    ) || details[0] || {};
    const safeToken = (value) => /^[a-z0-9_]+$/i.test(value) ? value.slice(0, 80) : 'unavailable';

    return {
        category,
        errorName: safeToken(selected.name || ''),
        errorCode: /^(?:[a-z0-9_]+|\d+)$/i.test(selected.code || '') ? String(selected.code).slice(0, 80) : 'unavailable',
        sanitizedMessage
    };
}

async function connectDB({ uri = process.env.MONGO_URI, dbName = process.env.MONGO_DB_NAME } = {}) {
    if (!uri) {
        throw new Error('MONGO_URI is not configured. Add the Atlas connection string to backend/.env.');
    }

    try {
        await mongoose.connect(uri, {
            ...(dbName ? { dbName } : {}),
            serverSelectionTimeoutMS: 10000
        });
        console.log('MongoDB connected successfully.');
    } catch (error) {
        // Log only allow-listed error fields and a fixed safe message. Never log raw driver details or the URI.
        console.error('MongoDB connection diagnostic:', JSON.stringify(classifyMongoError(error)));
        throw new Error('MongoDB connection failed. Check Atlas network access, database user permissions, and backend/.env configuration.');
    }
}

async function disconnectDB() {
    if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
}

module.exports = { connectDB, disconnectDB };
