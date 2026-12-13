import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowLeft, Briefcase, Building2, CalendarDays, CheckCircle2, Clock, IndianRupee, ListChecks, MapPin, Users, XCircle } from 'lucide-react';
import api, { errorMessage } from '../../api/client';
import Avatar from '../../components/Avatar';
import { InterviewInfo, Pipeline } from '../../components/placement';
import { ConfirmModal, EmptyState, PageLoader, StatusBadge } from '../../components/ui';
import { BRANCHES, deadlineLabel, formatDate, pay } from '../../utils/helpers';

export default function StudentDriveDetails() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    api.get(`/student/drives/${id}`).then((res) => setData(res.data)).catch(() => setError(true));
  }, [id]);
  useEffect(() => {
    load();
  }, [load]);

  const apply = async () => {
    setBusy(true);
    try {
      await api.post(`/student/drives/${id}/apply`);
      toast.success('Application submitted');
      setConfirm(false);
      load();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  if (error) return <EmptyState icon={Briefcase} title="Drive not found" action={<Link to="/student/drives" className="btn-primary">All drives</Link>} />;
  if (!data) return <PageLoader />;
  const { drive, application } = data;
  const e = drive.eligibility;

  return (
    <div>
      <Link to="/student/drives" className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-800">
        <ArrowLeft className="h-4 w-4" /> All drives
      </Link>
      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <div className="space-y-6">
          <section className="card p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
              <Avatar name={drive.company?.name} className="h-16 w-16" rounded="rounded-2xl" textClass="text-xl" />
              <div className="flex-1">
                <h1 className="text-2xl font-bold text-slate-900">{drive.title}</h1>
                <p className="text-slate-600">{drive.company?.name} · {drive.company?.industry}</p>
                <div className="mt-3 flex flex-wrap gap-2 text-sm">
                  <span className="rounded-lg bg-primary-50 px-2.5 py-1 font-semibold text-primary-700">{drive.type}</span>
                  <span className="flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1"><IndianRupee className="h-4 w-4" />{pay(drive)}</span>
                  <span className="flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1"><MapPin className="h-4 w-4" />{drive.location}</span>
                  <span className="flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1"><Users className="h-4 w-4" />{drive.openings} openings · {drive.applicants} applied</span>
                </div>
              </div>
            </div>
            <h2 className="mt-6 font-semibold text-slate-900">About the role</h2>
            <p className="mt-2 text-sm leading-relaxed whitespace-pre-line text-slate-600">{drive.description || 'No description provided.'}</p>
            {drive.skills?.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-2">
                {drive.skills.map((s) => <span key={s} className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">{s}</span>)}
              </div>
            )}
          </section>

          <section className="card p-6">
            <h2 className="flex items-center gap-2 font-semibold text-slate-900"><ListChecks className="h-5 w-5 text-primary-600" /> Selection process</h2>
            <ol className="mt-4 space-y-2">
              {drive.rounds.map((r, i) => (
                <li key={r} className="flex items-center gap-3 text-sm">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary-50 text-xs font-bold text-primary-700">{i + 1}</span>{r}
                </li>
              ))}
            </ol>
            <p className="mt-4 flex items-center gap-2 text-sm text-slate-500"><CalendarDays className="h-4 w-4" /> Drive date: {formatDate(drive.driveDate)}</p>
          </section>

          <section className="card p-6">
            <h2 className="flex items-center gap-2 font-semibold text-slate-900"><Building2 className="h-5 w-5 text-primary-600" /> About {drive.company?.name}</h2>
            <p className="mt-2 text-sm text-slate-600">{drive.company?.about || '—'}</p>
            {drive.company?.website && <a href={drive.company.website} target="_blank" rel="noreferrer" className="mt-2 inline-block text-sm font-medium text-primary-600 hover:underline">{drive.company.website}</a>}
          </section>
        </div>

        <aside className="space-y-6">
          <section className="card p-6">
            <p className="flex items-center gap-2 text-sm font-semibold text-slate-700"><Clock className="h-4 w-4" /> Apply by {formatDate(drive.deadline)} · {deadlineLabel(drive.deadline)}</p>
            <h2 className="mt-5 font-semibold text-slate-900">Eligibility</h2>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li>Branches: {e.branches.map((b) => <span key={b} title={BRANCHES[b]} className="mr-1 font-medium text-slate-800">{b}</span>)}</li>
              <li>Batch: <span className="font-medium text-slate-800">{e.graduationYears.join(', ')}</span></li>
              <li>Minimum CGPA: <span className="font-medium text-slate-800">{e.minCgpa}</span></li>
              <li>Active backlogs allowed: <span className="font-medium text-slate-800">{e.maxBacklogs}</span></li>
            </ul>

            {application ? (
              <div className="mt-6 space-y-4">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-slate-900">Your application</p>
                  <StatusBadge status={application.status} />
                </div>
                <Pipeline status={application.status} />
                <InterviewInfo interview={application.status === 'interview' ? application.interview : null} />
                <Link to="/student/applications" className="btn-outline w-full">Track in My Applications</Link>
              </div>
            ) : e.eligible ? (
              <div className="mt-6">
                <p className="flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-sm font-medium text-emerald-800"><CheckCircle2 className="h-5 w-5" /> You meet every criterion for this drive.</p>
                <button className="btn-primary mt-4 w-full py-3" onClick={() => setConfirm(true)}>Apply now</button>
              </div>
            ) : (
              <div className="mt-6 rounded-xl bg-red-50 p-4 text-sm text-red-800">
                <p className="flex items-center gap-2 font-semibold"><XCircle className="h-5 w-5" /> You cannot apply because:</p>
                <ul className="mt-2 list-disc space-y-1 pl-6">
                  {e.reasons.map((r) => <li key={r}>{r}</li>)}
                </ul>
              </div>
            )}
          </section>
        </aside>
      </div>

      <ConfirmModal
        open={confirm}
        onClose={() => setConfirm(false)}
        onConfirm={apply}
        loading={busy}
        danger={false}
        title="Apply to this drive?"
        confirmText={busy ? 'Applying…' : 'Yes, apply'}
        message={`Your verified profile and resume link will be shared with ${drive.company?.name} for the ${drive.title} role. You can withdraw until the interview stage.`}
      />
    </div>
  );
}
