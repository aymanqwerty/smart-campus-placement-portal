import { useEffect } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { LayoutDashboard } from 'lucide-react';
import Logo from '../components/Logo';
import { homePathFor, useAuth } from '../context/AuthContext';

export default function PublicLayout() {
  const { pathname } = useLocation();
  const { user } = useAuth();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur">
        <nav className="container-app flex h-16 items-center justify-between">
          <Logo />
          <div className="flex items-center gap-2">
            {user ? (
              <Link to={homePathFor(user.role)} className="btn-primary">
                <LayoutDashboard className="h-4 w-4" /> Go to dashboard
              </Link>
            ) : (
              <>
                <Link to="/login" className="btn-outline">Login</Link>
                <Link to="/register" className="btn-primary hidden sm:inline-flex">Register</Link>
              </>
            )}
          </div>
        </nav>
      </header>
      <main className="flex-1">
        <Outlet />
      </main>
      <footer className="border-t border-slate-200 bg-white py-6 text-center text-xs text-slate-400">
        © {new Date().getFullYear()} Smart Campus Placement Portal · Training &amp; Placement Cell · College Project
      </footer>
    </div>
  );
}
