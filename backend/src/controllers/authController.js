const jwt = require('jsonwebtoken');
const User = require('../models/User');
const StudentProfile = require('../models/StudentProfile');
const Company = require('../models/Company');
const ApiError = require('../utils/ApiError');
const { notifyAdmins } = require('../utils/notify');

function signToken(user) {
  return jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });
}

// User data plus the role-specific summary the frontend needs on every page
async function sessionUser(user) {
  const data = user.toJSON();
  if (user.role === 'student') {
    const p = await StudentProfile.findOne({ user: user._id }).select('rollNo branch isVerified').lean();
    data.profile = p ? { _id: p._id, rollNo: p.rollNo, branch: p.branch, isVerified: p.isVerified } : null;
  } else if (user.role === 'recruiter') {
    const c = await Company.findOne({ user: user._id }).select('name isApproved').lean();
    data.company = c ? { _id: c._id, name: c.name, isApproved: c.isApproved } : null;
  }
  return data;
}

// POST /api/auth/register   (students and recruiters; the TPO account is created by the seed script)
async function register(req, res) {
  const body = req.body || {};
  const { role = 'student', name, email, password, phone } = body;
  if (!['student', 'recruiter'].includes(role)) throw new ApiError(400, 'You can register only as a student or a recruiter');
  if (!name || !email || !password) throw new ApiError(400, 'Name, email and password are required');
  if (String(password).length < 6) throw new ApiError(400, 'Password must be at least 6 characters');
  if (await User.exists({ email: String(email).toLowerCase().trim() })) throw new ApiError(409, 'This email is already registered');

  const user = new User({ name, email, password, phone: phone || '', role });
  let extra;
  if (role === 'student') {
    extra = new StudentProfile({
      user: user._id,
      rollNo: body.rollNo,
      branch: body.branch,
      graduationYear: Number(body.graduationYear),
      cgpa: Number(body.cgpa),
      backlogs: Number(body.backlogs || 0),
    });
    if (body.rollNo && (await StudentProfile.exists({ rollNo: String(body.rollNo).toUpperCase().trim() }))) {
      throw new ApiError(409, 'This roll number is already registered');
    }
  } else {
    extra = new Company({ user: user._id, name: body.companyName, website: body.website || '', industry: body.industry || '', location: body.location || '' });
  }

  // Validate both documents first so a bad form creates nothing
  await Promise.all([user.validate(), extra.validate()]);
  await user.save();
  try {
    await extra.save();
  } catch (err) {
    await User.deleteOne({ _id: user._id });
    throw err;
  }

  if (role === 'recruiter') {
    await notifyAdmins('New recruiter registration', `${extra.name} is waiting for approval`, '/admin/recruiters');
  }
  res.status(201).json({ success: true, token: signToken(user), user: await sessionUser(user) });
}

// POST /api/auth/login
async function login(req, res) {
  const { email, password } = req.body || {};
  if (!email || !password) throw new ApiError(400, 'Email and password are required');
  const user = await User.findOne({ email: String(email).toLowerCase().trim() }).select('+password');
  if (!user || !(await user.matchPassword(String(password)))) throw new ApiError(401, 'Invalid email or password');
  if (!user.isActive) throw new ApiError(403, 'Your account has been blocked. Please contact the placement cell.');
  res.json({ success: true, token: signToken(user), user: await sessionUser(user) });
}

// GET /api/auth/me
async function me(req, res) {
  res.json({ success: true, user: await sessionUser(req.user) });
}

// PUT /api/auth/password
async function changePassword(req, res) {
  const { currentPassword, newPassword } = req.body || {};
  if (!currentPassword || !newPassword) throw new ApiError(400, 'Current and new password are required');
  if (String(newPassword).length < 6) throw new ApiError(400, 'New password must be at least 6 characters');
  const user = await User.findById(req.user._id).select('+password');
  if (!(await user.matchPassword(String(currentPassword)))) throw new ApiError(400, 'Current password is incorrect');
  user.password = newPassword;
  await user.save();
  res.json({ success: true, message: 'Password changed successfully' });
}

module.exports = { register, login, me, changePassword, sessionUser };
