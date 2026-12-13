import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { BadgeCheck, Clock, ExternalLink, Save } from 'lucide-react';
import api, { errorMessage } from '../../api/client';
import Avatar from '../../components/Avatar';
import ChangePassword from '../../components/ChangePassword';
import { PageHeader, PageLoader, Spinner } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { BRANCHES, BRANCH_CODES, GRAD_YEARS } from '../../utils/helpers';

export default function StudentProfile() {
  const { setUser } = useAuth();
  const [form, setForm] = useState(null);
  const [completion, setCompletion] = useState(0);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get('/student/profile').then(({ data }) => {
      setForm({ ...data.profile, skills: data.profile.skills.join(', ') });
      setCompletion(data.completion);
    }).catch((err) => toast.error(errorMessage(err)));
  }, []);

  if (!form) return <PageLoader />;
  const set = (f) => (e) => setForm({ ...form, [f]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await api.put('/student/profile', {
        name: form.name, phone: form.phone, rollNo: form.rollNo, branch: form.branch, graduationYear: form.graduationYear,
        cgpa: form.cgpa, backlogs: form.backlogs, tenthPercent: form.tenthPercent, twelfthPercent: form.twelfthPercent,
        skills: form.skills, resumeUrl: form.resumeUrl, linkedin: form.linkedin, github: form.github, about: form.about,
      });
      setForm({ ...data.profile, skills: data.profile.skills.join(', ') });
      setCompletion(data.completion);
      const me = await api.get('/auth/me');
      setUser(me.data.user);
      toast.success(data.message);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeader title="My profile" subtitle="Recruiters see this profile when you apply. Academic details are verified by the placement cell." />
      <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
        <form onSubmit={submit} className="space-y-6">
          <section className="card p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
              <Avatar name={form.name} className="h-16 w-16" textClass="text-xl" />
              <div className="flex-1">
                <p className="text-lg font-semibold text-slate-900">{form.name}</p>
                <p className="text-sm text-slate-500">{form.email}</p>
              </div>
              {form.isVerified ? (
                <span className="inline-flex items-center gap-1.5 self-start rounded-full bg-emerald-50 px-3 py-1.5 text-sm font-semibold text-emerald-700 ring-1 ring-emerald-200"><BadgeCheck className="h-4 w-4" /> Verified by TPO</span>
              ) : (
                <span className="inline-flex items-center gap-1.5 self-start rounded-full bg-amber-50 px-3 py-1.5 text-sm font-semibold text-amber-700 ring-1 ring-amber-200"><Clock className="h-4 w-4" /> Awaiting verification</span>
              )}
            </div>
            <div className="mt-4">
              <div className="flex justify-between text-xs text-slate-500"><span>Profile completion</span><span className="font-semibold text-slate-700">{completion}%</span></div>
              <div className="mt-1 h-2 rounded bg-slate-100"><div className="h-2 rounded bg-primary-600" style={{ width: `${completion}%` }} /></div>
            </div>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <div><label className="label" htmlFor="p-name">Full name</label><input id="p-name" required className="input" value={form.name} onChange={set('name')} /></div>
              <div><label className="label" htmlFor="p-phone">Phone</label><input id="p-phone" className="input" value={form.phone || ''} onChange={set('phone')} /></div>
            </div>
          </section>

          <section className="card p-6">
            <h2 className="font-semibold text-slate-900">Academic details</h2>
            <p className="mt-1 text-xs text-amber-700">Changing any of these sends your profile back to the placement cell for verification.</p>
            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              <div><label className="label" htmlFor="p-roll">Roll number</label><input id="p-roll" required className="input uppercase" value={form.rollNo} onChange={set('rollNo')} /></div>
              <div className="sm:col-span-2">
                <label className="label" htmlFor="p-branch">Branch</label>
                <select id="p-branch" className="input" value={form.branch} onChange={set('branch')}>
                  {BRANCH_CODES.map((b) => <option key={b} value={b}>{b} – {BRANCHES[b]}</option>)}
                </select>
              </div>
              <div>
                <label className="label" htmlFor="p-year">Graduation year</label>
                <select id="p-year" className="input" value={form.graduationYear} onChange={set('graduationYear')}>
                  {GRAD_YEARS.map((y) => <option key={y}>{y}</option>)}
                </select>
              </div>
              <div><label className="label" htmlFor="p-cgpa">CGPA</label><input id="p-cgpa" type="number" step="0.01" min="0" max="10" required className="input" value={form.cgpa} onChange={set('cgpa')} /></div>
              <div><label className="label" htmlFor="p-back">Active backlogs</label><input id="p-back" type="number" min="0" className="input" value={form.backlogs} onChange={set('backlogs')} /></div>
              <div><label className="label" htmlFor="p-10">10th %</label><input id="p-10" type="number" step="0.1" min="0" max="100" className="input" value={form.tenthPercent ?? ''} onChange={set('tenthPercent')} /></div>
              <div><label className="label" htmlFor="p-12">12th / Diploma %</label><input id="p-12" type="number" step="0.1" min="0" max="100" className="input" value={form.twelfthPercent ?? ''} onChange={set('twelfthPercent')} /></div>
            </div>
          </section>

          <section className="card p-6">
            <h2 className="font-semibold text-slate-900">Skills and links</h2>
            <div className="mt-4 grid gap-4">
              <div><label className="label" htmlFor="p-skills">Skills <span className="text-slate-400">(comma separated)</span></label><input id="p-skills" className="input" value={form.skills} onChange={set('skills')} /></div>
              <div>
                <label className="label" htmlFor="p-resume">Resume link <span className="text-slate-400">(Google Drive or similar, set to "anyone with the link")</span></label>
                <div className="flex gap-2">
                  <input id="p-resume" type="url" className="input" placeholder="https://" value={form.resumeUrl} onChange={set('resumeUrl')} />
                  {form.resumeUrl && <a href={form.resumeUrl} target="_blank" rel="noreferrer" className="btn-outline" aria-label="Open resume"><ExternalLink className="h-4 w-4" /></a>}
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div><label className="label" htmlFor="p-li">LinkedIn</label><input id="p-li" type="url" className="input" value={form.linkedin} onChange={set('linkedin')} /></div>
                <div><label className="label" htmlFor="p-gh">GitHub / portfolio</label><input id="p-gh" type="url" className="input" value={form.github} onChange={set('github')} /></div>
              </div>
              <div><label className="label" htmlFor="p-about">About me</label><textarea id="p-about" rows={3} maxLength={600} className="input" value={form.about} onChange={set('about')} /></div>
            </div>
          </section>

          <button type="submit" className="btn-primary" disabled={saving}>{saving ? <Spinner className="h-4 w-4" /> : <Save className="h-4 w-4" />} Save profile</button>
        </form>
        <div><ChangePassword /></div>
      </div>
    </div>
  );
}
