const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const express = require('express');
const { connectDB } = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const taskRoutes = require('./routes/taskRoutes');
const { notFound, errorHandler } = require('./middleware/errorMiddleware');

const app = express();
const PORT = Number(process.env.PORT) || 5000;

app.use(express.json({ limit: '100kb' }));
app.get('/', (req, res) => res.json({ message: 'TaskFlow API is running.' }));
app.use('/api/auth', authRoutes);
app.use('/api/tasks', taskRoutes);
app.use(notFound);
app.use(errorHandler);

async function startServer() {
    await connectDB();
    const server = app.listen(PORT, () => console.log(`TaskFlow API listening on port ${PORT}.`));
    server.on('error', (error) => {
        console.error('Failed to start Express server:', error.message);
        process.exitCode = 1;
    });
    return server;
}

if (require.main === module) {
    startServer().catch((error) => {
        console.error('Backend startup failed:', error.message);
        process.exitCode = 1;
    });
}

module.exports = app;
