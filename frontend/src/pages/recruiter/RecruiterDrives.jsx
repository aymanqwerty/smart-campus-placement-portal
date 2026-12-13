import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Briefcase, Pencil, Plus, Users } from 'lucide-react';
import api, { errorMessage } from '../../api/client';
import DriveForm from '../../components/DriveForm';
import { ConfirmModal, EmptyState, PageHeader, PageLoader, StatusBadge } from '../../components/ui';
import { formatDate, pay } from '../../utils/helpers';

export default function RecruiterDrives() {
  const [params, setParams] = useSearchParams();
  const [data, setData] = useState(null);
  const [form, setForm] = useState(params.get('new') ? { drive: null } : null);
  const [toClose, setToClose] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = () => api.get('/recruiter/drives').then((res) => setData(res.data)).catch((err) => toast.error(errorMessage(err)));
  useEffect(() => {
    load();
  }, []);

  const closeDrive = async () => {
    setBusy(true);
    try {
      await api.patch(`/recruiter/drives/${toClose._id}/close`);
      toast.success('Drive closed');
      setToClose(null);
      load();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  if (!data) return <PageLoader />;
  const approved = data.company?.isApproved;

  return (
    <div>
      <PageHeader
        title="My drives"
        subtitle="New drives go to the placement cell for approval before students can see them."
        action={<button className="btn-primary" disabled={!approved} onClick={() => setForm({ drive: null })}><Plus className="h-4 w-4" /> Post a drive</button>}
      />
      {data.drives.length === 0 ? (
        <EmptyState icon={Briefcase} title="No drives yet" text={approved ? 'Post your first drive to start receiving applications.' : 'You can post drives once the placement cell approves your company.'} />
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Drive</th><th>Pay</th><th>Deadline</th><th>Applicants</th><th>Status</th><th className="text-right!">Actions</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {data.drives.map((d) => (
                <tr key={d._id} className="hover:bg-slate-50/60">
                  <td>
                    <p className="font-medium text-slate-900">{d.title}</p>
                    <p className="text-xs text-slate-500">{d.type} · {d.eligibility.branches.join(', ')} · CGPA {d.eligibility.minCgpa}+</p>
                  </td>
                  <td className="whitespace-nowrap">{pay(d)}</td>
                  <td className="whitespace-nowrap">{formatDate(d.deadline)}</td>
                  <td className="text-xs whitespace-nowrap text-slate-600">
                    <span className="text-sm font-semibold text-slate-900">{d.counts.total}</span> total · {d.counts.shortlisted || 0} shortlisted · {d.counts.selected || 0} selected
                  </td>
                  <td><StatusBadge status={d.status} /></td>
                  <td>
                    <div className="flex justify-end gap-1.5">
                      <Link to={`/recruiter/drives/${d._id}`} className="btn-primary btn-sm"><Users className="h-3.5 w-3.5" /> Applicants</Link>
                      {['pending', 'open'].includes(d.status) && <button className="btn-outline btn-sm" onClick={() => setForm({ drive: d })}><Pencil className="h-3.5 w-3.5" /> Edit</button>}
                      {d.status === 'open' && <button className="btn-outline btn-sm text-red-600" onClick={() => setToClose(d)}>Close</button>}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {form && (
        <DriveForm
          drive={form.drive}
          onClose={() => { setForm(null); setParams({}); }}
          onSaved={() => { setForm(null); setParams({}); load(); }}
        />
      )}
      <ConfirmModal open={Boolean(toClose)} onClose={() => setToClose(null)} onConfirm={closeDrive} loading={busy} title="Close this drive?" confirmText="Close drive"
        message={toClose && `${toClose.title} will stop accepting applications. You can still manage existing applicants.`} />
    </div>
  );
}
