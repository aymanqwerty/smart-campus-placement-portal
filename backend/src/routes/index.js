const express = require('express');
const { protect, authorize } = require('../middleware/auth');
const auth = require('../controllers/authController');
const student = require('../controllers/studentController');
const recruiter = require('../controllers/recruiterController');
const staff = require('../controllers/staffController');
const admin = require('../controllers/adminController');
const common = require('../controllers/commonController');

// Auth
const authRoutes = express.Router();
authRoutes.post('/register', auth.register);
authRoutes.post('/login', auth.login);
authRoutes.get('/me', protect, auth.me);
authRoutes.put('/password', protect, auth.changePassword);

// Public
const publicRoutes = express.Router();
publicRoutes.get('/stats', common.publicStats);

// Student
const studentRoutes = express.Router();
studentRoutes.use(protect, authorize('student'));
studentRoutes.get('/profile', student.getProfile);
studentRoutes.put('/profile', student.updateProfile);
studentRoutes.get('/dashboard', student.dashboard);
studentRoutes.get('/drives', student.listDrives);
studentRoutes.get('/drives/:id', student.getDrive);
studentRoutes.post('/drives/:id/apply', student.apply);
studentRoutes.get('/applications', student.myApplications);
studentRoutes.patch('/applications/:id/withdraw', student.withdraw);

// Recruiter
const recruiterRoutes = express.Router();
recruiterRoutes.use(protect, authorize('recruiter'));
recruiterRoutes.get('/company', recruiter.getCompany);
recruiterRoutes.put('/company', recruiter.updateCompany);
recruiterRoutes.get('/dashboard', recruiter.dashboard);
recruiterRoutes.get('/drives', recruiter.listDrives);
recruiterRoutes.post('/drives', recruiter.createDrive);
recruiterRoutes.put('/drives/:id', recruiter.updateDrive);
recruiterRoutes.patch('/drives/:id/close', recruiter.closeDrive);

// Applicant management: recruiter (own drives) and TPO (all drives)
const staffRoutes = express.Router();
staffRoutes.use(protect, authorize('recruiter', 'admin'));
staffRoutes.get('/drives/:id/applicants', staff.listApplicants);
staffRoutes.patch('/applications/bulk', staff.bulkUpdate);
staffRoutes.patch('/applications/:id', staff.updateApplication);

// Admin (TPO)
const adminRoutes = express.Router();
adminRoutes.use(protect, authorize('admin'));
adminRoutes.get('/stats', admin.stats);
adminRoutes.get('/students', admin.listStudents);
adminRoutes.patch('/students/:id/verify', admin.setVerified);
adminRoutes.get('/recruiters', admin.listRecruiters);
adminRoutes.patch('/recruiters/:id/approve', admin.setApproved);
adminRoutes.patch('/users/:id/status', admin.toggleUserStatus);
adminRoutes.get('/drives', admin.listDrives);
adminRoutes.patch('/drives/:id/status', admin.setDriveStatus);
adminRoutes.get('/placements', admin.placements);
adminRoutes.get('/announcements', admin.listAnnouncements);
adminRoutes.post('/announcements', admin.createAnnouncement);
adminRoutes.delete('/announcements/:id', admin.deleteAnnouncement);

// Any logged-in user
const commonRoutes = express.Router();
commonRoutes.get('/announcements', protect, common.announcements);
commonRoutes.get('/notifications', protect, common.notifications);
commonRoutes.patch('/notifications/read-all', protect, common.markAllRead);
commonRoutes.patch('/notifications/:id/read', protect, common.markRead);

module.exports = { authRoutes, publicRoutes, studentRoutes, recruiterRoutes, staffRoutes, adminRoutes, commonRoutes };
