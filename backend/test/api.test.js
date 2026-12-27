require('../server'); // Loads backend/.env without printing its contents.

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('crypto');
const app = require('../server');
const { connectDB, disconnectDB } = require('../config/db');
const User = require('../models/User');
const Task = require('../models/Task');
const RevokedToken = require('../models/RevokedToken');

const mongoTestUri = process.env.MONGO_TEST_URI;
const mongoTestDbName = process.env.MONGO_TEST_DB_NAME || 'taskflow_test';

test('MongoDB-backed API registration, auth, tasks, filters, and dashboard', {
    skip: !mongoTestUri && 'Set MONGO_TEST_URI to a separate MongoDB test database to run integration tests.'
}, async () => {
    const suffix = randomUUID();
    const firstEmail = `taskflow-${suffix}@example.test`;
    const secondEmail = `other-${suffix}@example.test`;
    const userIds = [];
    let server;

    async function request(path, { method = 'GET', body, token } = {}) {
        const response = await fetch(`http://127.0.0.1:${server.address().port}${path}`, {
            method,
            headers: {
                ...(body ? { 'Content-Type': 'application/json' } : {}),
                ...(token ? { Authorization: `Bearer ${token}` } : {})
            },
            ...(body ? { body: JSON.stringify(body) } : {})
        });
        return { status: response.status, data: await response.json() };
    }

    try {
        await connectDB({ uri: mongoTestUri, dbName: mongoTestDbName });
        await Promise.all([User.init(), Task.init(), RevokedToken.init()]);
        server = app.listen(0);
        await new Promise((resolve) => server.once('listening', resolve));

        assert.equal((await request('/api/auth/register', {
            method: 'POST', body: { name: 'A', email: 'invalid', password: 'short' }
        })).status, 400);
        assert.equal((await request('/api/auth/login', {
            method: 'POST', body: { email: 'invalid', password: 'short' }
        })).status, 400);

        const registration = await request('/api/auth/register', {
            method: 'POST',
            body: { name: 'Database Test User', email: firstEmail, password: 'database-test-pass-123' }
        });
        assert.equal(registration.status, 201);
        userIds.push(registration.data.user.id);
        assert.equal(Object.hasOwn(registration.data.user, 'password'), false);
        assert.equal(Object.hasOwn(registration.data.user, 'passwordHash'), false);
        const firstUser = await User.findOne({ email: firstEmail }).select('+passwordHash');
        assert.ok(firstUser);
        assert.match(firstUser.passwordHash, /^\$2[aby]\$/);

        const login = await request('/api/auth/login', {
            method: 'POST',
            body: { email: firstEmail, password: 'database-test-pass-123' }
        });
        assert.equal(login.status, 200);
        const token = login.data.token;
        assert.equal((await request('/api/auth/me', { token })).data.user.id, firstUser._id.toString());
        assert.equal((await request('/api/tasks', {
            method: 'POST', token, body: { title: 'Invalid task', status: 'Not a status' }
        })).status, 400);

        const firstTask = await request('/api/tasks', {
            method: 'POST', token,
            body: { title: 'Persist release plan', description: 'Stored in MongoDB', assignedTo: 'Alex', status: 'To Do', priority: 'High', dueDate: '2027-01-20' }
        });
        const secondTask = await request('/api/tasks', {
            method: 'POST', token,
            body: { title: 'Review migration', assignedTo: 'Sam', status: 'In Progress', priority: 'Medium' }
        });
        const thirdTask = await request('/api/tasks', {
            method: 'POST', token,
            body: { title: 'Ship release summary', assignedTo: 'Alex', status: 'Completed', priority: 'High' }
        });
        assert.equal(firstTask.status, 201);
        assert.equal(secondTask.status, 201);
        assert.equal(thirdTask.status, 201);
        const firstTaskId = firstTask.data.task.id;
        assert.ok(await Task.findById(firstTaskId));
        assert.equal((await request(`/api/tasks/${firstTaskId}`, { token })).data.task.title, 'Persist release plan');

        const secondRegistration = await request('/api/auth/register', {
            method: 'POST',
            body: { name: 'Other Database User', email: secondEmail, password: 'database-test-pass-456' }
        });
        assert.equal(secondRegistration.status, 201);
        userIds.push(secondRegistration.data.user.id);
        const secondUser = await User.findOne({ email: secondEmail });
        assert.equal((await request(`/api/tasks/${firstTaskId}`, { token: secondRegistration.data.token })).status, 404);

        const updated = await request(`/api/tasks/${firstTaskId}`, {
            method: 'PATCH', token,
            body: { title: 'Persisted release plan updated', status: 'Completed' }
        });
        assert.equal(updated.status, 200);
        assert.equal(updated.data.task.status, 'Completed');
        assert.equal(updated.data.task.userId, firstUser._id.toString());

        const filtered = await request('/api/tasks?search=updated&status=Completed&priority=High&assignedTo=alex', { token });
        assert.equal(filtered.status, 200);
        assert.equal(filtered.data.count, 1);
        assert.equal((await request('/api/tasks?status=In%20Progress', { token })).data.count, 1);

        assert.equal((await request(`/api/tasks/${thirdTask.data.task.id}`, { method: 'DELETE', token })).status, 200);
        assert.equal((await request(`/api/tasks/${thirdTask.data.task.id}`, { token })).status, 404);
        assert.deepEqual((await request('/api/tasks/dashboard', { token })).data, {
            totalTasks: 2, toDo: 0, inProgress: 1, completed: 1, highPriority: 1
        });
        assert.equal((await request('/api/auth/register', {
            method: 'POST',
            body: { name: 'Duplicate User', email: firstEmail, password: 'database-test-pass-123' }
        })).status, 409);

        assert.equal((await request('/api/auth/logout', { method: 'POST', token })).status, 200);
        assert.equal((await request('/api/tasks', { token })).status, 401);
        assert.ok(await Task.findById(firstTaskId), 'task remains stored after other database operations');
    } finally {
        if (userIds.length) {
            await Promise.all([
                Task.deleteMany({ userId: { $in: userIds } }),
                RevokedToken.deleteMany({ userId: { $in: userIds } }),
                User.deleteMany({ _id: { $in: userIds } })
            ]).catch(() => {});
        }
        if (server) await new Promise((resolve) => server.close(resolve));
        await disconnectDB();
    }
});
