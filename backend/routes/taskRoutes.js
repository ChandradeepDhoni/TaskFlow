const express = require('express');
const mongoose = require('mongoose');
const Task = require('../models/Task');
const authMiddleware = require('../middleware/authMiddleware');
const asyncHandler = require('../utils/asyncHandler');
const serializeTask = require('../utils/taskSerializer');

const router = express.Router();
router.use(authMiddleware);
const statuses = ['To Do', 'In Progress', 'Completed'];
const priorities = ['Low', 'Medium', 'High'];
const fields = ['title', 'description', 'assignedTo', 'status', 'priority', 'dueDate'];
const isValidDate = (value) => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00.000Z`)) && new Date(`${value}T00:00:00.000Z`).toISOString().slice(0, 10) === value;

function validateTask(input, partial = false) {
    const errors = [];
    if (!partial || input.title !== undefined) {
        if (typeof input.title !== 'string' || input.title.trim().length < 1 || input.title.trim().length > 200) errors.push('Title must be between 1 and 200 characters.');
    }
    if (input.description !== undefined && (typeof input.description !== 'string' || input.description.length > 5000)) errors.push('Description must be a string of at most 5000 characters.');
    if (input.assignedTo !== undefined && (typeof input.assignedTo !== 'string' || input.assignedTo.trim().length > 100)) errors.push('Assigned team member must be a string of at most 100 characters.');
    if (input.status !== undefined && !statuses.includes(input.status)) errors.push(`Status must be one of: ${statuses.join(', ')}.`);
    if (input.priority !== undefined && !priorities.includes(input.priority)) errors.push(`Priority must be one of: ${priorities.join(', ')}.`);
    if (input.dueDate !== undefined && input.dueDate !== null && input.dueDate !== '' && !isValidDate(input.dueDate)) errors.push('Due date must be a valid date in YYYY-MM-DD format.');
    const unknown = Object.keys(input).filter((key) => !fields.includes(key));
    if (unknown.length) errors.push(`Unknown field(s): ${unknown.join(', ')}.`);
    return errors;
}

function taskValues(body) {
    const result = {};
    for (const field of fields) if (body[field] !== undefined) result[field] = body[field];
    if (result.title !== undefined) result.title = result.title.trim();
    if (result.assignedTo !== undefined) result.assignedTo = result.assignedTo.trim();
    if (result.description !== undefined) result.description = result.description.trim();
    if (result.dueDate === '') result.dueDate = null;
    return result;
}

router.get('/dashboard', asyncHandler(async (req, res) => {
    const userId = req.user._id;
    const [totalTasks, toDo, inProgress, completed, highPriority] = await Promise.all([
        Task.countDocuments({ userId }),
        Task.countDocuments({ userId, status: 'To Do' }),
        Task.countDocuments({ userId, status: 'In Progress' }),
        Task.countDocuments({ userId, status: 'Completed' }),
        Task.countDocuments({ userId, priority: 'High' })
    ]);
    res.json({ totalTasks, toDo, inProgress, completed, highPriority });
}));

router.get('/', asyncHandler(async (req, res) => {
    const { search, status, priority, assignedTo } = req.query;
    if ([search, status, priority, assignedTo].some((value) => value !== undefined && typeof value !== 'string')) return res.status(400).json({ message: 'Search and filter values must be single strings.' });
    if (status && !statuses.includes(status)) return res.status(400).json({ message: `Status must be one of: ${statuses.join(', ')}.` });
    if (priority && !priorities.includes(priority)) return res.status(400).json({ message: `Priority must be one of: ${priorities.join(', ')}.` });
    const query = { userId: req.user._id };
    if (search?.trim()) query.title = { $regex: search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
    if (status) query.status = status;
    if (priority) query.priority = priority;
    if (assignedTo?.trim()) query.assignedTo = { $regex: assignedTo.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
    const result = await Task.find(query).sort({ createdAt: -1 });
    res.json({ tasks: result.map(serializeTask), count: result.length });
}));

router.post('/', asyncHandler(async (req, res) => {
    const body = req.body || {};
    const errors = validateTask(body);
    if (errors.length) return res.status(400).json({ message: 'Task data is invalid.', errors });
    const task = await Task.create({ ...taskValues(body), userId: req.user._id });
    return res.status(201).json({ task: serializeTask(task) });
}));

router.get('/:id', asyncHandler(async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Task not found.' });
    const task = await Task.findOne({ _id: req.params.id, userId: req.user._id });
    return task ? res.json({ task: serializeTask(task) }) : res.status(404).json({ message: 'Task not found.' });
}));

async function updateTask(req, res) {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Task not found.' });
    const body = req.body || {};
    const errors = validateTask(body, true);
    if (errors.length) return res.status(400).json({ message: 'Task data is invalid.', errors });
    const task = await Task.findOneAndUpdate(
        { _id: req.params.id, userId: req.user._id },
        { $set: taskValues(body) },
        { new: true, runValidators: true }
    );
    return task ? res.json({ task: serializeTask(task) }) : res.status(404).json({ message: 'Task not found.' });
}

router.put('/:id', asyncHandler(updateTask));
router.patch('/:id', asyncHandler(updateTask));

router.delete('/:id', asyncHandler(async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Task not found.' });
    const task = await Task.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    if (!task) return res.status(404).json({ message: 'Task not found.' });
    return res.json({ message: 'Task deleted successfully.' });
}));

module.exports = router;
