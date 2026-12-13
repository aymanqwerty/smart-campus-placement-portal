const User = require('../models/User');
const StudentProfile = require('../models/StudentProfile');
const Company = require('../models/Company');
const Drive = require('../models/Drive');
const Application = require('../models/Application');
const Announcement = require('../models/Announcement');
const ApiError = require('../utils/ApiError');
const { BRANCH_CODES } = require('../utils/constants');
const { meetsCriteria } = require('../utils/eligibility');
const { formatCompany, formatDrive, formatStudent } = require('../utils/format');
const { notify } = require('../utils/notify');
const { todayIST } = require('../utils/time');
const { countsByDrive } = require('./recruiterController');

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const round2 = (n) => Math.round(n * 100) / 100;

// The batch currently in its final year: from July onwards it is next year's graduating batch
function finalYearBatch(today = todayIST()) {
  const [y, m] = today.split('-').map(Number);
  return m >= 7 ? y + 1 : y;
}

// Student ids that hold at least one full-time offer
async function placedStudentIds() {
  const ids = await Application.distinct('student', { status: 'selected', offerCtc: { $gt: 0 } });
  return new Set(ids.map(String));
}

// GET /api/admin/stats?batch=
async function stats(req, res) {
  const batch = Number(req.query.batch) || finalYearBatch();
  const [students, verified, batchProfiles, companies, pendingCompanies, drives, applications, selected, placed, funnelRows] = await Promise.all([
    StudentProfile.countDocuments(),
    StudentProfile.countDocuments({ isVerified: true }),
    StudentProfile.find({ isVerified: true, graduationYear: batch }).select('user branch').lean(),
    Company.countDocuments({ isApproved: true }),
    Company.countDocuments({ isApproved: false }),
    Drive.aggregate([{ $group: { _id: '$status', n: { $sum: 1 } } }]),
    Application.countDocuments({ status: { $ne: 'withdrawn' } }),
    Application.find({ status: 'selected' })
      .populate('drive', 'title type ctc stipend').populate('company', 'name')
      .populate('profile', 'rollNo branch').populate('student', 'name')
      .sort({ updatedAt: -1 }),
    placedStudentIds(),
    Application.aggregate([
      { $match: { status: { $ne: 'withdrawn' } } },
      { $project: { s: '$history.status' } },
      {
        $group: {
          _id: null,
          applied: { $sum: 1 },
          shortlisted: { $sum: { $cond: [{ $in: ['shortlisted', '$s'] }, 1, 0] } },
          interview: { $sum: { $cond: [{ $in: ['interview', '$s'] }, 1, 0] } },
          selected: { $sum: { $cond: [{ $in: ['selected', '$s'] }, 1, 0] } },
        },
      },
    ]),
  ]);

  const fullTime = selected.filter((a) => a.offerCtc > 0);
  const ctcs = fullTime.map((a) => a.offerCtc);
  const placedInBatch = batchProfiles.filter((p) => placed.has(String(p.user)));
  const driveCount = Object.fromEntries(drives.map((d) => [d._id, d.n]));

  const branchWise = BRANCH_CODES.map((branch) => {
    const inBranch = batchProfiles.filter((p) => p.branch === branch);
    const placedN = inBranch.filter((p) => placed.has(String(p.user))).length;
    return { branch, students: inBranch.length, placed: placedN, percent: inBranch.length ? Math.round((placedN / inBranch.length) * 100) : 0 };
  });

  const byCompany = {};
  for (const a of fullTime) byCompany[a.company?.name || '—'] = (byCompany[a.company?.name || '—'] || 0) + 1;

  res.json({
    success: true,
    batch,
    stats: {
      students,
      verified,
      pendingVerification: students - verified,
      batchStudents: batchProfiles.length,
      placed: placedInBatch.length,
      placementPercent: batchProfiles.length ? Math.round((placedInBatch.length / batchProfiles.length) * 1000) / 10 : 0,
      companies,
      pendingCompanies,
      openDrives: driveCount.open || 0,
      pendingDrives: driveCount.pending || 0,
      applications,
      offers: fullTime.length,
      internshipOffers: selected.length - fullTime.length,
      highestCtc: ctcs.length ? Math.max(...ctcs) : 0,
      averageCtc: ctcs.length ? round2(ctcs.reduce((s, c) => s + c, 0) / ctcs.length) : 0,
    },
    branchWise,
    funnel: funnelRows[0] || { applied: 0, shortlisted: 0, interview: 0, selected: 0 },
    topRecruiters: Object.entries(byCompany).map(([company, offers]) => ({ company, offers })).sort((a, b) => b.offers - a.offers).slice(0, 6),
    recentOffers: selected.slice(0, 6).map((a) => ({
      _id: a._id,
      student: a.student?.name,
      rollNo: a.profile?.rollNo,
      branch: a.profile?.branch,
      company: a.company?.name,
      title: a.drive?.title,
      type: a.drive?.type,
      ctc: a.offerCtc,
      stipend: a.drive?.stipend,
      date: a.history?.at(-1)?.at || a.updatedAt,
    })),
  });
}

// GET /api/admin/students?branch=&year=&verified=&placed=&search=
async function listStudents(req, res) {
  const { branch, year, verified, placed: placedFilter, search } = req.query;
  const filter = {};
  if (branch) filter.branch = branch;
  if (year) filter.graduationYear = Number(year);
  if (verified === 'true' || verified === 'false') filter.isVerified = verified === 'true';

  const [profiles, placed, appCounts] = await Promise.all([
    StudentProfile.find(filter).populate('user', 'name email phone isActive createdAt').sort({ createdAt: -1 }),
    placedStudentIds(),
    Application.aggregate([{ $match: { status: { $ne: 'withdrawn' } } }, { $group: { _id: '$student', n: { $sum: 1 } } }]),
  ]);
  const countMap = Object.fromEntries(appCounts.map((c) => [String(c._id), c.n]));

  let list = profiles.filter((p) => p.user).map((p) => ({
    ...formatStudent(p),
    placed: placed.has(String(p.user._id)),
    applications: countMap[String(p.user._id)] || 0,
    joined: p.user.createdAt,
  }));
  if (placedFilter === 'true' || placedFilter === 'false') list = list.filter((s) => s.placed === (placedFilter === 'true'));
  if (search) {
    const re = new RegExp(escapeRegex(String(search).trim()), 'i');
    list = list.filter((s) => re.test(s.name) || re.test(s.email) || re.test(s.rollNo));
  }
  res.json({ success: true, students: list });
}

// PATCH /api/admin/students/:profileId/verify   body: { verified: true|false }
async function setVerified(req, res) {
  const profile = await StudentProfile.findById(req.params.id).populate('user', 'name email phone isActive');
  if (!profile) throw new ApiError(404, 'Student not found');
  const verified = req.body?.verified !== undefined ? Boolean(req.body.verified) : !profile.isVerified;
  profile.isVerified = verified;
  profile.verifiedAt = verified ? new Date() : null;
  await profile.save();
  await notify(
    profile.user._id,
    verified ? 'Profile verified' : 'Verification removed',
    verified ? 'The placement cell verified your profile. You can now apply to drives.' : 'Please update your academic details and contact the placement cell.',
    '/student/profile'
  );
  res.json({ success: true, message: `${profile.user.name} is ${verified ? 'verified' : 'unverified'}`, student: formatStudent(profile) });
}

// GET /api/admin/recruiters
async function listRecruiters(req, res) {
  const [companies, driveCounts, offerCounts] = await Promise.all([
    Company.find().populate('user', 'name email phone isActive').sort({ isApproved: 1, createdAt: -1 }),
    Drive.aggregate([{ $group: { _id: '$company', n: { $sum: 1 } } }]),
    Application.aggregate([{ $match: { status: 'selected' } }, { $group: { _id: '$company', n: { $sum: 1 } } }]),
  ]);
  const dMap = Object.fromEntries(driveCounts.map((c) => [String(c._id), c.n]));
  const oMap = Object.fromEntries(offerCounts.map((c) => [String(c._id), c.n]));
  res.json({
    success: true,
    recruiters: companies.filter((c) => c.user).map((c) => ({
      ...formatCompany(c),
      userId: c.user._id,
      contactName: c.user.name,
      email: c.user.email,
      phone: c.user.phone,
      isActive: c.user.isActive,
      drives: dMap[String(c._id)] || 0,
      offers: oMap[String(c._id)] || 0,
      createdAt: c.createdAt,
    })),
  });
}

// PATCH /api/admin/recruiters/:companyId/approve   body: { approved: true|false }
async function setApproved(req, res) {
  const company = await Company.findById(req.params.id);
  if (!company) throw new ApiError(404, 'Company not found');
  company.isApproved = req.body?.approved !== undefined ? Boolean(req.body.approved) : !company.isApproved;
  await company.save();
  await notify(
    company.user,
    company.isApproved ? 'Company approved' : 'Company approval withdrawn',
    company.isApproved ? 'You can now post placement drives.' : 'Please contact the placement cell.',
    '/recruiter'
  );
  res.json({ success: true, message: `${company.name} is ${company.isApproved ? 'approved' : 'not approved'}`, company: formatCompany(company) });
}

// PATCH /api/admin/users/:id/status   (block / unblock)
async function toggleUserStatus(req, res) {
  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, 'User not found');
  if (user.role === 'admin') throw new ApiError(400, 'Admin accounts cannot be blocked');
  user.isActive = !user.isActive;
  await user.save();
  res.json({ success: true, message: `${user.name} is now ${user.isActive ? 'active' : 'blocked'}`, user });
}

// GET /api/admin/drives?status=
async function listDrives(req, res) {
  const filter = req.query.status ? { status: req.query.status } : {};
  const drives = await Drive.find(filter).populate('company').sort({ createdAt: -1 });
  const counts = await countsByDrive(drives.map((d) => d._id));
  res.json({ success: true, drives: drives.map((d) => formatDrive(d, { counts: counts[String(d._id)] || { total: 0 } })) });
}

const DRIVE_TRANSITIONS = { pending: ['open', 'rejected'], open: ['closed'], closed: ['open'], rejected: ['open'] };

// PATCH /api/admin/drives/:id/status   body: { status: 'open' | 'rejected' | 'closed' }
async function setDriveStatus(req, res) {
  const drive = await Drive.findById(req.params.id).populate('company');
  if (!drive) throw new ApiError(404, 'Drive not found');
  const { status } = req.body || {};
  if (!(DRIVE_TRANSITIONS[drive.status] || []).includes(status)) throw new ApiError(400, `Cannot change a ${drive.status} drive to ${status}`);
  const wasPending = drive.status === 'pending';
  drive.status = status;
  await drive.save();

  const words = { open: 'approved and open', rejected: 'not approved', closed: 'closed' };
  await notify(drive.company.user, `Drive ${words[status]}`, `${drive.title} is ${words[status]}.`, '/recruiter/drives');

  // When a drive opens for the first time, tell every verified student who meets its criteria
  let notified = 0;
  if (status === 'open' && wasPending) {
    const profiles = await StudentProfile.find({ isVerified: true, branch: { $in: drive.eligibility.branches }, graduationYear: { $in: drive.eligibility.graduationYears } }).lean();
    const targets = profiles.filter((p) => meetsCriteria(p, drive)).map((p) => p.user);
    await notify(targets, 'New drive you are eligible for', `${drive.company.name} – ${drive.title}. Apply before ${drive.deadline}.`, `/student/drives/${drive._id}`);
    notified = targets.length;
  }
  res.json({ success: true, message: `Drive ${words[status]}${notified ? `; ${notified} eligible student(s) notified` : ''}`, drive: formatDrive(drive) });
}

// GET /api/admin/placements   (every selection, newest first)
async function placements(req, res) {
  const apps = await Application.find({ status: 'selected' })
    .populate('drive', 'title type ctc stipend').populate('company', 'name')
    .populate('profile', 'rollNo branch graduationYear cgpa').populate('student', 'name email')
    .sort({ updatedAt: -1 });
  res.json({
    success: true,
    placements: apps.map((a) => ({
      _id: a._id,
      student: a.student?.name,
      email: a.student?.email,
      rollNo: a.profile?.rollNo,
      branch: a.profile?.branch,
      batch: a.profile?.graduationYear,
      cgpa: a.profile?.cgpa,
      company: a.company?.name,
      title: a.drive?.title,
      type: a.drive?.type,
      ctc: a.offerCtc,
      stipend: a.drive?.stipend,
      date: a.history?.at(-1)?.at || a.updatedAt,
    })),
  });
}

// GET /api/admin/announcements
async function listAnnouncements(req, res) {
  res.json({ success: true, announcements: await Announcement.find().sort({ pinned: -1, createdAt: -1 }) });
}

// POST /api/admin/announcements
async function createAnnouncement(req, res) {
  const { title, body, audience, pinned } = req.body || {};
  const a = await Announcement.create({ title, body, audience: audience || 'all', pinned: Boolean(pinned), createdBy: req.user._id });
  res.status(201).json({ success: true, message: 'Notice published', announcement: a });
}

// DELETE /api/admin/announcements/:id
async function deleteAnnouncement(req, res) {
  const a = await Announcement.findByIdAndDelete(req.params.id);
  if (!a) throw new ApiError(404, 'Notice not found');
  res.json({ success: true, message: 'Notice deleted' });
}

module.exports = {
  stats, listStudents, setVerified, listRecruiters, setApproved, toggleUserStatus,
  listDrives, setDriveStatus, placements, listAnnouncements, createAnnouncement, deleteAnnouncement, finalYearBatch,
};
