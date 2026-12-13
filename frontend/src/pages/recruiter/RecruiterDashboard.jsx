import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowRight, Award, Briefcase, CalendarClock, Users } from 'lucide-react';
import api, { errorMessage } from '../../api/client';
import Avatar from '../../components/Avatar';
import { PageLoader, StatCard, StatusBadge } from '../../components/ui';
import { formatDate, formatTime, pay } from '../../utils/helpers';

export default function RecruiterDashboard() {
  const [data, setData] = useState(null);
  useEffect(() => {
    api.get('/recruiter/dashboard').then((res) => setData(res.data)).catch((err) => toast.error(errorMessage(err)));
  }, []);
  if (!data) return <PageLoader />;
  const { company, stats, drives, upcomingInterviews, recentApplicants } = data;

  return (
    <div>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{company.name}</h1>
          <p className="mt-1 text-sm text-slate-500">{company.industry} · {company.location}</p>
        </div>
        <Link to="/recruiter/drives?new=1" className={`btn-primary ${company.isApproved ? '' : 'pointer-events-none opacity-50'}`}>Post a drive</Link>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={Briefcase} label="Drives" value={stats.drives} hint={`${stats.openDrives} open · ${stats.pendingDrives} awaiting approval`} />
        <StatCard icon={Users} label="Applicants" value={stats.applicants} tone="bg-violet-50 text-violet-600" hint={`${stats.shortlisted} shortlisted`} />
        <StatCard icon={CalendarClock} label="In interview" value={stats.interviews} tone="bg-blue-50 text-blue-600" />
        <StatCard icon={Award} label="Selected" value={stats.selected} tone="bg-emerald-50 text-emerald-600" />
      </div>

      <div className="mt-8 grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <section className="card">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <h2 className="font-semibold text-slate-900">Your drives</h2>
            <Link to="/recruiter/drives" className="flex items-center gap-1 text-sm font-medium text-primary-600 hover:underline">Manage <ArrowRight className="h-4 w-4" /></Link>
          </div>
          <ul className="divide-y divide-slate-100">
            {drives.length === 0 && <li className="px-5 py-10 text-center text-sm text-slate-400">No drives yet.</li>}
            {drives.map((d) => (
              <li key={d._id}>
                <Link to={`/recruiter/drives/${d._id}`} className="flex items-center justify-between gap-3 px-5 py-3.5 hover:bg-slate-50">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-slate-900">{d.title}</p>
                    <p className="text-xs text-slate-500">{pay(d)} · deadline {formatDate(d.deadline)} · {d.counts.total} applicants</p>
                  </div>
                  <StatusBadge status={d.status} />
                </Link>
              </li>
            ))}
          </ul>
        </section>
        <aside className="space-y-6">
          <section className="card p-5">
            <h2 className="mb-3 font-semibold text-slate-900">Upcoming interviews</h2>
            {upcomingInterviews.length === 0 ? <p className="py-4 text-center text-sm text-slate-400">None scheduled.</p> : (
              <ul className="space-y-3">
                {upcomingInterviews.map((a) => (
                  <li key={a._id} className="flex items-center gap-3">
                    <Avatar name={a.student?.name} className="h-9 w-9" textClass="text-xs" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-slate-900">{a.student?.name}</p>
                      <p className="truncate text-xs text-slate-500">{a.drive?.title}</p>
                    </div>
                    <p className="text-right text-xs text-slate-600">{formatDate(a.interview.date)}<br />{formatTime(a.interview.time)}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>
          <section className="card p-5">
            <h2 className="mb-3 font-semibold text-slate-900">Latest applicants</h2>
            <ul className="space-y-3">
              {recentApplicants.map((a) => (
                <li key={a._id} className="flex items-center gap-3">
                  <Avatar name={a.student?.name} className="h-9 w-9" textClass="text-xs" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-slate-900">{a.student?.name} <span className="text-xs text-slate-400">· {a.student?.branch} · {a.student?.cgpa}</span></p>
                    <p className="truncate text-xs text-slate-500">{a.drive?.title}</p>
                  </div>
                  <StatusBadge status={a.status} />
                </li>
              ))}
              {recentApplicants.length === 0 && <li className="py-4 text-center text-sm text-slate-400">No applicants yet.</li>}
            </ul>
          </section>
        </aside>
      </div>
    </div>
  );
}
