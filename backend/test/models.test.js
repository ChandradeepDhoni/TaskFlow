const { test } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const User = require('../models/User');
const Task = require('../models/Task');
const serializeTask = require('../utils/taskSerializer');

test('user model requires normalized account fields and hides password hashes by default', async () => {
    const user = new User({ name: '  Task User  ', email: 'TASK@example.test', passwordHash: 'bcrypt-hash' });
    await user.validate();
    assert.equal(user.name, 'Task User');
    assert.equal(user.email, 'task@example.test');
    assert.equal(User.schema.path('passwordHash').options.select, false);
    assert.equal(User.schema.path('email').options.unique, true);
});

test('task model stores an owner relationship and validates status and priority', async () => {
    const userId = new mongoose.Types.ObjectId();
    const task = new Task({ title: 'Persist this task', userId, status: 'In Progress', priority: 'High' });
    await task.validate();
    assert.equal(task.userId.toString(), userId.toString());
    assert.equal(Task.schema.path('userId').options.ref, 'User');

    const invalid = new Task({ title: 'Bad status', userId, status: 'Later', priority: 'Urgent' });
    await assert.rejects(invalid.validate(), mongoose.Error.ValidationError);
});

test('task serializer keeps the existing API response field names', () => {
    const userId = new mongoose.Types.ObjectId();
    const task = new Task({ _id: new mongoose.Types.ObjectId(), title: 'Response shape', userId, dueDate: '2027-01-20', createdAt: new Date('2026-12-26T00:00:00.000Z') });
    const json = serializeTask(task);
    assert.equal(json.id, task._id.toString());
    assert.equal(json.userId, userId.toString());
    assert.equal(json.dueDate, '2027-01-20');
    assert.equal(typeof json.createdAt, 'string');
});
