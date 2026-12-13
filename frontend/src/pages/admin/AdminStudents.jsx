import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { BadgeCheck, Download, GraduationCap, Search } from 'lucide-react';
import api, { errorMessage } from '../../api/client';
import Avatar from '../../components/Avatar';
import { EmptyState, PageHeader, PageLoader } from '../../components/ui';
import { BRANCH_CODES, GRAD_YEARS, downloadCSV } from '../../utils/helpers';

export default function AdminStudents() {
  const [params] = useSearchParams();
  const [filters, setFilters] = useState({ branch: '', year: '', verified: params.get('verified') || '', placed: '', search: '' });
  const [students, setStudents] = useState(null);

  const load = () => {
    const q = Object.fromEntries(Object.entries(filters).filter(([, v]) => v !== ''));
    api.get('/admin/students', { params: q }).then(({ data }) => setStudents(data.students)).catch((err) => toast.error(errorMessage(err)));
  };
  useEffect(() => {
    const id = setTimeout(load, 250);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters]);

  const act = async (fn, msg) => {
    try {
      const { data } = await fn();
      toast.success(data.message || msg);
      load();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const set = (f) => (e) => setFilters({ ...filters, [f]: e.target.value });

  return (
    <div>
      <PageHeader title="Students" subtitle="Verify academic details before students can apply to drives."
        action={<button className="btn-outline" disabled={!students?.length} onClick={() => downloadCSV('students.csv', students, [
          { label: 'Name', key: 'name' }, { label: 'Roll No', key: 'rollNo' }, { label: 'Email', key: 'email' }, { label: 'Branch', key: 'branch' },
          { label: 'Batch', key: 'graduationYear' }, { label: 'CGPA', key: 'cgpa' }, { label: 'Backlogs', key: 'backlogs' },
          { label: 'Verified', value: (s) => (s.isVerified ? 'Yes' : 'No') }, { label: 'Placed', value: (s) => (s.placed ? 'Yes' : 'No') }, { label: 'Applications', key: 'applications' },
        ])}><Download className="h-4 w-4" /> Export CSV</button>} />
      <div className="mb-5 flex flex-wrap items-center gap-2">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input className="input w-64 pl-9" placeholder="Name, email or roll no" value={filters.search} onChange={set('search')} />
        </div>
        <select className="input w-auto" value={filters.branch} onChange={set('branch')} aria-label="Branch"><option value="">All branches</option>{BRANCH_CODES.map((b) => <option key={b}>{b}</option>)}</select>
        <select className="input w-auto" value={filters.year} onChange={set('year')} aria-label="Batch"><option value="">All batches</option>{GRAD_YEARS.map((y) => <option key={y}>{y}</option>)}</select>
        <select className="input w-auto" value={filters.verified} onChange={set('verified')} aria-label="Verification"><option value="">Verified and pending</option><option value="false">Awaiting verification</option><option value="true">Verified</option></select>
        <select className="input w-auto" value={filters.placed} onChange={set('placed')} aria-label="Placement"><option value="">Placed and unplaced</option><option value="true">Placed</option><option value="false">Not placed</option></select>
      </div>
      {!students ? <PageLoader /> : students.length === 0 ? <EmptyState icon={GraduationCap} title="No students match" /> : (
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Student</th><th>Branch / batch</th><th>CGPA</th><th>Applications</th><th>Placement</th><th>Verification</th><th className="text-right!">Actions</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {students.map((s) => (
                <tr key={s.profileId} className="hover:bg-slate-50/60">
                  <td>
                    <div className="flex items-center gap-3">
                      <Avatar name={s.name} className="h-9 w-9" textClass="text-xs" />
                      <div><p className="font-medium whitespace-nowrap text-slate-900">{s.name}</p><p className="text-xs text-slate-500">{s.rollNo} · {s.email}</p></div>
                    </div>
                  </td>
                  <td className="whitespace-nowrap">{s.branch} · {s.graduationYear}</td>
                  <td className="tabular-nums">{s.cgpa}{s.backlogs ? <span className="ml-1 text-xs text-red-600">({s.backlogs} BL)</span> : null}</td>
                  <td className="tabular-nums">{s.applications}</td>
                  <td>{s.placed ? <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200 ring-inset">Placed</span> : <span className="text-xs text-slate-400">—</span>}</td>
                  <td>{s.isVerified ? <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700"><BadgeCheck className="h-4 w-4" /> Verified</span> : <span className="text-xs font-semibold text-amber-700">Pending</span>}</td>
                  <td>
                    <div className="flex justify-end gap-1.5">
                      <button className={`btn-sm ${s.isVerified ? 'btn-outline' : 'btn-success'}`} onClick={() => act(() => api.patch(`/admin/students/${s.profileId}/verify`, { verified: !s.isVerified }))}>
                        {s.isVerified ? 'Unverify' : 'Verify'}
                      </button>
                      <button className={`btn-sm btn-outline ${s.isActive ? 'text-red-600' : 'text-emerald-700'}`} onClick={() => act(() => api.patch(`/admin/users/${s.userId}/status`))}>
                        {s.isActive ? 'Block' : 'Unblock'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
