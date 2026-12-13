import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Megaphone, Pin, Send, Trash2 } from 'lucide-react';
import api, { errorMessage } from '../../api/client';
import { ConfirmModal, EmptyState, PageHeader, PageLoader, Spinner, Toggle } from '../../components/ui';
import { formatDate } from '../../utils/helpers';

const EMPTY = { title: '', body: '', audience: 'all', pinned: false };

export default function AdminNotices() {
  const [list, setList] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [toDelete, setToDelete] = useState(null);

  const load = () => api.get('/admin/announcements').then(({ data }) => setList(data.announcements)).catch((err) => toast.error(errorMessage(err)));
  useEffect(() => {
    load();
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/admin/announcements', form);
      toast.success('Notice published');
      setForm(EMPTY);
      load();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    try {
      await api.delete(`/admin/announcements/${toDelete._id}`);
      toast.success('Notice deleted');
      setToDelete(null);
      load();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  return (
    <div>
      <PageHeader title="Notices" subtitle="Publish announcements for students, recruiters or everyone." />
      <div className="grid gap-6 xl:grid-cols-[380px_1fr]">
        <form onSubmit={submit} className="card h-fit space-y-4 p-5">
          <h2 className="font-semibold text-slate-900">New notice</h2>
          <div><label className="label" htmlFor="n-title">Title</label><input id="n-title" required maxLength={120} className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
          <div><label className="label" htmlFor="n-body">Message</label><textarea id="n-body" required rows={6} maxLength={2000} className="input" value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} /></div>
          <div>
            <label className="label" htmlFor="n-aud">Audience</label>
            <select id="n-aud" className="input" value={form.audience} onChange={(e) => setForm({ ...form, audience: e.target.value })}>
              <option value="all">Everyone</option><option value="students">Students</option><option value="recruiters">Recruiters</option>
            </select>
          </div>
          <label className="flex items-center gap-3 text-sm text-slate-700"><Toggle checked={form.pinned} onChange={(v) => setForm({ ...form, pinned: v })} label="Pin to top" /> Pin to top</label>
          <button type="submit" className="btn-primary w-full" disabled={saving}>{saving ? <Spinner className="h-4 w-4" /> : <Send className="h-4 w-4" />} Publish</button>
        </form>
        <div>
          {!list ? <PageLoader /> : list.length === 0 ? <EmptyState icon={Megaphone} title="No notices yet" /> : (
            <div className="space-y-4">
              {list.map((n) => (
                <article key={n._id} className="card p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="flex items-center gap-2 font-semibold text-slate-900">{n.pinned && <Pin className="h-4 w-4 text-primary-600" />}{n.title}</h3>
                      <p className="mt-0.5 text-xs text-slate-500">{formatDate(n.createdAt)} · for {n.audience === 'all' ? 'everyone' : n.audience}</p>
                    </div>
                    <button className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600" onClick={() => setToDelete(n)} aria-label="Delete notice"><Trash2 className="h-4 w-4" /></button>
                  </div>
                  <p className="mt-3 text-sm whitespace-pre-line text-slate-600">{n.body}</p>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
      <ConfirmModal open={Boolean(toDelete)} onClose={() => setToDelete(null)} onConfirm={remove} title="Delete notice?" confirmText="Delete" message={toDelete && `"${toDelete.title}" will be removed for everyone.`} />
    </div>
  );
}
