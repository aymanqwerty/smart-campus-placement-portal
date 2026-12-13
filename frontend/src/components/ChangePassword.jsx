import { useState } from 'react';
import toast from 'react-hot-toast';
import { KeyRound } from 'lucide-react';
import api, { errorMessage } from '../api/client';
import { Spinner } from './ui';

export default function ChangePassword() {
  const empty = { currentPassword: '', newPassword: '', confirm: '' };
  const [form, setForm] = useState(empty);
  const [saving, setSaving] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (form.newPassword.length < 6) return toast.error('New password must be at least 6 characters');
    if (form.newPassword !== form.confirm) return toast.error('New passwords do not match');
    setSaving(true);
    try {
      await api.put('/auth/password', { currentPassword: form.currentPassword, newPassword: form.newPassword });
      toast.success('Password changed');
      setForm(empty);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="card p-6">
      <h2 className="flex items-center gap-2 font-semibold text-slate-900">
        <KeyRound className="h-5 w-5 text-primary-600" /> Change password
      </h2>
      <div className="mt-5 space-y-4">
        <div>
          <label className="label" htmlFor="cur-pass">Current password</label>
          <input id="cur-pass" type="password" required className="input" value={form.currentPassword} onChange={(e) => setForm({ ...form, currentPassword: e.target.value })} />
        </div>
        <div>
          <label className="label" htmlFor="new-pass">New password</label>
          <input id="new-pass" type="password" required minLength={6} className="input" value={form.newPassword} onChange={(e) => setForm({ ...form, newPassword: e.target.value })} />
        </div>
        <div>
          <label className="label" htmlFor="confirm-pass">Confirm new password</label>
          <input id="confirm-pass" type="password" required className="input" value={form.confirm} onChange={(e) => setForm({ ...form, confirm: e.target.value })} />
        </div>
      </div>
      <button type="submit" className="btn-outline mt-5 w-full" disabled={saving}>
        {saving && <Spinner className="h-4 w-4" />}
        Update password
      </button>
    </form>
  );
}
