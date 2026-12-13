import { Route, Routes, useParams } from 'react-router-dom';
import PublicLayout from './layouts/PublicLayout';
import DashboardLayout from './layouts/DashboardLayout';
import ProtectedRoute from './components/ProtectedRoute';
import ApplicantsView from './components/ApplicantsView';

import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import NotFound from './pages/NotFound';
import Notices from './pages/Notices';

import StudentDashboard from './pages/student/StudentDashboard';
import StudentDrives from './pages/student/StudentDrives';
import StudentDriveDetails from './pages/student/StudentDriveDetails';
import StudentApplications from './pages/student/StudentApplications';
import StudentProfile from './pages/student/StudentProfile';

import RecruiterDashboard from './pages/recruiter/RecruiterDashboard';
import RecruiterDrives from './pages/recruiter/RecruiterDrives';
import RecruiterCompany from './pages/recruiter/RecruiterCompany';

import AdminDashboard from './pages/admin/AdminDashboard';
import AdminStudents from './pages/admin/AdminStudents';
import AdminRecruiters from './pages/admin/AdminRecruiters';
import AdminDrives from './pages/admin/AdminDrives';
import AdminPlacements from './pages/admin/AdminPlacements';
import AdminNotices from './pages/admin/AdminNotices';

function Applicants({ backTo }) {
  const { id } = useParams();
  return <ApplicantsView key={id} driveId={id} backTo={backTo} />;
}

const panel = (role) => (
  <ProtectedRoute roles={[role]}>
    <DashboardLayout role={role} />
  </ProtectedRoute>
);

export default function App() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="*" element={<NotFound />} />
      </Route>

      <Route path="/student" element={panel('student')}>
        <Route index element={<StudentDashboard />} />
        <Route path="drives" element={<StudentDrives />} />
        <Route path="drives/:id" element={<StudentDriveDetails />} />
        <Route path="applications" element={<StudentApplications />} />
        <Route path="profile" element={<StudentProfile />} />
        <Route path="notices" element={<Notices />} />
      </Route>

      <Route path="/recruiter" element={panel('recruiter')}>
        <Route index element={<RecruiterDashboard />} />
        <Route path="drives" element={<RecruiterDrives />} />
        <Route path="drives/:id" element={<Applicants backTo="/recruiter/drives" />} />
        <Route path="company" element={<RecruiterCompany />} />
        <Route path="notices" element={<Notices />} />
      </Route>

      <Route path="/admin" element={panel('admin')}>
        <Route index element={<AdminDashboard />} />
        <Route path="students" element={<AdminStudents />} />
        <Route path="recruiters" element={<AdminRecruiters />} />
        <Route path="drives" element={<AdminDrives />} />
        <Route path="drives/:id" element={<Applicants backTo="/admin/drives" />} />
        <Route path="placements" element={<AdminPlacements />} />
        <Route path="notices" element={<AdminNotices />} />
      </Route>
    </Routes>
  );
}
