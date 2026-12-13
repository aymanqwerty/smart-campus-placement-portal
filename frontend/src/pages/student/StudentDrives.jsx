import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Briefcase, Search } from 'lucide-react';
import api, { errorMessage } from '../../api/client';
import { DriveCard } from '../../components/placement';
import { EmptyState, PageHeader, PageLoader, Tabs, Toggle } from '../../components/ui';

export default function StudentDrives() {
  const [drives, setDrives] = useState(null);
  const [type, setType] = useState('');
  const [search, setSearch] = useState('');
  const [eligibleOnly, setEligibleOnly] = useState(false);

  useEffect(() => {
    const id = setTimeout(() => {
      api
        .get('/student/drives', { params: { type: type || undefined, search: search || undefined, eligibleOnly: eligibleOnly || undefined } })
        .then(({ data }) => setDrives(data.drives))
        .catch((err) => toast.error(errorMessage(err)));
    }, 300);
    return () => clearTimeout(id);
  }, [type, search, eligibleOnly]);

  return (
    <div>
      <PageHeader title="Placement drives" subtitle="Open drives with their eligibility checked against your profile." />
      <div className="mb-6 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <Tabs value={type} onChange={setType} tabs={[{ value: '', label: 'All' }, { value: 'Full-time', label: 'Full-time' }, { value: 'Internship', label: 'Internships' }]} />
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
            <Toggle checked={eligibleOnly} onChange={setEligibleOnly} label="Show only drives I can apply to" />
            Only drives I can apply to
          </label>
          <div className="relative sm:w-72">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input className="input pl-10" placeholder="Search role, company or skill" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
        </div>
      </div>
      {!drives ? (
        <PageLoader />
      ) : drives.length === 0 ? (
        <EmptyState icon={Briefcase} title="No drives found" text="Try another filter, or check back when new drives open." />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {drives.map((d) => <DriveCard key={d._id} drive={d} to={`/student/drives/${d._id}`} />)}
        </div>
      )}
    </div>
  );
}
