const StudentProfile = require('../models/StudentProfile');
const Drive = require('../models/Drive');
const Application = require('../models/Application');
const Announcement = require('../models/Announcement');
const ApiError = require('../utils/ApiError');
const { WITHDRAWABLE, IN_PROGRESS } = require('../utils/constants');
const { bestOfferCtc, checkEligibility } = require('../utils/eligibility');
const { formatDrive, formatStudent, formatApplication, profileCompletion } = require('../utils/format');
const { notify } = require('../utils/notify');
const { todayIST } = require('../utils/time');

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const DRIVE_POPULATE = { path: 'drive', populate: { path: 'company', select: 'name user' } };

async function myProfile(req) {
  const profile = await StudentProfile.findOne({ user: req.user._id });
  if (!profile) throw new ApiError(404, 'Student profile not found');
  return profile;
}

function toSkills(value) {
  const list = Array.isArray(value) ? value : String(value || '').split(',');
  return [...new Set(list.map((s) => String(s).trim()).filter(Boolean))].slice(0, 20);
}

// GET /api/student/profile
async function getProfile(req, res) {
  const profile = await myProfile(req);
  res.json({ success: true, profile: formatStudent(profile, req.user), completion: profileCompletion(profile) });
}

// PUT /api/student/profile
async function updateProfile(req, res) {
  const profile = await myProfile(req);
  const body = req.body || {};
  const user = req.user;

  if (body.name !== undefined) {
    if (!String(body.name).trim()) throw new ApiError(400, 'Name cannot be empty');
    user.name = body.name;
  }
  if (body.phone !== undefined) user.phone = body.phone;

  let academicChanged = false;
  for (const field of StudentProfile.ACADEMIC_FIELDS) {
    if (body[field] === undefined) continue;
    let value = body[field];
    if (['graduationYear', 'cgpa', 'backlogs', 'tenthPercent', 'twelfthPercent'].includes(field)) value = value === '' || value === null ? null : Number(value);
    if (field === 'rollNo') value = String(value).toUpperCase().trim();
    if (String(profile[field] ?? '') !== String(value ?? '')) {
      profile[field] = value;
      academicChanged = true;
    }
  }
  for (const field of ['resumeUrl', 'linkedin', 'github', 'about']) {
    if (body[field] !== undefined) profile[field] = body[field];
  }
  if (body.skills !== undefined) profile.skills = toSkills(body.skills);

  // Academic data feeds the eligibility check, so a change must be verified again by the TPO
  const needsReverify = academicChanged && profile.isVerified;
  if (needsReverify) {
    profile.isVerified = false;
    profile.verifiedAt = null;
  }

  await profile.validate();
  await user.save();
  await profile.save();
  res.json({
    success: true,
    message: needsReverify ? 'Profile updated. Your academic details changed, so the TPO must verify your profile again.' : 'Profile updated',
    profile: formatStudent(profile, user),
    completion: profileCompletion(profile),
  });
}

// GET /api/student/dashboard
async function dashboard(req, res) {
  const profile = await myProfile(req);
  const today = todayIST();
  const [bestCtc, openDrives, applications, announcements] = await Promise.all([
    bestOfferCtc(req.user._id),
    Drive.find({ status: 'open', deadline: { $gte: today } }).populate('company', 'name'),
    Application.find({ student: req.user._id }).populate(DRIVE_POPULATE).sort({ updatedAt: -1 }),
    Announcement.find({ audience: { $in: ['all', 'students'] } }).sort({ pinned: -1, createdAt: -1 }).limit(3),
  ]);

  const appliedDriveIds = new Set(applications.map((a) => String(a.drive?._id)));
  const eligibleDrives = openDrives.filter(
    (d) => !appliedDriveIds.has(String(d._id)) && checkEligibility({ profile, drive: d, bestCtc, today }).eligible
  );
  const count = (s) => applications.filter((a) => a.status === s).length;
  const upcomingInterviews = applications
    .filter((a) => a.status === 'interview' && a.interview?.date >= today)
    .sort((a, b) => (a.interview.date + a.interview.time).localeCompare(b.interview.date + b.interview.time));

  res.json({
    success: true,
    profile: formatStudent(profile, req.user),
    completion: profileCompletion(profile),
    bestCtc,
    stats: {
      eligibleDrives: eligibleDrives.length,
      applications: applications.length,
      inProgress: applications.filter((a) => IN_PROGRESS.includes(a.status)).length,
      interviews: count('interview'),
      offers: count('selected'),
    },
    recommended: eligibleDrives.sort((a, b) => a.deadline.localeCompare(b.deadline)).slice(0, 4).map((d) => formatDrive(d)),
    upcomingInterviews: upcomingInterviews.map(formatApplication),
    recentApplications: applications.slice(0, 5).map(formatApplication),
    announcements,
  });
}

// GET /api/student/drives?type=&search=&eligibleOnly=true
async function listDrives(req, res) {
  const profile = await myProfile(req);
  const today = todayIST();
  const filter = { status: 'open', deadline: { $gte: today } };
  if (req.query.type) filter.type = req.query.type;

  const [bestCtc, drives, applications] = await Promise.all([
    bestOfferCtc(req.user._id),
    Drive.find(filter).populate('company', 'name industry location').sort({ deadline: 1 }),
    Application.find({ student: req.user._id }).select('drive status').lean(),
  ]);
  const appByDrive = Object.fromEntries(applications.map((a) => [String(a.drive), a]));

  let list = drives.map((d) => {
    const app = appByDrive[String(d._id)];
    return formatDrive(d, {
      eligibility: { ...formatDrive(d).eligibility, ...checkEligibility({ profile, drive: d, bestCtc, today }) },
      application: app ? { _id: app._id, status: app.status } : null,
    });
  });

  if (req.query.search) {
    const re = new RegExp(escapeRegex(String(req.query.search).trim()), 'i');
    list = list.filter((d) => re.test(d.title) || re.test(d.company?.name) || re.test(d.location) || d.skills.some((s) => re.test(s)));
  }
  if (req.query.eligibleOnly === 'true') list = list.filter((d) => d.eligibility.eligible && !d.application);

  res.json({ success: true, drives: list, bestCtc });
}

// GET /api/student/drives/:id
async function getDrive(req, res) {
  const profile = await myProfile(req);
  const drive = await Drive.findById(req.params.id).populate('company');
  const application = await Application.findOne({ student: req.user._id, drive: req.params.id });
  if (!drive || (!['open', 'closed'].includes(drive.status) && !application)) throw new ApiError(404, 'Drive not found');

  const today = todayIST();
  const bestCtc = await bestOfferCtc(req.user._id);
  const check = checkEligibility({ profile, drive, bestCtc, today });
  const applicants = await Application.countDocuments({ drive: drive._id, status: { $ne: 'withdrawn' } });
  res.json({
    success: true,
    drive: formatDrive(drive, { eligibility: { ...formatDrive(drive).eligibility, ...check }, applicants }),
    application: application ? formatApplication(application) : null,
  });
}

// POST /api/student/drives/:id/apply
async function apply(req, res) {
  const profile = await myProfile(req);
  const drive = await Drive.findById(req.params.id).populate('company', 'name user');
  if (!drive) throw new ApiError(404, 'Drive not found');
  if (await Application.exists({ student: req.user._id, drive: drive._id })) {
    throw new ApiError(409, 'You have already applied to this drive');
  }

  const check = checkEligibility({ profile, drive, bestCtc: await bestOfferCtc(req.user._id), today: todayIST() });
  if (!check.eligible) {
    const err = new ApiError(400, `You are not eligible: ${check.reasons[0]}`);
    err.details = check.reasons;
    throw err;
  }

  // The unique index on (student, drive) still rejects a duplicate sent at the same moment
  const application = await Application.create({
    student: req.user._id,
    profile: profile._id,
    drive: drive._id,
    company: drive.company._id,
    history: [{ status: 'applied', by: 'student' }],
  });
  await notify(drive.company.user, 'New application', `${req.user.name} applied for ${drive.title}`, `/recruiter/drives/${drive._id}`);
  await application.populate(DRIVE_POPULATE);
  res.status(201).json({ success: true, message: 'Application submitted', application: formatApplication(application) });
}

// GET /api/student/applications
async function myApplications(req, res) {
  const applications = await Application.find({ student: req.user._id }).populate(DRIVE_POPULATE).sort({ createdAt: -1 });
  res.json({ success: true, applications: applications.map(formatApplication), bestCtc: await bestOfferCtc(req.user._id) });
}

// PATCH /api/student/applications/:id/withdraw
async function withdraw(req, res) {
  const application = await Application.findOne({ _id: req.params.id, student: req.user._id }).populate(DRIVE_POPULATE);
  if (!application) throw new ApiError(404, 'Application not found');
  if (!WITHDRAWABLE.includes(application.status)) {
    throw new ApiError(400, `An application in the ${application.status} stage cannot be withdrawn`);
  }
  application.status = 'withdrawn';
  application.history.push({ status: 'withdrawn', by: 'student' });
  await application.save();
  res.json({ success: true, message: 'Application withdrawn', application: formatApplication(application) });
}

module.exports = { getProfile, updateProfile, dashboard, listDrives, getDrive, apply, myApplications, withdraw };
