import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowLeft, CalendarPlus, Check, Download, ExternalLink, Search, UserRound, Users, X } from 'lucide-react';
import api, { errorMessage } from '../api/client';
import Avatar from './Avatar';
import { EmptyState, Modal, PageLoader, Spinner, StatusBadge, Tabs } from './ui';
import { BRANCH_CODES, downloadCSV, formatDate, formatTime, pay, todayString } from '../utils/helpers';

const NEXT = { applied: ['shortlisted', 'rejected'], shortlisted: ['interview', 'selected', 'rejected'], interview: ['selected', 'rejected'] };
const LABEL = { shortlisted: 'Shortlist', interview: 'Schedule interview', selected: 'Select', rejected: 'Reject' };

// Applicant management for one drive; used by recruiters and by the TPO
export default function ApplicantsView({ driveId, backTo }) {
  const [data, setData] = useState(null);
  const [filters, setFilters] = useState({ status: '', branch: '', minCgpa: '', search: '' });
  const [selected, setSelected] = useState([]);
  const [busy, setBusy] = useState(false);
  const [interviewFor, setInterviewFor] = useState(null);
  const [profile, setProfile] = useState(null);

  const load = useCallback(() => {
    const params = Object.fromEntries(Object.entries(filters).filter(([, v]) => v !== ''));
    api.get(`/staff/drives/${driveId}/applicants`, { params })
      .then((res) => {
        setData(res.data);
        setSelected([]);
      })
      .catch((err) => toast.error(errorMessage(err)));
  }, [driveId, filters]);

  useEffect(() => {
    const id = setTimeout(load, 250);
    return () => clearTimeout(id);
  }, [load]);

  const update = async (app, status, interview) => {
    setBusy(true);
    try {
      const { data: res } = await api.patch(`/staff/applications/${app._id}`, { status, interview });
      toast.success(res.message);
      setInterviewFor(null);
      load();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const bulk = async (status) => {
    setBusy(true);
    try {
      const { data: res } = await api.patch('/staff/applications/bulk', { ids: selected, status });
      toast.success(res.message);
      load();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const applicants = useMemo(() => data?.applicants || [], [data]);
  if (!data) return <PageLoader />;
  const { drive, counts } = data;
  const selectable = applicants.filter((a) => ['applied', 'shortlisted'].includes(a.status));
  const allSelected = selectable.length > 0 && selectable.every((a) => selected.includes(a._id));

  const exportCsv = () =>
    downloadCSV(`${drive.title.replace(/\W+/g, '-')}-applicants.csv`, applicants, [
      { label: 'Name', value: (a) => a.student?.name }, { label: 'Roll No', value: (a) => a.student?.rollNo },
      { label: 'Email', value: (a) => a.student?.email }, { label: 'Phone', value: (a) => a.student?.phone },
      { label: 'Branch', value: (a) => a.student?.branch }, { label: 'CGPA', value: (a) => a.student?.cgpa },
      { label: 'Backlogs', value: (a) => a.student?.backlogs }, { label: 'Skills', value: (a) => a.student?.skills?.join('; ') },
      { label: 'Resume', value: (a) => a.student?.resumeUrl }, { label: 'Status', key: 'status' },
      { label: 'Interview', value: (a) => (a.interview?.date ? `${a.interview.date} ${a.interview.time} ${a.interview.mode}` : '') },
    ]);

  return (
    <div>
      <Link to={backTo} className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-800"><ArrowLeft className="h-4 w-4" /> Back to drives</Link>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{drive.title}</h1>
          <p className="mt-1 text-sm text-slate-500">{drive.company?.name} · {drive.type} · {pay(drive)} · deadline {formatDate(drive.deadline)} · <StatusBadge status={drive.status} /></p>
        </div>
        <button className="btn-outline" onClick={exportCsv} disabled={!applicants.length}><Download className="h-4 w-4" /> Export CSV</button>
      </div>

      <div className="mb-4 flex flex-col gap-3">
        <Tabs value={filters.status} onChange={(status) => setFilters({ ...filters, status })} tabs={[
          { value: '', label: 'All', count: counts.total },
          { value: 'applied', label: 'Applied', count: counts.applied || 0 },
          { value: 'shortlisted', label: 'Shortlisted', count: counts.shortlisted || 0 },
          { value: 'interview', label: 'Interview', count: counts.interview || 0 },
          { value: 'selected', label: 'Selected', count: counts.selected || 0 },
          { value: 'rejected', label: 'Rejected', count: counts.rejected || 0 },
        ]} />
        <div className="flex flex-wrap items-center gap-2">
          <select className="input w-auto" value={filters.branch} onChange={(e) => setFilters({ ...filters, branch: e.target.value })} aria-label="Branch">
            <option value="">All branches</option>
            {BRANCH_CODES.map((b) => <option key={b}>{b}</option>)}
          </select>
          <input type="number" step="0.1" min="0" max="10" className="input w-28" placeholder="Min CGPA" value={filters.minCgpa} onChange={(e) => setFilters({ ...filters, minCgpa: e.target.value })} />
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input className="input w-56 pl-9" placeholder="Name, roll no, skill" value={filters.search} onChange={(e) => setFilters({ ...filters, search: e.target.value })} />
          </div>
        </div>
      </div>

      {selected.length > 0 && (
        <div className="mb-4 flex flex-wrap items-center gap-3 rounded-xl border border-primary-200 bg-primary-50 px-4 py-3 text-sm">
          <span className="font-semibold text-primary-800">{selected.length} selected</span>
          <button className="btn-primary btn-sm" disabled={busy} onClick={() => bulk('shortlisted')}><Check className="h-3.5 w-3.5" /> Shortlist</button>
          <button className="btn-outline btn-sm text-red-600" disabled={busy} onClick={() => bulk('rejected')}><X className="h-3.5 w-3.5" /> Reject</button>
          <button className="text-slate-500 hover:underline" onClick={() => setSelected([])}>Clear</button>
        </div>
      )}

      {applicants.length === 0 ? (
        <EmptyState icon={Users} title="No applicants match" text="Change the filters above." />
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th className="w-10">
                  <input type="checkbox" aria-label="Select all" checked={allSelected} disabled={!selectable.length} onChange={() => setSelected(allSelected ? [] : selectable.map((a) => a._id))} />
                </th>
                <th>Student</th><th>Branch</th><th>CGPA</th><th>Skills</th><th>Status</th><th className="text-right!">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {applicants.map((a) => (
                <tr key={a._id} className="hover:bg-slate-50/60">
                  <td>
                    <input type="checkbox" aria-label={`Select ${a.student?.name}`} disabled={!['applied', 'shortlisted'].includes(a.status)} checked={selected.includes(a._id)}
                      onChange={() => setSelected((s) => (s.includes(a._id) ? s.filter((x) => x !== a._id) : [...s, a._id]))} />
                  </td>
                  <td>
                    <button className="flex items-center gap-3 text-left" onClick={() => setProfile(a)}>
                      <Avatar name={a.student?.name} className="h-9 w-9" textClass="text-xs" />
                      <span>
                        <span className="block font-medium whitespace-nowrap text-slate-900 hover:text-primary-700">{a.student?.name}</span>
                        <span className="block text-xs text-slate-500">{a.student?.rollNo}</span>
                      </span>
                    </button>
                  </td>
                  <td>{a.student?.branch}</td>
                  <td className="tabular-nums">{a.student?.cgpa}{a.student?.backlogs ? <span className="ml-1 text-xs text-red-600">({a.student.backlogs} BL)</span> : null}</td>
                  <td className="max-w-[200px]"><p className="truncate text-xs text-slate-600">{a.student?.skills?.join(', ')}</p></td>
                  <td>
                    <StatusBadge status={a.status} />
                    {a.status === 'interview' && a.interview?.date && <p className="mt-1 text-xs whitespace-nowrap text-slate-500">{formatDate(a.interview.date)} · {formatTime(a.interview.time)}</p>}
                  </td>
                  <td>
                    <div className="flex flex-wrap justify-end gap-1.5">
                      {(NEXT[a.status] || []).map((s) => (
                        <button key={s} disabled={busy}
                          className={`btn-sm ${s === 'rejected' ? 'btn-outline text-red-600' : s === 'selected' ? 'btn-success' : 'btn-outline'}`}
                          onClick={() => (s === 'interview' ? setInterviewFor(a) : update(a, s))}>
                          {s === 'interview' && <CalendarPlus className="h-3.5 w-3.5" />}{LABEL[s]}
                        </button>
                      ))}
                      {a.status === 'interview' && <button className="btn-outline btn-sm" onClick={() => setInterviewFor(a)}>Reschedule</button>}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {interviewFor && <InterviewModal app={interviewFor} busy={busy} onClose={() => setInterviewFor(null)} onSave={(iv) => update(interviewFor, interviewFor.status === 'interview' ? undefined : 'interview', iv)} />}
      {profile && <ProfileModal app={profile} onClose={() => setProfile(null)} />}
    </div>
  );
}

function InterviewModal({ app, busy, onClose, onSave }) {
  const [iv, setIv] = useState({ date: app.interview?.date || '', time: app.interview?.time || '10:00', mode: app.interview?.mode || 'Online', venue: app.interview?.venue || '' });
  return (
    <Modal open onClose={onClose} title={`Interview – ${app.student?.name}`} size="max-w-md">
      <form onSubmit={(e) => { e.preventDefault(); onSave(iv); }} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div><label className="label" htmlFor="iv-date">Date</label><input id="iv-date" type="date" required min={todayString()} className="input" value={iv.date} onChange={(e) => setIv({ ...iv, date: e.target.value })} /></div>
          <div><label className="label" htmlFor="iv-time">Time</label><input id="iv-time" type="time" required className="input" value={iv.time} onChange={(e) => setIv({ ...iv, time: e.target.value })} /></div>
        </div>
        <div>
          <label className="label" htmlFor="iv-mode">Mode</label>
          <select id="iv-mode" className="input" value={iv.mode} onChange={(e) => setIv({ ...iv, mode: e.target.value })}><option>Online</option><option>Offline</option></select>
        </div>
        <div><label className="label" htmlFor="iv-venue">{iv.mode === 'Online' ? 'Meeting link' : 'Venue'}</label><input id="iv-venue" className="input" value={iv.venue} onChange={(e) => setIv({ ...iv, venue: e.target.value })} /></div>
        <p className="text-xs text-slate-500">The student is notified as soon as you save.</p>
        <div className="flex justify-end gap-3">
          <button type="button" className="btn-outline" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn-primary" disabled={busy}>{busy && <Spinner className="h-4 w-4" />} Save interview</button>
        </div>
      </form>
    </Modal>
  );
}

function ProfileModal({ app, onClose }) {
  const s = app.student || {};
  const rows = [
    ['Roll number', s.rollNo], ['Branch', s.branchName], ['Batch', s.graduationYear], ['CGPA', s.cgpa], ['Active backlogs', s.backlogs],
    ['10th %', s.tenthPercent ?? '—'], ['12th %', s.twelfthPercent ?? '—'], ['Email', s.email], ['Phone', s.phone || '—'],
  ];
  return (
    <Modal open onClose={onClose} title="Applicant profile" size="max-w-lg">
      <div className="flex items-center gap-3">
        <Avatar name={s.name} className="h-14 w-14" textClass="text-lg" />
        <div>
          <p className="text-lg font-semibold text-slate-900">{s.name}</p>
          <StatusBadge status={app.status} />
        </div>
      </div>
      <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
        {rows.map(([k, v]) => (<div key={k}><dt className="text-xs text-slate-500">{k}</dt><dd className="font-medium text-slate-800">{v}</dd></div>))}
      </dl>
      {s.skills?.length > 0 && <div className="mt-4 flex flex-wrap gap-1.5">{s.skills.map((k) => <span key={k} className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs">{k}</span>)}</div>}
      {s.about && <p className="mt-4 text-sm text-slate-600">{s.about}</p>}
      <div className="mt-5 flex flex-wrap gap-2">
        {s.resumeUrl && <a href={s.resumeUrl} target="_blank" rel="noreferrer" className="btn-primary btn-sm"><ExternalLink className="h-3.5 w-3.5" /> Resume</a>}
        {s.linkedin && <a href={s.linkedin} target="_blank" rel="noreferrer" className="btn-outline btn-sm"><UserRound className="h-3.5 w-3.5" /> LinkedIn</a>}
        {s.github && <a href={s.github} target="_blank" rel="noreferrer" className="btn-outline btn-sm">GitHub</a>}
      </div>
    </Modal>
  );
}
