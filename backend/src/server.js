const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
require('dotenv').config();

const { seed } = require('./seeds/seedData');
const authRoutes = require('./routes/authRoutes');
const departmentRoutes = require('./routes/departmentRoutes');
const sectionRoutes = require('./routes/sectionRoutes');
const userRoutes = require('./routes/userRoutes');
const projectRoutes = require('./routes/projectRoutes');
const analyticsRoutes = require('./routes/analyticsRoutes');
const taskRoutes = require('./routes/taskRoutes');
const reportRoutes = require('./routes/reportRoutes');
const kpiRoutes = require('./routes/kpiRoutes');
const courseRoutes = require('./routes/courseRoutes');
const databaseRoutes = require('./routes/databaseRoutes');
const salaryCodeRoutes = require('./routes/salaryCodeRoutes');
const contentRoutes = require('./routes/contentRoutes');
const timetableRoutes = require('./routes/timetableRoutes');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/departments', departmentRoutes);
app.use('/api/sections', sectionRoutes);
app.use('/api/users', userRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/kpis', kpiRoutes);
app.use('/api/courses', courseRoutes);
app.use('/api/database', databaseRoutes);
app.use('/api/salary-codes', salaryCodeRoutes);
app.use('/api/content', contentRoutes);
app.use('/api/timetables', timetableRoutes);

// Healthcheck
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ONLINE',
    system: 'SLITA Information System (SIS)',
    version: '2.0.0-institutional',
    timestamp: new Date().toISOString()
  });
});

// Global Error Handler
app.use((err, req, res, next) => {
  console.error('Unhandled Application Error:', err);
  res.status(500).json({
    error: 'Internal Server Error',
    message: err.message
  });
});

// Boot and seed
async function startServer() {
  try {
    console.log('--- Initializing SLITA Backend Services ---');
    await seed();
    app.listen(PORT, () => {
      console.log(`SLITA Backend API service successfully listening on http://localhost:${PORT}`);
      console.log(`Healthcheck endpoint: http://localhost:${PORT}/api/health`);
    });
  } catch (err) {
    console.error('Fatal initialization error:', err);
    process.exit(1);
  }
}

startServer();
