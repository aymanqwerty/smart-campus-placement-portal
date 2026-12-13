const Company = require('../models/Company');
const Drive = require('../models/Drive');
const Application = require('../models/Application');
const ApiError = require('../utils/ApiError');
const { formatCompany, formatDrive, formatApplication } = require('../utils/format');
const { notifyAdmins } = require('../utils/notify');
const { todayIST, isValidDate } = require('../utils/time');

// Fields that change who may apply or what is offered can be edited only before the TPO approves the drive
const LOCKED_AFTER_APPROVAL = ['title', 'type', 'ctc', 'stipend', 'eligibility'];
const EDITABLE = ['title', 'type', 'description', 'location', 'ctc', 'stipend', 'openings', 'skills', 'rounds', 'deadline', 'driveDate'];

async function myCompany(req) {
  const company = await Company.findOne({ user: req.user._id });
  if (!company) throw new ApiError(404, 'Company profile not found');
  return company;
}

const toList = (v) => (Array.isArray(v) ? v : String(v || '').split(',')).map((s) => String(s).trim()).filter(Boolean);

function eligibilityFrom(body) {
  const e = body.eligibility || {};
  return {
    minCgpa: Number(e.minCgpa || 0),
    maxBacklogs: Number(e.maxBacklogs || 0),
    branches: toList(e.branches),
    graduationYears: toList(e.graduationYears).map(Number),
  };
}

// Applicant counts per drive and status, for a set of drives
async function countsByDrive(driveIds) {
  const rows = await Application.aggregate([
    { $match: { drive: { $in: driveIds } } },
    { $group: { _id: { drive: '$drive', status: '$status' }, n: { $sum: 1 } } },
  ]);
  const map = {};
  for (const r of rows) {
    const key = String(r._id.drive);
    map[key] = map[key] || { total: 0 };
    map[key][r._id.status] = r.n;
    if (r._id.status !== 'withdrawn') map[key].total += r.n;
  }
  return map;
}

// GET /api/recruiter/company
async function getCompany(req, res) {
  const company = await myCompany(req);
  res.json({ success: true, company: formatCompany(company), user: req.user });
}

// PUT /api/recruiter/company
async function updateCompany(req, res) {
  const company = await myCompany(req);
  const body = req.body || {};
  for (const f of ['name', 'website', 'industry', 'location', 'about']) if (body[f] !== undefined) company[f] = body[f];
  if (body.contactName !== undefined) {
    if (!String(body.contactName).trim()) throw new ApiError(400, 'Contact name cannot be empty');
    req.user.name = body.contactName;
  }
  if (body.phone !== undefined) req.user.phone = body.phone;
  await company.validate();
  await req.user.save();
  await company.save();
  res.json({ success: true, message: 'Company profile updated', company: formatCompany(company), user: req.user });
}

// GET /api/recruiter/dashboard
async function dashboard(req, res) {
  const company = await myCompany(req);
  const today = todayIST();
  const drives = await Drive.find({ company: company._id }).sort({ createdAt: -1 });
  const ids = drives.map((d) => d._id);
  const [counts, upcoming, recent] = await Promise.all([
    countsByDrive(ids),
    Application.find({ drive: { $in: ids }, status: 'interview', 'interview.date': { $gte: today } })
      .populate('profile').populate('student', 'name email phone').populate('drive', 'title type ctc stipend')
      .sort({ 'interview.date': 1, 'interview.time': 1 }).limit(6),
    Application.find({ drive: { $in: ids }, status: { $ne: 'withdrawn' } })
      .populate('profile').populate('student', 'name email phone').populate('drive', 'title type ctc stipend')
      .sort({ createdAt: -1 }).limit(6),
  ]);
  const sum = (status) => Object.values(counts).reduce((s, c) => s + (c[status] || 0), 0);

  res.json({
    success: true,
    company: formatCompany(company),
    stats: {
      drives: drives.length,
      openDrives: drives.filter((d) => d.status === 'open').length,
      pendingDrives: drives.filter((d) => d.status === 'pending').length,
      applicants: Object.values(counts).reduce((s, c) => s + c.total, 0),
      shortlisted: sum('shortlisted'),
      interviews: sum('interview'),
      selected: sum('selected'),
    },
    drives: drives.slice(0, 5).map((d) => formatDrive(d, { counts: counts[String(d._id)] || { total: 0 } })),
    upcomingInterviews: upcoming.map(formatApplication),
    recentApplicants: recent.map(formatApplication),
  });
}

// GET /api/recruiter/drives
async function listDrives(req, res) {
  const company = await myCompany(req);
  const drives = await Drive.find({ company: company._id }).sort({ createdAt: -1 });
  const counts = await countsByDrive(drives.map((d) => d._id));
  res.json({ success: true, company: formatCompany(company), drives: drives.map((d) => formatDrive(d, { counts: counts[String(d._id)] || { total: 0 } })) });
}

// POST /api/recruiter/drives   (created as "pending" until the TPO approves it)
async function createDrive(req, res) {
  const company = await myCompany(req);
  if (!company.isApproved) throw new ApiError(403, 'Your company is awaiting approval by the placement cell');
  const body = req.body || {};
  if (!isValidDate(body.deadline) || body.deadline < todayIST()) throw new ApiError(400, 'Deadline must be today or a later date');

  const drive = new Drive({
    company: company._id,
    title: body.title,
    type: body.type,
    description: body.description,
    location: body.location,
    ctc: Number(body.ctc || 0),
    stipend: Number(body.stipend || 0),
    openings: Number(body.openings || 1),
    eligibility: eligibilityFrom(body),
    skills: toList(body.skills),
    rounds: toList(body.rounds).length ? toList(body.rounds) : undefined,
    deadline: body.deadline,
    driveDate: body.driveDate || '',
    status: 'pending',
  });
  await drive.save();
  await notifyAdmins('New drive awaiting approval', `${company.name}: ${drive.title}`, '/admin/drives');
  await drive.populate('company');
  res.status(201).json({ success: true, message: 'Drive submitted to the placement cell for approval', drive: formatDrive(drive, { counts: { total: 0 } }) });
}

// PUT /api/recruiter/drives/:id
async function updateDrive(req, res) {
  const company = await myCompany(req);
  const drive = await Drive.findOne({ _id: req.params.id, company: company._id });
  if (!drive) throw new ApiError(404, 'Drive not found');
  if (['closed', 'rejected'].includes(drive.status)) throw new ApiError(400, `A ${drive.status} drive cannot be edited`);
  const body = req.body || {};

  for (const f of EDITABLE) {
    if (body[f] === undefined) continue;
    if (drive.status !== 'pending' && LOCKED_AFTER_APPROVAL.includes(f) && String(body[f]) !== String(drive[f])) {
      throw new ApiError(400, 'Title, type, pay and eligibility cannot change after the drive is approved');
    }
    if (['skills', 'rounds'].includes(f)) drive[f] = toList(body[f]);
    else if (['ctc', 'stipend', 'openings'].includes(f)) drive[f] = Number(body[f] || 0);
    else drive[f] = body[f];
  }
  if (body.eligibility !== undefined) {
    if (drive.status !== 'pending') throw new ApiError(400, 'Title, type, pay and eligibility cannot change after the drive is approved');
    drive.eligibility = eligibilityFrom(body);
  }
  if (!isValidDate(drive.deadline)) throw new ApiError(400, 'Invalid deadline');

  await drive.save();
  await drive.populate('company');
  res.json({ success: true, message: 'Drive updated', drive: formatDrive(drive) });
}

// PATCH /api/recruiter/drives/:id/close
async function closeDrive(req, res) {
  const company = await myCompany(req);
  const drive = await Drive.findOne({ _id: req.params.id, company: company._id });
  if (!drive) throw new ApiError(404, 'Drive not found');
  if (drive.status !== 'open') throw new ApiError(400, 'Only an open drive can be closed');
  drive.status = 'closed';
  await drive.save();
  res.json({ success: true, message: 'Drive closed', drive: formatDrive(drive) });
}

module.exports = { getCompany, updateCompany, dashboard, listDrives, createDrive, updateDrive, closeDrive, countsByDrive };
