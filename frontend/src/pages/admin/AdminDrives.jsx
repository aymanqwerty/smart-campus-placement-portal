import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Briefcase, Users } from 'lucide-react';
import api, { errorMessage } from '../../api/client';
import Avatar from '../../components/Avatar';
import { EmptyState, PageHeader, PageLoader, StatusBadge, Tabs } from '../../components/ui';
import { formatDate, pay } from '../../utils/helpers';

const ACTIONS = { pending: [['open', 'Approve'], ['rejected', 'Reject']], open: [['closed', 'Close']], closed: [['open', 'Reopen']], rejected: [['open', 'Approve']] };

export default function AdminDrives() {
  const [params, setParams] = useSearchParams();
  const status = params.get('status') || '';
  const [drives, setDrives] = useState(null);

  const load = () => api.get('/admin/drives', { params: { status: status || undefined } }).then(({ data }) => setDrives(data.drives)).catch((err) => toast.error(errorMessage(err)));
  useEffect(() => {
    setDrives(null);
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  const setStatus = async (d, next) => {
    try {
      const { data } = await api.patch(`/admin/drives/${d._id}/status`, { status: next });
      toast.success(data.message);
      load();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  return (
    <div>
      <PageHeader title="Placement drives" subtitle="Approve drives before students can see them, and follow every drive's applicants." />
      <div className="mb-5">
        <Tabs value={status} onChange={(v) => setParams(v ? { status: v } : {})} tabs={[
          { value: '', label: 'All' }, { value: 'pending', label: 'Awaiting approval' }, { value: 'open', label: 'Open' }, { value: 'closed', label: 'Closed' }, { value: 'rejected', label: 'Rejected' },
        ]} />
      </div>
      {!drives ? <PageLoader /> : drives.length === 0 ? <EmptyState icon={Briefcase} title="No drives here" /> : (
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Drive</th><th>Eligibility</th><th>Pay</th><th>Deadline</th><th>Applicants</th><th>Status</th><th className="text-right!">Actions</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {drives.map((d) => (
                <tr key={d._id} className={d.status === 'pending' ? 'bg-amber-50/40' : 'hover:bg-slate-50/60'}>
                  <td>
                    <div className="flex items-center gap-3">
                      <Avatar name={d.company?.name} className="h-9 w-9" rounded="rounded-xl" textClass="text-xs" />
                      <div><p className="font-medium text-slate-900">{d.title}</p><p className="text-xs text-slate-500">{d.company?.name} · {d.type}</p></div>
                    </div>
                  </td>
                  <td className="text-xs text-slate-600">{d.eligibility.branches.join(', ')}<br />Batch {d.eligibility.graduationYears.join(', ')} · CGPA {d.eligibility.minCgpa}+ · ≤{d.eligibility.maxBacklogs} BL</td>
                  <td className="whitespace-nowrap">{pay(d)}</td>
                  <td className="whitespace-nowrap">{formatDate(d.deadline)}</td>
                  <td className="text-xs text-slate-600"><span className="text-sm font-semibold text-slate-900">{d.counts.total}</span> · {d.counts.selected || 0} selected</td>
                  <td><StatusBadge status={d.status} /></td>
                  <td>
                    <div className="flex justify-end gap-1.5">
                      {(ACTIONS[d.status] || []).map(([next, label]) => (
                        <button key={next} className={`btn-sm ${next === 'open' ? 'btn-success' : 'btn-outline text-red-600'}`} onClick={() => setStatus(d, next)}>{label}</button>
                      ))}
                      <Link to={`/admin/drives/${d._id}`} className="btn-outline btn-sm"><Users className="h-3.5 w-3.5" /> Applicants</Link>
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
