// Applicant management shared by recruiters (for their own drives) and the TPO (for every drive)
const Drive = require('../models/Drive');
const Application = require('../models/Application');
const ApiError = require('../utils/ApiError');
const { STATUS_TRANSITIONS } = require('../utils/constants');
const { formatDrive, formatApplication } = require('../utils/format');
const { notify } = require('../utils/notify');
const { todayIST, isValidDate, isValidTime } = require('../utils/time');

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

async function driveForStaff(req, driveId) {
  const drive = await Drive.findById(driveId).populate('company');
  if (!drive) throw new ApiError(404, 'Drive not found');
  if (req.user.role === 'recruiter' && String(drive.company.user) !== String(req.user._id)) {
    throw new ApiError(403, 'You can manage only your own drives');
  }
  return drive;
}

const MESSAGES = {
  shortlisted: (d) => ['You have been shortlisted', `${d.company.name} shortlisted you for ${d.title}.`],
  interview: (d, a) => ['Interview scheduled', `${d.company.name} – ${d.title}: ${a.interview.date} at ${a.interview.time} (${a.interview.mode}).`],
  selected: (d) => ['Congratulations! You are selected', `${d.company.name} selected you for ${d.title}.`],
  rejected: (d) => ['Application update', `Your application for ${d.title} at ${d.company.name} was not taken forward.`],
};

function validateInterview(iv) {
  if (!iv || !isValidDate(iv.date) || iv.date < todayIST()) throw new ApiError(400, 'Interview date must be today or later');
  if (!isValidTime(iv.time)) throw new ApiError(400, 'Interview time must be HH:mm');
  if (!['Online', 'Offline'].includes(iv.mode)) throw new ApiError(400, 'Interview mode must be Online or Offline');
  return { date: iv.date, time: iv.time, mode: iv.mode, venue: String(iv.venue || '').slice(0, 200) };
}

// Applies one status change with all its rules; used by the single and the bulk update
function applyStatus(app, drive, status, { interview, note, by }) {
  const allowed = STATUS_TRANSITIONS[app.status] || [];
  if (!allowed.includes(status)) throw new ApiError(400, `Cannot move an application from ${app.status} to ${status}`);
  if (status === 'interview') app.interview = validateInterview(interview);
  if (status === 'selected') app.offerCtc = drive.type === 'Full-time' ? drive.ctc : null;
  app.status = status;
  app.history.push({ status, note: note || '', by });
}

// GET /api/staff/drives/:id/applicants?status=&branch=&minCgpa=&search=
async function listApplicants(req, res) {
  const drive = await driveForStaff(req, req.params.id);
  const all = await Application.find({ drive: drive._id })
    .populate('profile')
    .populate('student', 'name email phone isActive')
    .sort({ createdAt: 1 });

  const counts = { total: 0 };
  for (const a of all) {
    counts[a.status] = (counts[a.status] || 0) + 1;
    if (a.status !== 'withdrawn') counts.total += 1;
  }

  const { status, branch, minCgpa, search } = req.query;
  let list = all;
  if (status) list = list.filter((a) => a.status === status);
  if (branch) list = list.filter((a) => a.profile?.branch === branch);
  if (minCgpa) list = list.filter((a) => (a.profile?.cgpa || 0) >= Number(minCgpa));
  if (search) {
    const re = new RegExp(escapeRegex(String(search).trim()), 'i');
    list = list.filter((a) => re.test(a.student?.name) || re.test(a.profile?.rollNo) || (a.profile?.skills || []).some((s) => re.test(s)));
  }
  res.json({ success: true, drive: formatDrive(drive), counts, applicants: list.map(formatApplication) });
}

// PATCH /api/staff/applications/:id   body: { status?, interview?, note? }
async function updateApplication(req, res) {
  const app = await Application.findById(req.params.id);
  if (!app) throw new ApiError(404, 'Application not found');
  const drive = await driveForStaff(req, app.drive);
  const { status, interview, note } = req.body || {};

  if (status && status !== app.status) {
    applyStatus(app, drive, status, { interview, note, by: req.user.role });
  } else if (interview && app.status === 'interview') {
    app.interview = validateInterview(interview); // reschedule
    app.history.push({ status: 'interview', note: note || 'Interview rescheduled', by: req.user.role });
  } else {
    throw new ApiError(400, 'Nothing to update');
  }

  await app.save();
  const [title, message] = MESSAGES[app.status](drive, app);
  await notify(app.student, title, message, '/student/applications');
  await app.populate([{ path: 'profile' }, { path: 'student', select: 'name email phone' }]);
  res.json({ success: true, message: `Application moved to ${app.status}`, application: formatApplication(app) });
}

// PATCH /api/staff/applications/bulk   body: { ids: [], status: 'shortlisted' | 'rejected', note? }
async function bulkUpdate(req, res) {
  const { ids, status, note } = req.body || {};
  if (!Array.isArray(ids) || !ids.length) throw new ApiError(400, 'Select at least one applicant');
  if (!['shortlisted', 'rejected'].includes(status)) throw new ApiError(400, 'Bulk update supports shortlist or reject only');

  const apps = await Application.find({ _id: { $in: ids } });
  const driveIds = [...new Set(apps.map((a) => String(a.drive)))];
  if (driveIds.length !== 1) throw new ApiError(400, 'Select applicants from one drive at a time');
  const drive = await driveForStaff(req, driveIds[0]);

  let updated = 0;
  const skipped = [];
  for (const app of apps) {
    try {
      applyStatus(app, drive, status, { note, by: req.user.role });
      await app.save();
      const [title, message] = MESSAGES[status](drive, app);
      await notify(app.student, title, message, '/student/applications');
      updated += 1;
    } catch (err) {
      skipped.push(String(app._id));
    }
  }
  res.json({ success: true, message: `${updated} applicant(s) updated${skipped.length ? `, ${skipped.length} skipped` : ''}`, updated, skipped });
}

module.exports = { listApplicants, updateApplication, bulkUpdate };
