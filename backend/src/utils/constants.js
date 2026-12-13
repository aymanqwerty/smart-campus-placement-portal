const BRANCHES = {
  CSE: 'Computer Science & Engineering',
  IT: 'Information Technology',
  ECE: 'Electronics & Communication Engineering',
  EEE: 'Electrical & Electronics Engineering',
  ME: 'Mechanical Engineering',
  CE: 'Civil Engineering',
};
const BRANCH_CODES = Object.keys(BRANCHES);

const ROLES = ['student', 'recruiter', 'admin'];
const DRIVE_TYPES = ['Full-time', 'Internship'];

// pending = waiting for TPO approval, open = visible to students, closed = finished, rejected = not approved
const DRIVE_STATUS = ['pending', 'open', 'closed', 'rejected'];

const APP_STATUS = ['applied', 'shortlisted', 'interview', 'selected', 'rejected', 'withdrawn'];

// Status changes a recruiter or the TPO may make. selected, rejected and withdrawn are final.
const STATUS_TRANSITIONS = {
  applied: ['shortlisted', 'rejected'],
  shortlisted: ['interview', 'selected', 'rejected'],
  interview: ['selected', 'rejected'],
  selected: [],
  rejected: [],
  withdrawn: [],
};

// A student may withdraw only before the interview stage
const WITHDRAWABLE = ['applied', 'shortlisted'];
const IN_PROGRESS = ['applied', 'shortlisted', 'interview'];

// Dream-offer rule: a placed student may apply only to full-time drives that pay at least
// DREAM_MULTIPLIER times their best offer.
const DREAM_MULTIPLIER = Number(process.env.DREAM_MULTIPLIER || 1.5);

const ANNOUNCEMENT_AUDIENCE = ['all', 'students', 'recruiters'];

module.exports = {
  BRANCHES,
  BRANCH_CODES,
  ROLES,
  DRIVE_TYPES,
  DRIVE_STATUS,
  APP_STATUS,
  STATUS_TRANSITIONS,
  WITHDRAWABLE,
  IN_PROGRESS,
  DREAM_MULTIPLIER,
  ANNOUNCEMENT_AUDIENCE,
};
