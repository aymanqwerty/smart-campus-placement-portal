const { BRANCHES } = require('./constants');

// Shape database documents into the flat objects the frontend uses.

function formatCompany(c) {
  if (!c || !c._id) return null;
  return {
    _id: c._id,
    name: c.name,
    website: c.website,
    industry: c.industry,
    location: c.location,
    about: c.about,
    isApproved: c.isApproved,
  };
}

function formatDrive(d, extra = {}) {
  if (!d || !d._id) return null;
  return {
    _id: d._id,
    title: d.title,
    type: d.type,
    description: d.description,
    location: d.location,
    ctc: d.ctc,
    stipend: d.stipend,
    openings: d.openings,
    eligibility: {
      minCgpa: d.eligibility?.minCgpa ?? 0,
      maxBacklogs: d.eligibility?.maxBacklogs ?? 0,
      branches: d.eligibility?.branches || [],
      graduationYears: d.eligibility?.graduationYears || [],
    },
    skills: d.skills,
    rounds: d.rounds,
    deadline: d.deadline,
    driveDate: d.driveDate,
    status: d.status,
    createdAt: d.createdAt,
    company: formatCompany(d.company),
    ...extra,
  };
}

function formatStudent(profile, user) {
  if (!profile) return null;
  const u = user || profile.user || {};
  return {
    profileId: profile._id,
    userId: u._id,
    name: u.name,
    email: u.email,
    phone: u.phone,
    isActive: u.isActive,
    rollNo: profile.rollNo,
    branch: profile.branch,
    branchName: BRANCHES[profile.branch],
    graduationYear: profile.graduationYear,
    cgpa: profile.cgpa,
    backlogs: profile.backlogs,
    tenthPercent: profile.tenthPercent,
    twelfthPercent: profile.twelfthPercent,
    skills: profile.skills,
    resumeUrl: profile.resumeUrl,
    linkedin: profile.linkedin,
    github: profile.github,
    about: profile.about,
    isVerified: profile.isVerified,
  };
}

function formatApplication(a) {
  if (!a) return null;
  const drive = a.drive && a.drive._id ? a.drive : null;
  return {
    _id: a._id,
    status: a.status,
    interview: a.interview,
    offerCtc: a.offerCtc,
    history: a.history,
    createdAt: a.createdAt,
    updatedAt: a.updatedAt,
    drive: drive && {
      _id: drive._id,
      title: drive.title,
      type: drive.type,
      ctc: drive.ctc,
      stipend: drive.stipend,
      location: drive.location,
      deadline: drive.deadline,
      driveDate: drive.driveDate,
      rounds: drive.rounds,
      status: drive.status,
    },
    company: a.company?.name ? { _id: a.company._id, name: a.company.name } : drive?.company?.name ? { _id: drive.company._id, name: drive.company.name } : null,
    student: a.profile && a.profile._id ? formatStudent(a.profile, a.student && a.student._id ? a.student : undefined) : undefined,
  };
}

// Percentage of profile fields filled in, shown on the student dashboard
function profileCompletion(p) {
  if (!p) return 0;
  const checks = [p.rollNo, p.branch, p.graduationYear, p.cgpa != null, p.tenthPercent != null, p.twelfthPercent != null, p.skills?.length, p.resumeUrl, p.linkedin || p.github, p.about];
  return Math.round((checks.filter(Boolean).length / checks.length) * 100);
}

module.exports = { formatCompany, formatDrive, formatStudent, formatApplication, profileCompletion };
