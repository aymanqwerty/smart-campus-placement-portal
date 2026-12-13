import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowRight, Award, Briefcase, CalendarClock, FileText, Megaphone, Pin } from 'lucide-react';
import api, { errorMessage } from '../../api/client';
import { DriveCard, InterviewInfo } from '../../components/placement';
import { EmptyState, PageLoader, StatCard, StatusBadge } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { firstName, formatDate, pay } from '../../utils/helpers';

export default function StudentDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);

  useEffect(() => {
    api.get('/student/dashboard').then((res) => setData(res.data)).catch((err) => toast.error(errorMessage(err)));
  }, []);

  if (!data) return <PageLoader />;
  const { profile, completion, stats, recommended, upcomingInterviews, recentApplications, announcements, bestCtc } = data;

  return (
    <div>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Hi, {firstName(user.name)} 👋</h1>
          <p className="mt-1 text-sm text-slate-500">{profile.rollNo} · {profile.branch} · Batch {profile.graduationYear} · CGPA {profile.cgpa}</p>
        </div>
        <div className="card flex items-center gap-4 px-4 py-3">
          <div>
            <p className="text-xs text-slate-500">Profile completion</p>
            <p className="text-lg font-bold text-slate-900">{completion}%</p>
          </div>
          <div className="h-2 w-32 rounded bg-slate-100">
            <div className="h-2 rounded bg-primary-600" style={{ width: `${completion}%` }} />
          </div>
          <Link to="/student/profile" className="text-sm font-semibold text-primary-600 hover:underline">Edit</Link>
        </div>
      </div>

      {bestCtc > 0 && (
        <div className="mb-6 flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
          <Award className="h-5 w-5 shrink-0" />
          You hold an offer of ₹{bestCtc} LPA. Under the dream-offer rule you can apply only to full-time roles of ₹{Math.round(bestCtc * 1.5 * 100) / 100} LPA or more.
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={Briefcase} label="Drives you can apply to" value={stats.eligibleDrives} />
        <StatCard icon={FileText} label="Applications in progress" value={stats.inProgress} tone="bg-amber-50 text-amber-600" hint={`${stats.applications} applied in total`} />
        <StatCard icon={CalendarClock} label="Interviews" value={stats.interviews} tone="bg-blue-50 text-blue-600" />
        <StatCard icon={Award} label="Offers" value={stats.offers} tone="bg-emerald-50 text-emerald-600" />
      </div>

      <div className="mt-8 grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-semibold text-slate-900">Recommended for you</h2>
            <Link to="/student/drives" className="flex items-center gap-1 text-sm font-medium text-primary-600 hover:underline">All drives <ArrowRight className="h-4 w-4" /></Link>
          </div>
          {recommended.length === 0 ? (
            <EmptyState icon={Briefcase} title="No new drives for you right now" text={profile.isVerified ? 'We will notify you when an eligible drive opens.' : 'Drives appear here once the placement cell verifies your profile.'} />
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {recommended.map((d) => <DriveCard key={d._id} drive={{ ...d, eligibility: { ...d.eligibility, eligible: true } }} to={`/student/drives/${d._id}`} />)}
            </div>
          )}

          <h2 className="mt-8 mb-3 font-semibold text-slate-900">Recent applications</h2>
          <div className="card divide-y divide-slate-100">
            {recentApplications.length === 0 && <p className="px-5 py-8 text-center text-sm text-slate-400">You have not applied anywhere yet.</p>}
            {recentApplications.map((a) => (
              <Link key={a._id} to="/student/applications" className="flex items-center justify-between gap-3 px-5 py-3.5 hover:bg-slate-50">
                <div className="min-w-0">
                  <p className="truncate font-medium text-slate-900">{a.drive?.title}</p>
                  <p className="truncate text-xs text-slate-500">{a.company?.name} · {pay(a.drive)} · applied {formatDate(a.createdAt)}</p>
                </div>
                <StatusBadge status={a.status} />
              </Link>
            ))}
          </div>
        </section>

        <aside className="space-y-6">
          <section className="card p-5">
            <h2 className="mb-3 font-semibold text-slate-900">Upcoming interviews</h2>
            {upcomingInterviews.length === 0 ? (
              <p className="py-4 text-center text-sm text-slate-400">No interviews scheduled.</p>
            ) : (
              <ul className="space-y-3">
                {upcomingInterviews.map((a) => (
                  <li key={a._id}>
                    <p className="mb-1.5 text-sm font-semibold text-slate-900">{a.company?.name} – {a.drive?.title}</p>
                    <InterviewInfo interview={a.interview} />
                  </li>
                ))}
              </ul>
            )}
          </section>
          <section className="card p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-semibold text-slate-900"><Megaphone className="h-4 w-4" /> Notices</h2>
              <Link to="/student/notices" className="text-sm font-medium text-primary-600 hover:underline">View all</Link>
            </div>
            <ul className="space-y-3">
              {announcements.map((n) => (
                <li key={n._id} className="rounded-xl bg-slate-50 p-3">
                  <p className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">{n.pinned && <Pin className="h-3.5 w-3.5 text-primary-600" />}{n.title}</p>
                  <p className="mt-1 line-clamp-3 text-sm text-slate-600">{n.body}</p>
                </li>
              ))}
              {announcements.length === 0 && <li className="py-4 text-center text-sm text-slate-400">No notices</li>}
            </ul>
          </section>
        </aside>
      </div>
    </div>
  );
}
