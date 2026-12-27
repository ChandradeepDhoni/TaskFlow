function serializeTask(task) {
    return {
        id: task._id.toString(),
        title: task.title,
        description: task.description,
        assignedTo: task.assignedTo,
        status: task.status,
        priority: task.priority,
        dueDate: task.dueDate ? task.dueDate.toISOString().slice(0, 10) : null,
        createdAt: task.createdAt.toISOString(),
        userId: task.userId.toString()
    };
}

module.exports = serializeTask;
