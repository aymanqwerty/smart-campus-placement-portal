const Application = require('../models/Application');
const { DREAM_MULTIPLIER } = require('./constants');

const round2 = (n) => Math.round(n * 100) / 100;

// Highest full-time package (LPA) the student has already been selected for
async function bestOfferCtc(studentId) {
  const best = await Application.find({ student: studentId, status: 'selected', offerCtc: { $gt: 0 } })
    .sort({ offerCtc: -1 })
    .limit(1)
    .select('offerCtc')
    .lean();
  return best[0]?.offerCtc || 0;
}

// Checks the drive's criteria (branch, batch, CGPA, backlogs) only
function meetsCriteria(profile, drive) {
  const e = drive.eligibility;
  return (
    e.branches.includes(profile.branch) &&
    e.graduationYears.includes(profile.graduationYear) &&
    profile.cgpa >= e.minCgpa &&
    profile.backlogs <= e.maxBacklogs
  );
}

// Full eligibility check. Returns every reason that blocks the application,
// so the student knows exactly what to fix.
function checkEligibility({ profile, drive, bestCtc = 0, today }) {
  const reasons = [];
  if (!profile) {
    reasons.push('Complete your academic profile first');
  } else {
    const e = drive.eligibility;
    if (!profile.isVerified) reasons.push('Your profile is not yet verified by the TPO');
    if (!e.branches.includes(profile.branch)) reasons.push(`Open only to ${e.branches.join(', ')} branches`);
    if (!e.graduationYears.includes(profile.graduationYear)) reasons.push(`Open only to the ${e.graduationYears.join(', ')} batch`);
    if (profile.cgpa < e.minCgpa) reasons.push(`Minimum CGPA is ${e.minCgpa} (yours is ${profile.cgpa})`);
    if (profile.backlogs > e.maxBacklogs) reasons.push(`At most ${e.maxBacklogs} active backlog(s) allowed (you have ${profile.backlogs})`);
    if (drive.type === 'Full-time' && bestCtc > 0 && drive.ctc < bestCtc * DREAM_MULTIPLIER) {
      reasons.push(`Dream-offer rule: you hold a ${bestCtc} LPA offer, so you may apply only to roles of ${round2(bestCtc * DREAM_MULTIPLIER)} LPA or more`);
    }
  }
  if (drive.status !== 'open') reasons.push('This drive is not open for applications');
  else if (drive.deadline < today) reasons.push('The application deadline has passed');
  return { eligible: reasons.length === 0, reasons };
}

module.exports = { bestOfferCtc, meetsCriteria, checkEligibility };
