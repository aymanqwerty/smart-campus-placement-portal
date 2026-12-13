import { useState } from 'react';
import toast from 'react-hot-toast';
import api, { errorMessage } from '../api/client';
import { Modal, Spinner } from './ui';
import { BRANCH_CODES, GRAD_YEARS, todayString } from '../utils/helpers';

const EMPTY = {
  title: '', type: 'Full-time', ctc: '', stipend: '', location: '', openings: 1, description: '',
  skills: '', rounds: 'Online aptitude test, Technical interview, HR interview',
  deadline: '', driveDate: '',
  eligibility: { minCgpa: 6, maxBacklogs: 0, branches: ['CSE', 'IT'], graduationYears: [2027] },
};

// Create or edit a drive. Once approved, pay, type and eligibility are locked by the server.
export default function DriveForm({ drive, onClose, onSaved }) {
  const editing = Boolean(drive);
  const locked = editing && drive.status !== 'pending';
  const [form, setForm] = useState(() => (drive ? { ...EMPTY, ...drive, skills: drive.skills.join(', '), rounds: drive.rounds.join(', '), eligibility: { ...drive.eligibility } } : EMPTY));
  const [saving, setSaving] = useState(false);

  const set = (f) => (e) => setForm({ ...form, [f]: e.target.value });
  const setE = (f, v) => setForm({ ...form, eligibility: { ...form.eligibility, [f]: v } });
  const toggle = (f, v) => {
    const list = form.eligibility[f];
    setE(f, list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!form.eligibility.branches.length) return toast.error('Select at least one branch');
    if (!form.eligibility.graduationYears.length) return toast.error('Select at least one batch');
    const payload = {
      title: form.title, type: form.type, location: form.location, openings: Number(form.openings), description: form.description,
      ctc: form.type === 'Full-time' ? Number(form.ctc) : 0, stipend: form.type === 'Internship' ? Number(form.stipend) : 0,
      skills: form.skills, rounds: form.rounds, deadline: form.deadline, driveDate: form.driveDate,
    };
    if (!locked) payload.eligibility = { ...form.eligibility, minCgpa: Number(form.eligibility.minCgpa), maxBacklogs: Number(form.eligibility.maxBacklogs) };
    setSaving(true);
    try {
      const { data } = editing ? await api.put(`/recruiter/drives/${drive._id}`, payload) : await api.post('/recruiter/drives', payload);
      toast.success(data.message);
      onSaved(data.drive);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const chip = (on) => `rounded-lg border px-3 py-1.5 text-sm font-medium transition ${on ? 'border-primary-600 bg-primary-600 text-white' : 'border-slate-300 bg-white text-slate-600 hover:bg-slate-50'} disabled:opacity-60`;

  return (
    <Modal open onClose={onClose} title={editing ? `Edit drive – ${drive.title}` : 'Post a new drive'} size="max-w-3xl">
      <form onSubmit={submit} className="space-y-6">
        {locked && <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">This drive is approved. Title, type, pay and eligibility can no longer change; other details can.</p>}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2"><label className="label" htmlFor="d-title">Job title</label><input id="d-title" required disabled={locked} className="input" value={form.title} onChange={set('title')} /></div>
          <div>
            <label className="label" htmlFor="d-type">Type</label>
            <select id="d-type" disabled={locked} className="input" value={form.type} onChange={set('type')}>
              <option>Full-time</option><option>Internship</option>
            </select>
          </div>
          {form.type === 'Full-time' ? (
            <div><label className="label" htmlFor="d-ctc">CTC (lakh per annum)</label><input id="d-ctc" type="number" step="0.1" min="0.1" required disabled={locked} className="input" value={form.ctc} onChange={set('ctc')} /></div>
          ) : (
            <div><label className="label" htmlFor="d-stipend">Stipend (₹ per month)</label><input id="d-stipend" type="number" min="1" required disabled={locked} className="input" value={form.stipend} onChange={set('stipend')} /></div>
          )}
          <div><label className="label" htmlFor="d-loc">Location</label><input id="d-loc" className="input" value={form.location} onChange={set('location')} /></div>
          <div><label className="label" htmlFor="d-open">Openings</label><input id="d-open" type="number" min="1" className="input" value={form.openings} onChange={set('openings')} /></div>
          <div><label className="label" htmlFor="d-dead">Application deadline</label><input id="d-dead" type="date" required min={todayString()} className="input" value={form.deadline} onChange={set('deadline')} /></div>
          <div><label className="label" htmlFor="d-date">Drive date</label><input id="d-date" type="date" className="input" value={form.driveDate} onChange={set('driveDate')} /></div>
          <div className="sm:col-span-2"><label className="label" htmlFor="d-desc">Job description</label><textarea id="d-desc" rows={4} className="input" value={form.description} onChange={set('description')} /></div>
          <div><label className="label" htmlFor="d-skills">Skills (comma separated)</label><input id="d-skills" className="input" value={form.skills} onChange={set('skills')} /></div>
          <div><label className="label" htmlFor="d-rounds">Selection rounds (comma separated)</label><input id="d-rounds" className="input" value={form.rounds} onChange={set('rounds')} /></div>
        </div>

        <div className="rounded-2xl bg-slate-50 p-4">
          <h3 className="text-sm font-semibold text-slate-900">Eligibility criteria</h3>
          <div className="mt-3 space-y-4">
            <div>
              <span className="label">Branches</span>
              <div className="flex flex-wrap gap-2">
                {BRANCH_CODES.map((b) => <button key={b} type="button" disabled={locked} className={chip(form.eligibility.branches.includes(b))} onClick={() => toggle('branches', b)}>{b}</button>)}
              </div>
            </div>
            <div>
              <span className="label">Batch (graduation year)</span>
              <div className="flex flex-wrap gap-2">
                {GRAD_YEARS.map((y) => <button key={y} type="button" disabled={locked} className={chip(form.eligibility.graduationYears.includes(y))} onClick={() => toggle('graduationYears', y)}>{y}</button>)}
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div><label className="label" htmlFor="d-cgpa">Minimum CGPA</label><input id="d-cgpa" type="number" step="0.1" min="0" max="10" disabled={locked} className="input" value={form.eligibility.minCgpa} onChange={(e) => setE('minCgpa', e.target.value)} /></div>
              <div><label className="label" htmlFor="d-back">Maximum active backlogs</label><input id="d-back" type="number" min="0" disabled={locked} className="input" value={form.eligibility.maxBacklogs} onChange={(e) => setE('maxBacklogs', e.target.value)} /></div>
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
          <button type="button" className="btn-outline" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn-primary" disabled={saving}>{saving && <Spinner className="h-4 w-4" />}{editing ? 'Save changes' : 'Submit for approval'}</button>
        </div>
      </form>
    </Modal>
  );
}
