// Demo data: 1 TPO admin, 8 companies, 24 students, 9 drives and applications at every stage.
// Run with: npm run seed   (WARNING: deletes existing data first)
require('dotenv').config({ quiet: true });
const mongoose = require('mongoose');
const User = require('./models/User');
const StudentProfile = require('./models/StudentProfile');
const Company = require('./models/Company');
const Drive = require('./models/Drive');
const Application = require('./models/Application');
const Announcement = require('./models/Announcement');
const Notification = require('./models/Notification');
const { todayIST, addDays } = require('./utils/time');

const STUDENT_PASSWORD = 'Student@123';
const RECRUITER_PASSWORD = 'Recruiter@123';

const SKILLS = {
  CSE: ['Java', 'Python', 'Data Structures', 'React', 'Node.js', 'SQL'],
  IT: ['JavaScript', 'React', 'SQL', 'Python', 'Cloud', 'Git'],
  ECE: ['Embedded C', 'VLSI', 'Python', 'MATLAB', 'IoT'],
  EEE: ['Power Systems', 'AutoCAD Electrical', 'MATLAB', 'PLC'],
  ME: ['AutoCAD', 'SolidWorks', 'Thermodynamics', 'CATIA'],
  CE: ['AutoCAD', 'STAAD Pro', 'Surveying', 'Revit'],
};

// [key, name, email, rollNo, branch, batch, cgpa, backlogs, 10th, 12th, verified]
const students = [
  ['ananya', 'Ananya Sharma', 'student@smartcampus.edu', 'CS27001', 'CSE', 2027, 8.9, 0, 94, 91, true],
  ['rohit', 'Rohit Verma', 'rohit@smartcampus.edu', 'CS27002', 'CSE', 2027, 7.6, 0, 88, 84, true],
  ['priya', 'Priya Nair', 'priya@smartcampus.edu', 'IT27001', 'IT', 2027, 8.2, 0, 90, 87, true],
  ['karan', 'Karan Singh', 'karan@smartcampus.edu', 'EC27001', 'ECE', 2027, 7.1, 1, 81, 76, true],
  ['sneha', 'Sneha Patil', 'sneha@smartcampus.edu', 'CS27003', 'CSE', 2027, 9.2, 0, 96, 93, true],
  ['arjun', 'Arjun Reddy', 'arjun@smartcampus.edu', 'ME27001', 'ME', 2027, 6.8, 0, 79, 74, true],
  ['meera', 'Meera Iyer', 'meera@smartcampus.edu', 'IT27002', 'IT', 2027, 7.9, 0, 89, 85, true],
  ['vikas', 'Vikas Yadav', 'vikas@smartcampus.edu', 'EE27001', 'EEE', 2027, 7.4, 0, 84, 80, true],
  ['pooja', 'Pooja Gupta', 'pooja@smartcampus.edu', 'CS27004', 'CSE', 2027, 6.5, 2, 78, 72, true],
  ['aditya', 'Aditya Kulkarni', 'aditya@smartcampus.edu', 'EC27002', 'ECE', 2027, 8.4, 0, 91, 88, true],
  ['neha', 'Neha Joshi', 'neha@smartcampus.edu', 'CE27001', 'CE', 2027, 7.7, 0, 86, 83, true],
  ['rahul', 'Rahul Mishra', 'rahul@smartcampus.edu', 'CS27005', 'CSE', 2027, 8.0, 0, 87, 85, true],
  ['ishita', 'Ishita Das', 'ishita@smartcampus.edu', 'IT27003', 'IT', 2027, 8.7, 0, 93, 90, true],
  ['saurabh', 'Saurabh Tiwari', 'saurabh@smartcampus.edu', 'ME27002', 'ME', 2027, 7.2, 1, 80, 75, true],
  ['kavya', 'Kavya Menon', 'kavya@smartcampus.edu', 'EC27003', 'ECE', 2027, 9.0, 0, 95, 92, true],
  ['harsh', 'Harsh Agarwal', 'harsh@smartcampus.edu', 'CS27006', 'CSE', 2027, 7.3, 0, 83, 79, true],
  ['divya', 'Divya Pillai', 'divya@smartcampus.edu', 'EE27002', 'EEE', 2027, 8.1, 0, 90, 86, true],
  ['manish', 'Manish Chauhan', 'manish@smartcampus.edu', 'CE27002', 'CE', 2027, 6.9, 0, 77, 73, true],
  ['aman', 'Aman Jain', 'aman@smartcampus.edu', 'ME27003', 'ME', 2027, 8.5, 0, 92, 89, true],
  ['yash', 'Yash Malhotra', 'yash@smartcampus.edu', 'CS27007', 'CSE', 2027, 7.0, 0, 82, 78, false],
  ['simran', 'Simran Kaur', 'simran@smartcampus.edu', 'IT27004', 'IT', 2027, 7.5, 0, 85, 81, false],
  ['riya', 'Riya Saxena', 'riya@smartcampus.edu', 'CS28001', 'CSE', 2028, 8.6, 0, 93, 90, true],
  ['tanmay', 'Tanmay Bose', 'tanmay@smartcampus.edu', 'IT28001', 'IT', 2028, 7.8, 0, 86, 84, true],
  ['nikita', 'Nikita Rao', 'nikita@smartcampus.edu', 'EC28001', 'ECE', 2028, 8.3, 0, 90, 87, true],
];

// [key, company, recruiter name, email, industry, location, approved, about]
const companies = [
  ['nimbus', 'Nimbus Technologies', 'Sanjay Kapoor', 'hr@nimbustech.com', 'IT Services', 'Bengaluru', true, 'Global IT services company delivering cloud, digital and enterprise solutions.'],
  ['quantix', 'Quantix Analytics', 'Lakshmi Narayan', 'careers@quantix.ai', 'Data & AI', 'Hyderabad', true, 'Analytics and machine learning solutions for retail and banking clients.'],
  ['blueorbit', 'BlueOrbit Systems', 'Rajeev Menon', 'recruiter@blueorbit.com', 'Product (SaaS)', 'Pune', true, 'Builds SaaS products for logistics and supply chain management.'],
  ['vertex', 'Vertex Fintech', 'Anjali Desai', 'talent@vertexfin.com', 'Fintech', 'Mumbai', true, 'Digital payments and lending platform serving small businesses.'],
  ['greenleaf', 'Greenleaf Motors', 'Prakash Rao', 'hr@greenleafmotors.com', 'Automotive', 'Chennai', true, 'Manufacturer of electric two-wheelers and automotive components.'],
  ['voltline', 'Voltline Power', 'Deepak Sinha', 'jobs@voltline.in', 'Power & Energy', 'Noida', true, 'Designs electrical systems for solar and industrial power projects.'],
  ['pixelcraft', 'Pixelcraft Studios', 'Nisha Arora', 'hello@pixelcraft.design', 'Design & Web', 'Gurugram', true, 'Digital agency for web, mobile and product design.'],
  ['skybridge', 'Skybridge Infra', 'Mahesh Patel', 'hr@skybridgeinfra.com', 'Construction', 'Ahmedabad', false, 'Infrastructure and construction projects across western India.'],
];

async function seedDatabase({ log = console.log } = {}) {
  const today = todayIST();
  const d = (n) => addDays(today, n);

  await Promise.all([User, StudentProfile, Company, Drive, Application, Announcement, Notification].map((M) => M.deleteMany({})));
  await Promise.all([User, StudentProfile, Company, Drive, Application, Announcement, Notification].map((M) => M.syncIndexes()));

  const admin = await User.create({
    name: 'Dr. R. K. Sharma (TPO)',
    email: process.env.ADMIN_EMAIL || 'tpo@smartcampus.edu',
    password: process.env.ADMIN_PASSWORD || 'Admin@123',
    role: 'admin',
    phone: '9000000001',
  });

  const S = {};
  for (const [key, name, email, rollNo, branch, graduationYear, cgpa, backlogs, tenthPercent, twelfthPercent, isVerified] of students) {
    const user = await User.create({ name, email, password: STUDENT_PASSWORD, role: 'student', phone: `98${String(rollNo).slice(-5).padStart(8, '7')}` });
    const profile = await StudentProfile.create({
      user: user._id, rollNo, branch, graduationYear, cgpa, backlogs, tenthPercent, twelfthPercent,
      skills: SKILLS[branch].slice(0, 4),
      resumeUrl: `https://drive.google.com/file/d/demo-${key}-resume/view`,
      linkedin: `https://www.linkedin.com/in/${key}-demo`,
      about: `Final-year ${branch} student interested in ${SKILLS[branch][0]} and ${SKILLS[branch][1]}.`,
      isVerified,
      verifiedAt: isVerified ? new Date() : null,
    });
    S[key] = { user, profile };
  }

  const C = {};
  for (const [key, name, contact, email, industry, location, isApproved, about] of companies) {
    const user = await User.create({ name: contact, email, password: RECRUITER_PASSWORD, role: 'recruiter', phone: '9100000000' });
    C[key] = await Company.create({ user: user._id, name, industry, location, about, isApproved, website: `https://www.${email.split('@')[1]}` });
    C[key].userDoc = user;
  }

  const drive = (key, company, data) => Drive.create({ company: C[company]._id, rounds: ['Online aptitude test', 'Technical interview', 'HR interview'], ...data }).then((doc) => (DR[key] = doc));
  const DR = {};
  await drive('cloud', 'nimbus', { title: 'Cloud Support Associate', type: 'Full-time', ctc: 6.5, location: 'Bengaluru', openings: 10, description: 'Support enterprise customers on cloud platforms, troubleshoot deployments and automate routine tasks.', skills: ['Linux', 'Networking', 'Cloud'], eligibility: { minCgpa: 7, maxBacklogs: 0, branches: ['CSE', 'IT', 'ECE', 'EEE'], graduationYears: [2027] }, deadline: d(-30), driveDate: d(-25), status: 'closed' });
  await drive('get', 'nimbus', { title: 'Graduate Engineer Trainee', type: 'Full-time', ctc: 4.5, location: 'Bengaluru', openings: 25, description: 'Six-month training programme followed by deployment on client projects.', skills: ['Programming', 'Communication'], eligibility: { minCgpa: 6.5, maxBacklogs: 1, branches: ['CSE', 'IT', 'ECE', 'EEE'], graduationYears: [2027] }, deadline: d(-20), driveDate: d(-15), status: 'closed' });
  await drive('analyst', 'quantix', { title: 'Data Analyst', type: 'Full-time', ctc: 8, location: 'Hyderabad', openings: 6, description: 'Build dashboards, write SQL and work with data scientists on retail analytics projects.', skills: ['SQL', 'Python', 'Excel', 'Power BI'], eligibility: { minCgpa: 7.5, maxBacklogs: 0, branches: ['CSE', 'IT', 'ECE'], graduationYears: [2027] }, deadline: d(-5), driveDate: d(3), status: 'open' });
  await drive('sde', 'blueorbit', { title: 'Software Development Engineer', type: 'Full-time', ctc: 12, location: 'Pune', openings: 4, description: 'Design and build features for our logistics SaaS platform using React, Node.js and cloud services.', skills: ['Data Structures', 'JavaScript', 'React', 'Node.js'], rounds: ['Coding test', 'Technical interview 1', 'Technical interview 2', 'HR interview'], eligibility: { minCgpa: 8, maxBacklogs: 0, branches: ['CSE', 'IT'], graduationYears: [2027] }, deadline: d(6), driveDate: d(10), status: 'open' });
  await drive('backend', 'vertex', { title: 'Backend Developer', type: 'Full-time', ctc: 10, location: 'Mumbai', openings: 5, description: 'Develop secure payment APIs and microservices in Java and Node.js.', skills: ['Java', 'Node.js', 'SQL'], eligibility: { minCgpa: 7, maxBacklogs: 0, branches: ['CSE', 'IT', 'ECE'], graduationYears: [2027] }, deadline: d(3), driveDate: d(8), status: 'open' });
  await drive('mech', 'greenleaf', { title: 'Graduate Engineer – Manufacturing', type: 'Full-time', ctc: 5, location: 'Chennai', openings: 12, description: 'Work on production planning, quality and design improvements for electric two-wheelers.', skills: ['AutoCAD', 'SolidWorks'], eligibility: { minCgpa: 6.5, maxBacklogs: 1, branches: ['ME', 'EEE', 'CE'], graduationYears: [2027] }, deadline: d(9), driveDate: d(14), status: 'open' });
  await drive('electrical', 'voltline', { title: 'Electrical Design Engineer', type: 'Full-time', ctc: 6, location: 'Noida', openings: 6, description: 'Design electrical layouts for solar and industrial power projects.', skills: ['Power Systems', 'AutoCAD Electrical'], eligibility: { minCgpa: 7, maxBacklogs: 0, branches: ['EEE', 'ECE'], graduationYears: [2027] }, deadline: d(12), driveDate: d(16), status: 'open' });
  await drive('uxintern', 'pixelcraft', { title: 'UI/UX and Frontend Intern', type: 'Internship', stipend: 25000, location: 'Gurugram (hybrid)', openings: 4, description: 'Six-month internship designing and building web interfaces with Figma and React.', skills: ['Figma', 'React', 'CSS'], rounds: ['Portfolio review', 'Interview'], eligibility: { minCgpa: 7, maxBacklogs: 0, branches: ['CSE', 'IT'], graduationYears: [2028] }, deadline: d(15), driveDate: d(18), status: 'open' });
  await drive('dsintern', 'quantix', { title: 'Data Science Intern', type: 'Internship', stipend: 30000, location: 'Hyderabad', openings: 3, description: 'Summer internship on forecasting models for retail demand.', skills: ['Python', 'Statistics', 'Machine Learning'], eligibility: { minCgpa: 7.5, maxBacklogs: 0, branches: ['CSE', 'IT', 'ECE'], graduationYears: [2028] }, deadline: d(20), driveDate: d(24), status: 'pending' });

  // Applications with a realistic history. Each step: [status, daysAgo]
  const apps = [];
  const at = (n) => new Date(Date.now() - n * 864e5);
  function app(studentKey, driveKey, steps, extra = {}) {
    const dr = DR[driveKey];
    const last = steps[steps.length - 1][0];
    apps.push({
      student: S[studentKey].user._id,
      profile: S[studentKey].profile._id,
      drive: dr._id,
      company: dr.company,
      status: last,
      offerCtc: last === 'selected' && dr.type === 'Full-time' ? dr.ctc : null,
      history: steps.map(([status, ago]) => ({ status, at: at(ago), by: status === 'applied' || status === 'withdrawn' ? 'student' : 'recruiter' })),
      createdAt: at(steps[0][1]),
      updatedAt: at(steps[steps.length - 1][1]),
      ...extra,
    });
  }
  const past = (date, time, mode = 'Offline', venue = 'Placement Cell, Block A') => ({ date, time, mode, venue });

  // Closed drives with results
  app('rohit', 'cloud', [['applied', 40], ['shortlisted', 33], ['interview', 30], ['selected', 24]], { interview: past(d(-26), '10:00') });
  app('meera', 'cloud', [['applied', 40], ['shortlisted', 33], ['interview', 30], ['selected', 24]], { interview: past(d(-26), '11:00') });
  app('vikas', 'cloud', [['applied', 39], ['shortlisted', 33], ['interview', 30], ['selected', 24]], { interview: past(d(-26), '12:00') });
  app('harsh', 'cloud', [['applied', 39], ['shortlisted', 33], ['rejected', 29]]);
  app('aditya', 'cloud', [['applied', 38], ['shortlisted', 33], ['interview', 30], ['rejected', 24]], { interview: past(d(-26), '14:00') });
  app('karan', 'get', [['applied', 28], ['shortlisted', 22], ['interview', 19], ['selected', 14]], { interview: past(d(-16), '10:30') });
  app('harsh', 'get', [['applied', 27], ['shortlisted', 22], ['interview', 19], ['selected', 14]], { interview: past(d(-16), '11:30') });
  app('divya', 'get', [['applied', 27], ['rejected', 21]]);
  // Data Analyst: interviews in progress
  app('ananya', 'analyst', [['applied', 12], ['shortlisted', 4], ['interview', 2]], { interview: { date: d(2), time: '10:30', mode: 'Online', venue: 'https://meet.google.com/abc-defg-hij' } });
  app('sneha', 'analyst', [['applied', 12], ['shortlisted', 4], ['interview', 2]], { interview: { date: d(2), time: '11:30', mode: 'Online', venue: 'https://meet.google.com/abc-defg-hij' } });
  app('ishita', 'analyst', [['applied', 11], ['shortlisted', 4]]);
  app('kavya', 'analyst', [['applied', 11], ['shortlisted', 4]]);
  app('aditya', 'analyst', [['applied', 10]]);
  app('priya', 'analyst', [['applied', 10], ['rejected', 4]]);
  app('rahul', 'analyst', [['applied', 9]]);
  // Open drives
  app('sneha', 'sde', [['applied', 2]]);
  app('ishita', 'sde', [['applied', 2]]);
  app('rohit', 'backend', [['applied', 1]]);
  app('rahul', 'backend', [['applied', 3]]);
  app('kavya', 'backend', [['applied', 3]]);
  app('meera', 'backend', [['applied', 2], ['shortlisted', 1]]);
  app('arjun', 'mech', [['applied', 4]]);
  app('aman', 'mech', [['applied', 4], ['shortlisted', 1]]);
  app('saurabh', 'mech', [['applied', 3]]);
  app('neha', 'mech', [['applied', 3]]);
  app('manish', 'mech', [['applied', 2], ['withdrawn', 1]]);
  app('divya', 'electrical', [['applied', 2]]);
  app('riya', 'uxintern', [['applied', 5], ['shortlisted', 2]]);
  app('tanmay', 'uxintern', [['applied', 4]]);
  await Application.insertMany(apps, { timestamps: false });

  await Announcement.insertMany([
    { title: 'Placement season 2026–27 guidelines', body: 'Keep your profile and resume link up to date. Once you receive a full-time offer, you may apply only to roles that pay at least 1.5 times your current offer (dream-offer rule). Attendance at every round you are shortlisted for is mandatory.', audience: 'students', pinned: true, createdBy: admin._id },
    { title: 'Resume review workshop', body: `The placement cell will review resumes on ${d(4)} from 2:00 PM in Seminar Hall 2. Bring a printed copy.`, audience: 'students', createdBy: admin._id },
    { title: 'Campus interview rooms', body: 'Recruiters can book interview rooms in Block A through the placement cell at least two days before the drive date.', audience: 'recruiters', createdBy: admin._id },
  ]);

  await Notification.insertMany([
    { user: S.ananya.user._id, title: 'Interview scheduled', message: `Quantix Analytics – Data Analyst: ${d(2)} at 10:30 (Online).`, link: '/student/applications' },
    { user: S.ananya.user._id, title: 'You have been shortlisted', message: 'Quantix Analytics shortlisted you for Data Analyst.', link: '/student/applications', read: true },
    { user: S.ananya.user._id, title: 'New drive you are eligible for', message: `BlueOrbit Systems – Software Development Engineer. Apply before ${d(6)}.`, link: `/student/drives/${DR.sde._id}` },
    { user: admin._id, title: 'New drive awaiting approval', message: 'Quantix Analytics: Data Science Intern', link: '/admin/drives' },
    { user: admin._id, title: 'New recruiter registration', message: 'Skybridge Infra is waiting for approval', link: '/admin/recruiters' },
  ]);

  log('Database seeded successfully.');
  log(`  TPO admin : ${admin.email} / ${process.env.ADMIN_PASSWORD || 'Admin@123'}`);
  log(`  Recruiter : recruiter@blueorbit.com / ${RECRUITER_PASSWORD}  (all recruiters use this password)`);
  log(`  Student   : student@smartcampus.edu / ${STUDENT_PASSWORD}  (all students use this password)`);
  return { S, C, DR, admin };
}

module.exports = { seedDatabase };

if (require.main === module) {
  (async () => {
    if (!process.env.MONGODB_URI) {
      console.error('MONGODB_URI is not set. Add it to backend/.env first.');
      process.exit(1);
    }
    await mongoose.connect(process.env.MONGODB_URI);
    await seedDatabase();
    await mongoose.disconnect();
  })().catch(async (err) => {
    console.error('Seeding failed:', err);
    await mongoose.disconnect();
    process.exit(1);
  });
}
