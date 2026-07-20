import express from 'express';
import cors from 'cors';
import { config } from './config/index.js';
import uploadRoutes from './routes/upload.js';
import queryRoutes from './routes/query.js';
import healthRoutes from './routes/health.js';
import sessionRoutes from './routes/session.js';

const app = express();

// Enable CORS for development and clients
app.use(cors());

app.use(express.json());

// Routes
app.use('/', healthRoutes);
app.use('/', uploadRoutes);
app.use('/', queryRoutes);
app.use('/', sessionRoutes);

// Global error handler to ensure JSON responses on unexpected errors
app.use((err, req, res, next) => {
    console.error('Unhandled error:', err);
    res.status(500).json({ success: false, error: err?.message ?? 'Internal server error' });
});

app.listen(config.port, () => {
    console.log(`🚀 Server running on port ${config.port}`);
});