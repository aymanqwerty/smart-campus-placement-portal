const jwt = require('jsonwebtoken');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');

// Reads "Authorization: Bearer <token>", verifies it and attaches the user to req.user
async function protect(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) throw new ApiError(401, 'Please login to continue');

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    throw new ApiError(401, 'Session expired, please login again');
  }

  const user = await User.findById(decoded.id);
  if (!user) throw new ApiError(401, 'Account no longer exists');
  if (!user.isActive) throw new ApiError(403, 'Your account has been blocked. Please contact the admin.');

  req.user = user;
  next();
}

// Role-based access: authorize('admin'), authorize('recruiter', 'admin'), ...
function authorize(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      throw new ApiError(403, 'You do not have permission to do this');
    }
    next();
  };
}

module.exports = { protect, authorize };
