const mongoose = require('mongoose');

const taskSchema = new mongoose.Schema({
    title: { type: String, required: true, trim: true, minlength: 1, maxlength: 200 },
    description: { type: String, default: '', maxlength: 5000 },
    assignedTo: { type: String, default: '', trim: true, maxlength: 100 },
    status: { type: String, enum: ['To Do', 'In Progress', 'Completed'], default: 'To Do', required: true },
    priority: { type: String, enum: ['Low', 'Medium', 'High'], default: 'Medium', required: true },
    dueDate: { type: Date, default: null },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true }
}, { timestamps: { createdAt: true, updatedAt: true } });

taskSchema.index({ userId: 1, createdAt: -1 });
taskSchema.index({ userId: 1, status: 1, priority: 1 });

module.exports = mongoose.model('Task', taskSchema);
