import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Building2, Eye, EyeOff, GraduationCap, LogIn, ShieldCheck } from 'lucide-react';
import { errorMessage } from '../api/client';
import { homePathFor, useAuth } from '../context/AuthContext';
import { Spinner } from '../components/ui';
import { firstName } from '../utils/helpers';

// Demo accounts created by the seed script
const DEMO = [
  { label: 'Student', icon: GraduationCap, email: 'student@smartcampus.edu', password: 'Student@123' },
  { label: 'Recruiter', icon: Building2, email: 'recruiter@blueorbit.com', password: 'Recruiter@123' },
  { label: 'TPO Admin', icon: ShieldCheck, email: 'tpo@smartcampus.edu', password: 'Admin@123' },
];

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);

  if (user) return <Navigate to={homePathFor(user.role)} replace />;

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const u = await login(form.email, form.password);
      toast.success(`Welcome, ${firstName(u.name)}!`);
      const from = location.state?.from;
      navigate(from && from.startsWith(`/${u.role}`) ? from : homePathFor(u.role), { replace: true });
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container-app flex justify-center py-12 sm:py-16">
      <div className="w-full max-w-md">
        <div className="card p-6 sm:p-8">
          <div className="mb-6 text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-50 text-primary-600">
              <LogIn className="h-6 w-6" />
            </span>
            <h1 className="mt-4 text-2xl font-bold text-slate-900">Login</h1>
            <p className="mt-1 text-sm text-slate-500">Students, recruiters and the placement cell use the same login.</p>
          </div>
          <form onSubmit={submit} className="space-y-4">
            <div>
              <label className="label" htmlFor="email">Email</label>
              <input id="email" type="email" required autoComplete="email" className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
            <div>
              <label className="label" htmlFor="password">Password</label>
              <div className="relative">
                <input id="password" type={show ? 'text' : 'password'} required autoComplete="current-password" className="input pr-11" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
                <button type="button" onClick={() => setShow((s) => !s)} className="absolute top-1/2 right-3 -translate-y-1/2 text-slate-400 hover:text-slate-600" aria-label={show ? 'Hide password' : 'Show password'}>
                  {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
            <button type="submit" className="btn-primary w-full py-3" disabled={loading}>
              {loading && <Spinner className="h-4 w-4" />} Login
            </button>
          </form>
          <p className="mt-6 text-center text-sm text-slate-500">
            New here? <Link to="/register" className="font-semibold text-primary-600 hover:underline">Create an account</Link>
          </p>
        </div>
        <div className="card mt-4 p-4">
          <p className="text-center text-xs font-semibold tracking-wide text-slate-500 uppercase">Demo accounts · click to fill</p>
          <div className="mt-3 grid grid-cols-3 gap-2">
            {DEMO.map(({ label, icon: Icon, email, password }) => (
              <button key={label} type="button" onClick={() => setForm({ email, password })} className="flex flex-col items-center gap-1 rounded-xl border border-slate-200 py-2.5 text-xs font-medium text-slate-600 hover:border-primary-300 hover:bg-primary-50 hover:text-primary-700">
                <Icon className="h-4 w-4" /> {label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
