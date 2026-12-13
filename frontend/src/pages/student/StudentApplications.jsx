import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { FileText, History } from 'lucide-react';
import api, { errorMessage } from '../../api/client';
import Avatar from '../../components/Avatar';
import { InterviewInfo, Pipeline } from '../../components/placement';
import { ConfirmModal, EmptyState, PageHeader, PageLoader, StatusBadge, Tabs } from '../../components/ui';
import { formatDate, pay } from '../../utils/helpers';

const GROUPS = {
  active: (a) => ['applied', 'shortlisted', 'interview'].includes(a.status),
  offers: (a) => a.status === 'selected',
  closed: (a) => ['rejected', 'withdrawn'].includes(a.status),
};

export default function StudentApplications() {
  const [apps, setApps] = useState(null);
  const [tab, setTab] = useState('active');
  const [toWithdraw, setToWithdraw] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.get('/student/applications').then(({ data }) => setApps(data.applications)).catch((err) => toast.error(errorMessage(err)));
  }, []);

  const counts = useMemo(() => Object.fromEntries(Object.entries(GROUPS).map(([k, f]) => [k, (apps || []).filter(f).length])), [apps]);

  const withdraw = async () => {
    setBusy(true);
    try {
      const { data } = await api.patch(`/student/applications/${toWithdraw._id}/withdraw`);
      setApps((list) => list.map((a) => (a._id === data.application._id ? data.application : a)));
      toast.success('Application withdrawn');
      setToWithdraw(null);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  if (!apps) return <PageLoader />;
  const list = apps.filter(GROUPS[tab]);

  return (
    <div>
      <PageHeader title="My applications" subtitle="Follow each application through the selection rounds." />
      <div className="mb-6">
        <Tabs value={tab} onChange={setTab} tabs={[
          { value: 'active', label: 'In progress', count: counts.active },
          { value: 'offers', label: 'Offers', count: counts.offers },
          { value: 'closed', label: 'Closed', count: counts.closed },
        ]} />
      </div>
      {list.length === 0 ? (
        <EmptyState icon={FileText} title="Nothing here yet" action={tab === 'active' && <Link to="/student/drives" className="btn-primary">Browse drives</Link>} />
      ) : (
        <div className="space-y-4">
          {list.map((a) => (
            <div key={a._id} className="card p-5">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                <Avatar name={a.company?.name} className="h-12 w-12" rounded="rounded-xl" textClass="text-sm" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link to={`/student/drives/${a.drive?._id}`} className="text-lg font-semibold text-slate-900 hover:text-primary-700">{a.drive?.title}</Link>
                    <StatusBadge status={a.status} />
                  </div>
                  <p className="text-sm text-slate-500">{a.company?.name} · {a.drive?.type} · {pay(a.drive)} · applied {formatDate(a.createdAt)}</p>
                  {a.status === 'selected' && a.offerCtc && <p className="mt-2 text-sm font-semibold text-emerald-700">Offer: ₹{a.offerCtc} LPA</p>}
                </div>
                {['applied', 'shortlisted'].includes(a.status) && (
                  <button className="btn-outline btn-sm text-red-600 hover:bg-red-50" onClick={() => setToWithdraw(a)}>Withdraw</button>
                )}
              </div>
              <div className="mt-5 grid gap-5 lg:grid-cols-[1.3fr_1fr]">
                <div className="space-y-4">
                  <Pipeline status={a.status} />
                  {a.status === 'interview' && <InterviewInfo interview={a.interview} />}
                </div>
                <div className="rounded-xl bg-slate-50 p-3">
                  <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold tracking-wide text-slate-500 uppercase"><History className="h-3.5 w-3.5" /> History</p>
                  <ul className="space-y-1.5 text-sm">
                    {[...a.history].reverse().map((h, i) => (
                      <li key={i} className="flex justify-between gap-3">
                        <span className="capitalize text-slate-700">{h.status}{h.note ? ` – ${h.note}` : ''}</span>
                        <span className="shrink-0 text-slate-400">{formatDate(h.at)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
      <ConfirmModal
        open={Boolean(toWithdraw)}
        onClose={() => setToWithdraw(null)}
        onConfirm={withdraw}
        loading={busy}
        title="Withdraw application?"
        confirmText="Yes, withdraw"
        message={toWithdraw && `Your application for ${toWithdraw.drive?.title} at ${toWithdraw.company?.name} will be withdrawn. You cannot apply to this drive again.`}
      />
    </div>
  );
}
