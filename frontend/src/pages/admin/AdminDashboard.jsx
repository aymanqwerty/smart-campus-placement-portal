import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowRight, Award, Building2, GraduationCap, IndianRupee, TrendingUp } from 'lucide-react';
import api, { errorMessage } from '../../api/client';
import { BarList } from '../../components/charts';
import { PageLoader, StatCard } from '../../components/ui';
import { BRANCHES, formatDate, plural } from '../../utils/helpers';

// Selection funnel: each stage's bar is as long as its share of all applications
function Funnel({ funnel }) {
  const stages = [
    { key: 'applied', label: 'Applied' },
    { key: 'shortlisted', label: 'Shortlisted' },
    { key: 'interview', label: 'Interviewed' },
    { key: 'selected', label: 'Selected' },
  ];
  const max = funnel.applied || 1;
  return (
    <ul className="space-y-3.5">
      {stages.map((s, i) => {
        const v = funnel[s.key] || 0;
        const prev = i === 0 ? null : funnel[stages[i - 1].key] || 0;
        return (
          <li key={s.key}>
            <div className="mb-1.5 flex justify-between text-sm">
              <span className="text-slate-600">{s.label}</span>
              <span className="text-slate-500 tabular-nums">
                <span className="font-semibold text-slate-900">{v}</span>
                {prev !== null && <span className="ml-2 text-xs">{prev ? Math.round((v / prev) * 100) : 0}% of previous</span>}
              </span>
            </div>
            <div className="h-2.5 w-full rounded bg-slate-100">
              <div className="h-2.5 rounded bg-primary-600" style={{ width: `${(v / max) * 100}%` }} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [batch, setBatch] = useState('');

  useEffect(() => {
    api.get('/admin/stats', { params: { batch: batch || undefined } }).then((res) => {
      setData(res.data);
      if (!batch) setBatch(String(res.data.batch));
    }).catch((err) => toast.error(errorMessage(err)));
  }, [batch]);

  if (!data) return <PageLoader />;
  const { stats, branchWise, funnel, topRecruiters, recentOffers } = data;

  return (
    <div>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Placement dashboard</h1>
          <p className="mt-1 text-sm text-slate-500">Live statistics for the placement season. Placement figures are for the selected batch.</p>
        </div>
        <label className="flex items-center gap-2 text-sm text-slate-600">
          Batch
          <select className="input w-auto" value={batch} onChange={(e) => setBatch(e.target.value)}>
            {[2026, 2027, 2028, 2029].map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
        </label>
      </div>

      {(stats.pendingVerification > 0 || stats.pendingCompanies > 0 || stats.pendingDrives > 0) && (
        <div className="mb-6 grid gap-3 sm:grid-cols-3">
          {[
            { n: stats.pendingVerification, text: `${plural(stats.pendingVerification, 'student')} awaiting verification`, to: '/admin/students?verified=false' },
            { n: stats.pendingCompanies, text: `${plural(stats.pendingCompanies, 'company', 'companies')} awaiting approval`, to: '/admin/recruiters' },
            { n: stats.pendingDrives, text: `${plural(stats.pendingDrives, 'drive')} awaiting approval`, to: '/admin/drives?status=pending' },
          ].filter((x) => x.n > 0).map((x) => (
            <Link key={x.text} to={x.to} className="flex items-center justify-between rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 hover:bg-amber-100">
              <span className="font-medium">{x.text}</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          ))}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={TrendingUp} label={`Placed (batch ${data.batch})`} value={`${stats.placementPercent}%`} hint={`${stats.placed} of ${stats.batchStudents} verified students`} />
        <StatCard icon={IndianRupee} label="Highest package" value={`₹${stats.highestCtc} LPA`} tone="bg-emerald-50 text-emerald-600" hint={`Average ₹${stats.averageCtc} LPA`} />
        <StatCard icon={Award} label="Offers" value={stats.offers} tone="bg-amber-50 text-amber-600" hint={`${stats.internshipOffers} internship offers`} />
        <StatCard icon={Building2} label="Companies" value={stats.companies} tone="bg-violet-50 text-violet-600" hint={`${stats.openDrives} drives open now`} />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <section className="card p-5 xl:col-span-2">
          <h2 className="font-semibold text-slate-900">Branch-wise placement, batch {data.batch}</h2>
          <p className="mb-5 text-xs text-slate-500">Placed students out of verified students in each branch</p>
          <ul className="space-y-3.5">
            {branchWise.map((b) => (
              <li key={b.branch}>
                <div className="mb-1.5 flex justify-between text-sm">
                  <span className="text-slate-600" title={BRANCHES[b.branch]}>{b.branch}</span>
                  <span className="text-slate-500 tabular-nums"><span className="font-semibold text-slate-900">{b.percent}%</span> <span className="text-xs">({b.placed}/{b.students})</span></span>
                </div>
                <div className="h-2.5 w-full rounded bg-slate-100"><div className="h-2.5 rounded bg-primary-600" style={{ width: `${b.percent}%` }} /></div>
              </li>
            ))}
          </ul>
        </section>
        <section className="card p-5">
          <h2 className="font-semibold text-slate-900">Selection funnel</h2>
          <p className="mb-5 text-xs text-slate-500">All applications this season</p>
          <Funnel funnel={funnel} />
        </section>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <section className="card xl:col-span-2">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <h2 className="font-semibold text-slate-900">Recent offers</h2>
            <Link to="/admin/placements" className="flex items-center gap-1 text-sm font-medium text-primary-600 hover:underline">Full report <ArrowRight className="h-4 w-4" /></Link>
          </div>
          <div className="overflow-x-auto">
            <table className="table">
              <thead><tr><th>Student</th><th>Company</th><th>Package</th><th>Date</th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {recentOffers.length === 0 && <tr><td colSpan={4} className="py-8 text-center text-slate-400">No offers yet</td></tr>}
                {recentOffers.map((o) => (
                  <tr key={o._id}>
                    <td><p className="font-medium whitespace-nowrap text-slate-900">{o.student}</p><p className="text-xs text-slate-500">{o.rollNo} · {o.branch}</p></td>
                    <td><p className="whitespace-nowrap">{o.company}</p><p className="text-xs text-slate-500">{o.title}</p></td>
                    <td className="font-semibold whitespace-nowrap text-slate-900">{o.ctc ? `₹${o.ctc} LPA` : `₹${Number(o.stipend).toLocaleString('en-IN')}/mo`}</td>
                    <td className="whitespace-nowrap">{formatDate(o.date)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
        <section className="card p-5">
          <h2 className="font-semibold text-slate-900">Top recruiters</h2>
          <p className="mb-5 text-xs text-slate-500">Full-time offers made</p>
          <BarList items={topRecruiters.map((r) => ({ label: r.company, value: r.offers }))} emptyText="No offers yet" />
          <div className="mt-6 border-t border-slate-100 pt-4 text-sm text-slate-600">
            <p className="flex items-center gap-2"><GraduationCap className="h-4 w-4" /> {stats.students} students registered, {stats.verified} verified</p>
            <p className="mt-1">{stats.applications} applications received</p>
          </div>
        </section>
      </div>
    </div>
  );
}
