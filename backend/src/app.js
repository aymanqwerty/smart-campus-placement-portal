const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const { notFound, errorHandler } = require('./middleware/error');
const routes = require('./routes');

const app = express();

// CLIENT_URL can hold one or more comma-separated frontend URLs. If it is empty, all origins are allowed.
const allowedOrigins = (process.env.CLIENT_URL || '')
  .split(',')
  .map((s) => s.trim().replace(/\/$/, ''))
  .filter(Boolean);

app.use(helmet());
app.use(cors({ origin: allowedOrigins.length ? allowedOrigins : true }));
app.use(express.json({ limit: '1mb' }));
if (process.env.NODE_ENV !== 'test') app.use(morgan('dev'));

app.get('/', (req, res) => {
  res.json({ name: 'Smart Campus Placement Portal API', status: 'running' });
});

// Connect to the database before any API route runs (needed on serverless hosts)
app.use('/api', async (req, res, next) => {
  await connectDB();
  next();
});

app.get('/api/health', (req, res) => {
  res.json({ success: true, status: 'ok', database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected' });
});

app.use('/api/auth', routes.authRoutes);
app.use('/api/public', routes.publicRoutes);
app.use('/api/student', routes.studentRoutes);
app.use('/api/recruiter', routes.recruiterRoutes);
app.use('/api/staff', routes.staffRoutes);
app.use('/api/admin', routes.adminRoutes);
app.use('/api', routes.commonRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
