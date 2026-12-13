import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { BadgeCheck, Clock, Save } from 'lucide-react';
import api, { errorMessage } from '../../api/client';
import Avatar from '../../components/Avatar';
import ChangePassword from '../../components/ChangePassword';
import { PageHeader, PageLoader, Spinner } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';

export default function RecruiterCompany() {
  const { setUser } = useAuth();
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get('/recruiter/company').then(({ data }) => setForm({ ...data.company, contactName: data.user.name, phone: data.user.phone, email: data.user.email }))
      .catch((err) => toast.error(errorMessage(err)));
  }, []);
  if (!form) return <PageLoader />;
  const set = (f) => (e) => setForm({ ...form, [f]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await api.put('/recruiter/company', { name: form.name, website: form.website, industry: form.industry, location: form.location, about: form.about, contactName: form.contactName, phone: form.phone });
      const me = await api.get('/auth/me');
      setUser(me.data.user);
      setForm({ ...form, ...data.company });
      toast.success(data.message);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeader title="Company profile" subtitle="Students see this information on every drive you post." />
      <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
        <form onSubmit={submit} className="card space-y-5 p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <Avatar name={form.name} className="h-16 w-16" rounded="rounded-2xl" textClass="text-xl" />
            <div className="flex-1">
              <p className="text-lg font-semibold text-slate-900">{form.name}</p>
              <p className="text-sm text-slate-500">{form.email}</p>
            </div>
            {form.isApproved
              ? <span className="inline-flex items-center gap-1.5 self-start rounded-full bg-emerald-50 px-3 py-1.5 text-sm font-semibold text-emerald-700 ring-1 ring-emerald-200"><BadgeCheck className="h-4 w-4" /> Approved</span>
              : <span className="inline-flex items-center gap-1.5 self-start rounded-full bg-amber-50 px-3 py-1.5 text-sm font-semibold text-amber-700 ring-1 ring-amber-200"><Clock className="h-4 w-4" /> Awaiting approval</span>}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className="label" htmlFor="c-name">Company name</label><input id="c-name" required className="input" value={form.name} onChange={set('name')} /></div>
            <div><label className="label" htmlFor="c-web">Website</label><input id="c-web" type="url" className="input" value={form.website} onChange={set('website')} /></div>
            <div><label className="label" htmlFor="c-ind">Industry</label><input id="c-ind" className="input" value={form.industry} onChange={set('industry')} /></div>
            <div><label className="label" htmlFor="c-loc">Location</label><input id="c-loc" className="input" value={form.location} onChange={set('location')} /></div>
            <div><label className="label" htmlFor="c-contact">HR contact name</label><input id="c-contact" required className="input" value={form.contactName} onChange={set('contactName')} /></div>
            <div><label className="label" htmlFor="c-phone">Phone</label><input id="c-phone" className="input" value={form.phone || ''} onChange={set('phone')} /></div>
            <div className="sm:col-span-2"><label className="label" htmlFor="c-about">About the company</label><textarea id="c-about" rows={4} maxLength={800} className="input" value={form.about} onChange={set('about')} /></div>
          </div>
          <button type="submit" className="btn-primary" disabled={saving}>{saving ? <Spinner className="h-4 w-4" /> : <Save className="h-4 w-4" />} Save</button>
        </form>
        <div><ChangePassword /></div>
      </div>
    </div>
  );
}
