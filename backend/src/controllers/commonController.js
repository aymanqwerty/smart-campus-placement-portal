const Company = require('../models/Company');
const Drive = require('../models/Drive');
const Application = require('../models/Application');
const StudentProfile = require('../models/StudentProfile');
const Announcement = require('../models/Announcement');
const Notification = require('../models/Notification');
const ApiError = require('../utils/ApiError');
const { formatDrive } = require('../utils/format');
const { todayIST } = require('../utils/time');

// GET /api/public/stats   (home page; no login needed)
async function publicStats(req, res) {
  const today = todayIST();
  const [companies, offersRows, students, drives] = await Promise.all([
    Company.countDocuments({ isApproved: true }),
    Application.find({ status: 'selected', offerCtc: { $gt: 0 } }).select('offerCtc student').lean(),
    StudentProfile.countDocuments({ isVerified: true }),
    Drive.find({ status: 'open', deadline: { $gte: today } }).populate('company', 'name').sort({ deadline: 1 }).limit(6),
  ]);
  const ctcs = offersRows.map((o) => o.offerCtc);
  res.json({
    success: true,
    stats: {
      companies,
      students,
      offers: ctcs.length,
      placedStudents: new Set(offersRows.map((o) => String(o.student))).size,
      highestCtc: ctcs.length ? Math.max(...ctcs) : 0,
      averageCtc: ctcs.length ? Math.round((ctcs.reduce((s, c) => s + c, 0) / ctcs.length) * 100) / 100 : 0,
      openDrives: await Drive.countDocuments({ status: 'open', deadline: { $gte: today } }),
    },
    drives: drives.map((d) => {
      const f = formatDrive(d);
      return { _id: f._id, title: f.title, type: f.type, ctc: f.ctc, stipend: f.stipend, location: f.location, deadline: f.deadline, company: { name: f.company?.name }, branches: f.eligibility.branches };
    }),
  });
}

// GET /api/announcements   (notices for the logged-in user's role)
async function announcements(req, res) {
  const audience = req.user.role === 'student' ? ['all', 'students'] : req.user.role === 'recruiter' ? ['all', 'recruiters'] : ['all', 'students', 'recruiters'];
  const list = await Announcement.find({ audience: { $in: audience } }).sort({ pinned: -1, createdAt: -1 }).limit(30);
  res.json({ success: true, announcements: list });
}

// GET /api/notifications
async function notifications(req, res) {
  const [list, unread] = await Promise.all([
    Notification.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(20),
    Notification.countDocuments({ user: req.user._id, read: false }),
  ]);
  res.json({ success: true, notifications: list, unread });
}

// PATCH /api/notifications/read-all
async function markAllRead(req, res) {
  await Notification.updateMany({ user: req.user._id, read: false }, { read: true });
  res.json({ success: true });
}

// PATCH /api/notifications/:id/read
async function markRead(req, res) {
  const n = await Notification.findOneAndUpdate({ _id: req.params.id, user: req.user._id }, { read: true }, { new: true });
  if (!n) throw new ApiError(404, 'Notification not found');
  res.json({ success: true, notification: n });
}

module.exports = { publicStats, announcements, notifications, markAllRead, markRead };
