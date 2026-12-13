import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Building2 } from 'lucide-react';
import api, { errorMessage } from '../../api/client';
import Avatar from '../../components/Avatar';
import { EmptyState, PageHeader, PageLoader } from '../../components/ui';

export default function AdminRecruiters() {
  const [list, setList] = useState(null);
  const load = () => api.get('/admin/recruiters').then(({ data }) => setList(data.recruiters)).catch((err) => toast.error(errorMessage(err)));
  useEffect(() => {
    load();
  }, []);

  const act = async (fn) => {
    try {
      const { data } = await fn();
      toast.success(data.message);
      load();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  if (!list) return <PageLoader />;
  return (
    <div>
      <PageHeader title="Recruiters" subtitle="Approve companies before they can post drives." />
      {list.length === 0 ? <EmptyState icon={Building2} title="No recruiters yet" /> : (
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Company</th><th>HR contact</th><th>Drives</th><th>Offers</th><th>Status</th><th className="text-right!">Actions</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {list.map((c) => (
                <tr key={c._id} className={c.isApproved ? 'hover:bg-slate-50/60' : 'bg-amber-50/40'}>
                  <td>
                    <div className="flex items-center gap-3">
                      <Avatar name={c.name} className="h-10 w-10" rounded="rounded-xl" textClass="text-xs" />
                      <div><p className="font-medium whitespace-nowrap text-slate-900">{c.name}</p><p className="text-xs text-slate-500">{c.industry} · {c.location}</p></div>
                    </div>
                  </td>
                  <td><p className="whitespace-nowrap">{c.contactName}</p><p className="text-xs text-slate-500">{c.email}</p></td>
                  <td className="tabular-nums">{c.drives}</td>
                  <td className="tabular-nums">{c.offers}</td>
                  <td>
                    {c.isApproved ? <span className="text-xs font-semibold text-emerald-700">Approved</span> : <span className="text-xs font-semibold text-amber-700">Awaiting approval</span>}
                    {!c.isActive && <p className="text-xs font-semibold text-red-600">Blocked</p>}
                  </td>
                  <td>
                    <div className="flex justify-end gap-1.5">
                      <button className={`btn-sm ${c.isApproved ? 'btn-outline' : 'btn-success'}`} onClick={() => act(() => api.patch(`/admin/recruiters/${c._id}/approve`, { approved: !c.isApproved }))}>
                        {c.isApproved ? 'Revoke' : 'Approve'}
                      </button>
                      <button className={`btn-sm btn-outline ${c.isActive ? 'text-red-600' : 'text-emerald-700'}`} onClick={() => act(() => api.patch(`/admin/users/${c.userId}/status`))}>
                        {c.isActive ? 'Block' : 'Unblock'}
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
