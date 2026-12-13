// End-to-end API tests. Run with: npm test
// Uses a temporary in-memory MongoDB filled with the demo data.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { MongoMemoryServer } = require('mongodb-memory-server');
const mongoose = require('mongoose');

let mongo;
let server;
let base;
let data;

async function api(method, path, { token, body } = {}) {
  const res = await fetch(`${base}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, data: await res.json() };
}
const login = async (email, password) => (await api('POST', '/api/auth/login', { body: { email, password } })).data.token;
const student = (email) => login(email, 'Student@123');
const recruiter = (email) => login(email, 'Recruiter@123');
const admin = () => login('tpo@smartcampus.edu', 'Admin@123');
const plusDays = (n) => new Date(Date.now() + n * 864e5 + 5.5 * 36e5).toISOString().slice(0, 10);

before(async () => {
  mongo = await MongoMemoryServer.create();
  process.env.MONGODB_URI = mongo.getUri('placement-test');
  process.env.JWT_SECRET = 'test-secret';
  process.env.NODE_ENV = 'test';
  const connectDB = require('../src/config/db');
  const { seedDatabase } = require('../src/seed');
  await connectDB();
  data = await seedDatabase({ log: () => {} });
  const app = require('../src/app');
  server = app.listen(0);
  base = `http://localhost:${server.address().port}`;
});

after(async () => {
  server?.close();
  await mongoose.disconnect();
  await mongo?.stop();
});

test('health check and public statistics', async () => {
  assert.equal((await api('GET', '/api/health')).data.database, 'connected');
  const { data: pub } = await api('GET', '/api/public/stats');
  assert.equal(pub.stats.companies, 7);
  assert.equal(pub.stats.offers, 5);
  assert.equal(pub.stats.highestCtc, 6.5);
  assert.ok(pub.drives.length > 0);
});

test('login for every role; wrong password and unknown routes', async () => {
  assert.ok(await student('student@smartcampus.edu'));
  assert.ok(await recruiter('recruiter@blueorbit.com'));
  assert.ok(await admin());
  assert.equal((await api('POST', '/api/auth/login', { body: { email: 'student@smartcampus.edu', password: 'nope' } })).status, 401);
  assert.equal((await api('GET', '/api/does-not-exist')).status, 404);
});

test('drive list shows eligibility with reasons', async () => {
  const token = await student('student@smartcampus.edu');
  const { data: res } = await api('GET', '/api/student/drives', { token });
  const sde = res.drives.find((d) => d.title === 'Software Development Engineer');
  const mech = res.drives.find((d) => d.title.startsWith('Graduate Engineer'));
  assert.equal(sde.eligibility.eligible, true);
  assert.equal(mech.eligibility.eligible, false);
  assert.match(mech.eligibility.reasons.join(' '), /branches/);
  const only = await api('GET', '/api/student/drives?eligibleOnly=true', { token });
  assert.ok(only.data.drives.every((d) => d.eligibility.eligible));
});

test('apply once; duplicates and ineligible drives are rejected', async () => {
  const token = await student('student@smartcampus.edu');
  const sde = data.DR.sde._id;
  const ok = await api('POST', `/api/student/drives/${sde}/apply`, { token });
  assert.equal(ok.status, 201);
  assert.equal(ok.data.application.status, 'applied');
  assert.equal((await api('POST', `/api/student/drives/${sde}/apply`, { token })).status, 409);
  const bad = await api('POST', `/api/student/drives/${data.DR.mech._id}/apply`, { token });
  assert.equal(bad.status, 400);
  assert.ok(bad.data.details.length >= 1);
});

test('unverified students cannot apply until the TPO verifies them', async () => {
  const token = await student('yash@smartcampus.edu');
  const blocked = await api('POST', `/api/student/drives/${data.DR.backend._id}/apply`, { token });
  assert.equal(blocked.status, 400);
  assert.match(blocked.data.message, /not yet verified/);
  const adminToken = await admin();
  await api('PATCH', `/api/admin/students/${data.S.yash.profile._id}/verify`, { token: adminToken, body: { verified: true } });
  assert.equal((await api('POST', `/api/student/drives/${data.DR.backend._id}/apply`, { token })).status, 201);
});

test('registration, deadline check and re-verification after academic changes', async () => {
  const reg = await api('POST', '/api/auth/register', {
    body: { role: 'student', name: 'Test Student', email: 'test@smartcampus.edu', password: 'secret123', rollNo: 'CS27999', branch: 'CSE', graduationYear: 2027, cgpa: 9.1, backlogs: 0 },
  });
  assert.equal(reg.status, 201);
  const token = reg.data.token;
  const adminToken = await admin();
  await api('PATCH', `/api/admin/students/${reg.data.user.profile._id}/verify`, { token: adminToken, body: { verified: true } });

  const late = await api('POST', `/api/student/drives/${data.DR.analyst._id}/apply`, { token });
  assert.equal(late.status, 400);
  assert.match(late.data.details.join(' '), /deadline has passed/);

  const upd = await api('PUT', '/api/student/profile', { token, body: { cgpa: 9.3 } });
  assert.equal(upd.data.profile.isVerified, false);
  assert.match(upd.data.message, /verify your profile again/);
});

test('new recruiter must be approved; drive must be approved; dream-offer rule applies', async () => {
  const reg = await api('POST', '/api/auth/register', {
    body: { role: 'recruiter', name: 'HR Person', email: 'hr@newco.com', password: 'secret123', companyName: 'NewCo Labs' },
  });
  assert.equal(reg.status, 201);
  const rToken = reg.data.token;
  const driveBody = {
    title: 'Associate Engineer', type: 'Full-time', ctc: 8, deadline: plusDays(5),
    eligibility: { minCgpa: 6, maxBacklogs: 0, branches: ['CSE', 'IT'], graduationYears: [2027] },
  };
  assert.equal((await api('POST', '/api/recruiter/drives', { token: rToken, body: driveBody })).status, 403);

  const adminToken = await admin();
  await api('PATCH', `/api/admin/recruiters/${reg.data.user.company._id}/approve`, { token: adminToken, body: { approved: true } });
  const created = await api('POST', '/api/recruiter/drives', { token: rToken, body: driveBody });
  assert.equal(created.status, 201);
  assert.equal(created.data.drive.status, 'pending');
  const driveId = created.data.drive._id;

  const rohit = await student('rohit@smartcampus.edu');
  assert.equal((await api('POST', `/api/student/drives/${driveId}/apply`, { token: rohit })).status, 400, 'pending drive is closed to students');

  const opened = await api('PATCH', `/api/admin/drives/${driveId}/status`, { token: adminToken, body: { status: 'open' } });
  assert.match(opened.data.message, /eligible student\(s\) notified/);

  // Rohit holds a 6.5 LPA offer, so an 8 LPA role is below 1.5 x 6.5 = 9.75
  const dream = await api('POST', `/api/student/drives/${driveId}/apply`, { token: rohit });
  assert.equal(dream.status, 400);
  assert.match(dream.data.message, /Dream-offer rule/);
  // an unplaced student can apply
  assert.equal((await api('POST', `/api/student/drives/${driveId}/apply`, { token: await student('rahul@smartcampus.edu') })).status, 201);
});

test('recruiter moves applicants through the rounds; other recruiters are blocked', async () => {
  const token = await recruiter('recruiter@blueorbit.com');
  const sde = data.DR.sde._id;
  const list = await api('GET', `/api/staff/drives/${sde}/applicants`, { token });
  assert.equal(list.status, 200);
  const sneha = list.data.applicants.find((a) => a.student.rollNo === 'CS27003');

  assert.equal((await api('GET', `/api/staff/drives/${sde}/applicants`, { token: await recruiter('talent@vertexfin.com') })).status, 403);

  assert.equal((await api('PATCH', `/api/staff/applications/${sneha._id}`, { token, body: { status: 'interview' } })).status, 400, 'applied cannot jump to interview');
  assert.equal((await api('PATCH', `/api/staff/applications/${sneha._id}`, { token, body: { status: 'shortlisted' } })).status, 200);
  assert.equal((await api('PATCH', `/api/staff/applications/${sneha._id}`, { token, body: { status: 'interview' } })).status, 400, 'interview needs a schedule');
  const iv = await api('PATCH', `/api/staff/applications/${sneha._id}`, { token, body: { status: 'interview', interview: { date: plusDays(3), time: '10:00', mode: 'Online', venue: 'Meet link' } } });
  assert.equal(iv.data.application.status, 'interview');
  const sel = await api('PATCH', `/api/staff/applications/${sneha._id}`, { token, body: { status: 'selected' } });
  assert.equal(sel.data.application.offerCtc, 12);
  assert.equal((await api('PATCH', `/api/staff/applications/${sneha._id}`, { token, body: { status: 'rejected' } })).status, 400, 'selected is final');

  const others = list.data.applicants.filter((a) => a._id !== sneha._id).map((a) => a._id);
  const bulk = await api('PATCH', '/api/staff/applications/bulk', { token, body: { ids: others, status: 'shortlisted' } });
  assert.equal(bulk.data.updated, others.length);

  const sToken = await student('sneha@smartcampus.edu');
  const notes = await api('GET', '/api/notifications', { token: sToken });
  assert.ok(notes.data.notifications.some((n) => /selected/i.test(n.title)));
  assert.ok(notes.data.unread > 0);
  await api('PATCH', '/api/notifications/read-all', { token: sToken });
  assert.equal((await api('GET', '/api/notifications', { token: sToken })).data.unread, 0);
});

test('students can withdraw only before the interview stage', async () => {
  const token = await student('student@smartcampus.edu');
  const { data: res } = await api('GET', '/api/student/applications', { token });
  const sde = res.applications.find((a) => a.drive.title === 'Software Development Engineer');
  const analyst = res.applications.find((a) => a.drive.title === 'Data Analyst');
  assert.equal((await api('PATCH', `/api/student/applications/${sde._id}/withdraw`, { token })).data.application.status, 'withdrawn');
  assert.equal((await api('PATCH', `/api/student/applications/${analyst._id}/withdraw`, { token })).status, 400);
});

test('role-based access and TPO statistics', async () => {
  const sToken = await student('student@smartcampus.edu');
  assert.equal((await api('GET', '/api/admin/stats', { token: sToken })).status, 403);
  assert.equal((await api('GET', '/api/recruiter/dashboard', { token: sToken })).status, 403);
  assert.equal((await api('GET', '/api/student/dashboard')).status, 401);

  const token = await admin();
  const { data: s } = await api('GET', '/api/admin/stats?batch=2027', { token });
  assert.equal(s.stats.offers, 6); // 5 seeded + Sneha's 12 LPA offer
  assert.equal(s.stats.highestCtc, 12);
  assert.ok(s.stats.placementPercent > 0);
  assert.equal(s.branchWise.length, 6);
  assert.ok(s.funnel.applied >= s.funnel.shortlisted && s.funnel.shortlisted >= s.funnel.selected);

  const unverified = await api('GET', '/api/admin/students?verified=false', { token });
  assert.ok(unverified.data.students.every((st) => !st.isVerified));
  assert.equal((await api('GET', '/api/admin/placements', { token })).data.placements.length, 6);
});
