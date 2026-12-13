function notFound(req, res) {
  res.status(404).json({ success: false, message: `Route not found: ${req.method} ${req.originalUrl}` });
}

// Express 5 forwards errors from async handlers here automatically.
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  let status = err.statusCode || 500;
  let message = err.message || 'Something went wrong';

  if (err.name === 'ValidationError') {
    status = 400;
    message = Object.values(err.errors).map((e) => e.message).join(', ');
  } else if (err.name === 'CastError') {
    status = 400;
    message = 'Invalid ID';
  } else if (err.code === 11000) {
    status = 409;
    const fields = Object.keys(err.keyPattern || {});
    if (fields.includes('email')) message = 'This email is already registered';
    else if (fields.includes('rollNo')) message = 'This roll number is already registered';
    else if (fields.includes('drive')) message = 'You have already applied to this drive';
    else message = 'Duplicate entry';
  } else if (err.type === 'entity.parse.failed') {
    status = 400;
    message = 'Invalid JSON in request body';
  }

  if (status >= 500) {
    console.error(err);
    if (process.env.NODE_ENV === 'production') message = 'Server error. Please try again.';
  }
  res.status(status).json({ success: false, message, ...(err.details ? { details: err.details } : {}) });
}

module.exports = { notFound, errorHandler };
