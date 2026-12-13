import { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Building2, GraduationCap, UserPlus } from 'lucide-react';
import { errorMessage } from '../api/client';
import { homePathFor, useAuth } from '../context/AuthContext';
import { Spinner, Tabs } from '../components/ui';
import { BRANCHES, BRANCH_CODES, GRAD_YEARS } from '../utils/helpers';

export default function Register() {
  const { user, register } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [role, setRole] = useState(params.get('role') === 'recruiter' ? 'recruiter' : 'student');
  const [form, setForm] = useState({
    name: '', email: '', phone: '', password: '',
    rollNo: '', branch: 'CSE', graduationYear: 2027, cgpa: '', backlogs: 0,
    companyName: '', website: '', industry: '', location: '',
  });
  const [loading, setLoading] = useState(false);

  if (user) return <Navigate to={homePathFor(user.role)} replace />;
  const set = (f) => (e) => setForm({ ...form, [f]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    if (form.password.length < 6) return toast.error('Password must be at least 6 characters');
    const base = { role, name: form.name, email: form.email, phone: form.phone, password: form.password };
    const payload = role === 'student'
      ? { ...base, rollNo: form.rollNo, branch: form.branch, graduationYear: Number(form.graduationYear), cgpa: Number(form.cgpa), backlogs: Number(form.backlogs) }
      : { ...base, companyName: form.companyName, website: form.website, industry: form.industry, location: form.location };
    setLoading(true);
    try {
      const u = await register(payload);
      toast.success(role === 'student' ? 'Account created. The placement cell will verify your profile.' : 'Account created. The placement cell will approve your company.');
      navigate(homePathFor(u.role), { replace: true });
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container-app flex justify-center py-12">
      <div className="card w-full max-w-2xl p-6 sm:p-8">
        <div className="mb-6 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-50 text-primary-600">
            <UserPlus className="h-6 w-6" />
          </span>
          <h1 className="mt-4 text-2xl font-bold text-slate-900">Create your account</h1>
        </div>
        <div className="mb-6 flex justify-center">
          <Tabs
            value={role}
            onChange={setRole}
            tabs={[
              { value: 'student', label: 'I am a student' },
              { value: 'recruiter', label: 'I am a recruiter' },
            ]}
          />
        </div>

        <form onSubmit={submit} className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="r-name">{role === 'student' ? 'Full name' : 'Your name (HR contact)'}</label>
              <input id="r-name" required className="input" value={form.name} onChange={set('name')} />
            </div>
            <div>
              <label className="label" htmlFor="r-email">{role === 'student' ? 'College email' : 'Work email'}</label>
              <input id="r-email" type="email" required className="input" value={form.email} onChange={set('email')} />
            </div>
            <div>
              <label className="label" htmlFor="r-phone">Phone</label>
              <input id="r-phone" className="input" value={form.phone} onChange={set('phone')} />
            </div>
            <div>
              <label className="label" htmlFor="r-pass">Password</label>
              <input id="r-pass" type="password" required minLength={6} className="input" placeholder="Min 6 characters" value={form.password} onChange={set('password')} />
            </div>
          </div>

          {role === 'student' ? (
            <div className="rounded-2xl bg-slate-50 p-4">
              <p className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-800"><GraduationCap className="h-4 w-4" /> Academic details (verified by the TPO)</p>
              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="label" htmlFor="r-roll">Roll number</label>
                  <input id="r-roll" required className="input uppercase" value={form.rollNo} onChange={set('rollNo')} />
                </div>
                <div className="sm:col-span-2">
                  <label className="label" htmlFor="r-branch">Branch</label>
                  <select id="r-branch" className="input" value={form.branch} onChange={set('branch')}>
                    {BRANCH_CODES.map((b) => <option key={b} value={b}>{b} – {BRANCHES[b]}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label" htmlFor="r-year">Graduation year</label>
                  <select id="r-year" className="input" value={form.graduationYear} onChange={set('graduationYear')}>
                    {GRAD_YEARS.map((y) => <option key={y}>{y}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label" htmlFor="r-cgpa">CGPA (out of 10)</label>
                  <input id="r-cgpa" type="number" step="0.01" min="0" max="10" required className="input" value={form.cgpa} onChange={set('cgpa')} />
                </div>
                <div>
                  <label className="label" htmlFor="r-back">Active backlogs</label>
                  <input id="r-back" type="number" min="0" className="input" value={form.backlogs} onChange={set('backlogs')} />
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl bg-slate-50 p-4">
              <p className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-800"><Building2 className="h-4 w-4" /> Company details (approved by the TPO)</p>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="label" htmlFor="r-company">Company name</label>
                  <input id="r-company" required className="input" value={form.companyName} onChange={set('companyName')} />
                </div>
                <div>
                  <label className="label" htmlFor="r-web">Website</label>
                  <input id="r-web" type="url" className="input" placeholder="https://" value={form.website} onChange={set('website')} />
                </div>
                <div>
                  <label className="label" htmlFor="r-ind">Industry</label>
                  <input id="r-ind" className="input" value={form.industry} onChange={set('industry')} />
                </div>
                <div>
                  <label className="label" htmlFor="r-loc">Location</label>
                  <input id="r-loc" className="input" value={form.location} onChange={set('location')} />
                </div>
              </div>
            </div>
          )}

          <button type="submit" className="btn-primary w-full py-3" disabled={loading}>
            {loading && <Spinner className="h-4 w-4" />} Create account
          </button>
        </form>
        <p className="mt-6 text-center text-sm text-slate-500">
          Already registered? <Link to="/login" className="font-semibold text-primary-600 hover:underline">Login</Link>
        </p>
      </div>
    </div>
  );
}
