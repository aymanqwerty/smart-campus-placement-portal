import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Award,
  Briefcase,
  Building2,
  FileText,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  UserRound,
  X,
} from 'lucide-react';
import Logo from '../components/Logo';
import Avatar from '../components/Avatar';
import NotificationBell from '../components/NotificationBell';
import { useAuth } from '../context/AuthContext';

const NAV = {
  student: [
    { to: '/student', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/student/drives', label: 'Placement Drives', icon: Briefcase },
    { to: '/student/applications', label: 'My Applications', icon: FileText },
    { to: '/student/profile', label: 'My Profile', icon: UserRound },
    { to: '/student/notices', label: 'Notice Board', icon: Megaphone },
  ],
  recruiter: [
    { to: '/recruiter', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/recruiter/drives', label: 'My Drives', icon: Briefcase },
    { to: '/recruiter/company', label: 'Company Profile', icon: Building2 },
    { to: '/recruiter/notices', label: 'Notice Board', icon: Megaphone },
  ],
  admin: [
    { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/admin/students', label: 'Students', icon: GraduationCap },
    { to: '/admin/recruiters', label: 'Recruiters', icon: Building2 },
    { to: '/admin/drives', label: 'Drives', icon: Briefcase },
    { to: '/admin/placements', label: 'Placements', icon: Award },
    { to: '/admin/notices', label: 'Notices', icon: Megaphone },
  ],
};

const TITLES = { student: 'Student portal', recruiter: 'Recruiter portal', admin: 'Placement cell (TPO)' };

export default function DashboardLayout({ role }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
    window.scrollTo(0, 0);
  }, [pathname]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center justify-between border-b border-slate-200 px-5">
        <Logo to={`/${role}`} />
        <button className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 lg:hidden" onClick={() => setOpen(false)} aria-label="Close menu">
          <X className="h-5 w-5" />
        </button>
      </div>
      <div className="px-5 pt-5 pb-2 text-xs font-semibold tracking-wider text-slate-400 uppercase">{TITLES[role]}</div>
      <nav className="flex-1 space-y-1 px-3">
        {NAV[role].map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                isActive ? 'bg-primary-600 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`
            }
          >
            <Icon className="h-5 w-5" />
            {label}
          </NavLink>
        ))}
      </nav>
      <div className="border-t border-slate-200 p-4">
        <div className="flex items-center gap-3">
          <Avatar name={user?.name} className="h-10 w-10" textClass="text-sm" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{user?.name}</p>
            <p className="truncate text-xs text-slate-500">{user?.email}</p>
          </div>
        </div>
        <button onClick={handleLogout} className="btn-outline mt-3 w-full">
          <LogOut className="h-4 w-4" /> Logout
        </button>
      </div>
    </div>
  );

  const banner =
    role === 'student' && user?.profile && !user.profile.isVerified
      ? { text: 'Your profile is waiting for verification by the placement cell. You can browse drives but cannot apply yet.', to: '/student/profile', cta: 'Review profile' }
      : role === 'recruiter' && user?.company && !user.company.isApproved
        ? { text: 'Your company is waiting for approval by the placement cell. You can post drives once it is approved.', to: '/recruiter/company', cta: 'Company profile' }
        : null;

  return (
    <div className="min-h-screen bg-slate-50">
      <aside className="fixed inset-y-0 left-0 hidden w-64 border-r border-slate-200 bg-white lg:block">{sidebar}</aside>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-slate-900/40" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 bg-white shadow-xl">{sidebar}</aside>
        </div>
      )}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-slate-200 bg-white/90 px-4 backdrop-blur sm:px-6 lg:px-8">
          <button className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden" onClick={() => setOpen(true)} aria-label="Open menu">
            <Menu className="h-5 w-5" />
          </button>
          <div className="lg:hidden">
            <Logo to={`/${role}`} />
          </div>
          <div className="ml-auto flex items-center gap-2">
            <NotificationBell />
            <div className="hidden items-center gap-2 sm:flex">
              <Avatar name={user?.name} className="h-8 w-8" textClass="text-xs" />
              <span className="max-w-[160px] truncate text-sm font-medium text-slate-700">{user?.name}</span>
            </div>
          </div>
        </header>
        {banner && (
          <div className="border-b border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-800 sm:px-6 lg:px-8">
            <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-3 gap-y-1">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span className="flex-1">{banner.text}</span>
              <Link to={banner.to} className="font-semibold underline">{banner.cta}</Link>
            </div>
          </div>
        )}
        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

