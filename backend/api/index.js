// Entry point for Vercel: every request is handled by the Express app as a serverless function.
require('dotenv').config({ quiet: true });

module.exports = require('../src/app');
