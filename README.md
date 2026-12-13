# Smart Campus Placement Portal

A full-stack web application (MERN stack) that runs a college's campus placement process: students apply to drives they are eligible for, recruiters move applicants through selection rounds, and the Training & Placement Officer (TPO) approves companies and drives and tracks placement statistics.

- **Frontend:** React 19, Vite, Tailwind CSS 4, React Router, Axios
- **Backend:** Node.js, Express 5, Mongoose 9, JWT, bcrypt
- **Database:** MongoDB (MongoDB Atlas in production)
- **Hosting:** Vercel (frontend + backend), MongoDB Atlas (database)

## Live demo

- **Website:** https://smartcampus-placement-portal.vercel.app
- **API health check:** https://smart-campus-placement-api.vercel.app/api/health

Use the demo logins below. Deployment is done with the Vercel CLI, so the live site does not depend on this GitHub repository.

The viva and pitch guide is in `Viva_and_Pitch_Guide.pdf`.

## Features

| Role | What they can do |
| --- | --- |
| Student | Register with academic details, keep a profile (CGPA, backlogs, skills, resume link), see every open drive with an automatic eligibility check and the exact reasons when not eligible, apply once per drive, track each application through Applied → Shortlisted → Interview → Selected with full history, see interview schedules, withdraw before the interview stage, read notices, receive notifications |
| Recruiter | Register a company (approved by the TPO), post drives with eligibility rules (branches, batch, minimum CGPA, maximum backlogs), filter applicants, shortlist or reject in bulk, schedule online/offline interviews, select candidates, export applicants to CSV |
| TPO (admin) | Dashboard with placement %, highest and average package, branch-wise placement and selection funnel; verify student profiles; approve recruiters and drives; close or reopen drives; block users; publish notices; placement report with CSV export |

Key rules enforced by the server:

- **Eligibility engine:** branch, batch, CGPA, backlogs, profile verification, drive status and deadline are checked before an application is accepted.
- **Dream-offer rule:** a student holding a full-time offer may apply only to full-time roles paying at least 1.5× that offer (`DREAM_MULTIPLIER`).
- **One application per drive:** checked in code and guaranteed by a unique index on `(student, drive)`.
- **Status pipeline:** only allowed transitions are accepted; selected, rejected and withdrawn are final.
- **Re-verification:** changing academic details sends the profile back to the TPO for verification.
- **Approval workflow:** recruiters must be approved before posting; drives must be approved before students can see them. When a drive opens, every eligible verified student is notified.

## Run it on your computer

Requirements: **Node.js 18 or newer**.

```bash
# terminal 1 – API with a temporary in-memory database and demo data
cd backend
npm install
npm run dev:memory        # http://localhost:5000

# terminal 2 – website
cd frontend
npm install
npm run dev               # http://localhost:5173
```

With a real database: copy `backend/.env.example` to `backend/.env`, fill in `MONGODB_URI` and `JWT_SECRET`, run `npm run seed` once, then `npm run dev`.

## Demo logins

| Role | Email | Password |
| --- | --- | --- |
| TPO admin | tpo@smartcampus.edu | Admin@123 |
| Recruiter | recruiter@blueorbit.com (any seeded recruiter) | Recruiter@123 |
| Student | student@smartcampus.edu (any seeded student) | Student@123 |

The login page has one-click buttons that fill these in.

## Tests

```bash
cd backend
npm test
```

Ten end-to-end API tests cover login, eligibility with reasons, duplicate applications, verification, deadlines, recruiter and drive approval, the dream-offer rule, the recruiter pipeline with interview scheduling and bulk actions, withdrawal, notifications, role-based access and TPO statistics.

## Deploy

1. **Database:** MongoDB Atlas free M0 cluster (Mumbai region recommended), a database user, network access `0.0.0.0/0`.
2. **Backend:** from `backend/`, `vercel --prod`, with environment variables `MONGODB_URI`, `JWT_SECRET`, `CLIENT_URL`, `NODE_ENV=production`, `APP_TIMEZONE=Asia/Kolkata`. `vercel.json` runs the API in the Mumbai region (`bom1`). Run `npm run seed` once against the Atlas database.
3. **Frontend:** from `frontend/`, set `VITE_API_URL=https://<backend-url>/api` and run `vercel --prod`.

## Folder structure

```
backend/
  api/index.js            Vercel serverless entry
  scripts/dev-memory.js   API with an in-memory MongoDB and demo data
  src/
    app.js, server.js, seed.js
    models/               User, StudentProfile, Company, Drive, Application, Announcement, Notification
    controllers/          auth, student, recruiter, staff (applicants), admin, common
    routes/index.js       All routes with role middleware
    middleware/           JWT + roles, error handler
    utils/                eligibility engine, notifications, constants, time, formatting
  tests/api.test.js
frontend/src/
  api/, context/, layouts/, components/ (ApplicantsView, DriveForm, NotificationBell, charts, ui)
  pages/                  Home, Login, Register, Notices
  pages/student/, pages/recruiter/, pages/admin/
```
