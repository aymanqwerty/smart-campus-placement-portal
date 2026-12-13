import { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { Award, Download } from 'lucide-react';
import api, { errorMessage } from '../../api/client';
import { EmptyState, PageHeader, PageLoader, Tabs } from '../../components/ui';
import { downloadCSV, formatDate } from '../../utils/helpers';

export default function AdminPlacements() {
  const [rows, setRows] = useState(null);
  const [type, setType] = useState('');
  useEffect(() => {
    api.get('/admin/placements').then(({ data }) => setRows(data.placements)).catch((err) => toast.error(errorMessage(err)));
  }, []);
  const list = useMemo(() => (rows || []).filter((r) => !type || r.type === type), [rows, type]);

  if (!rows) return <PageLoader />;
  return (
    <div>
      <PageHeader title="Placement report" subtitle="Every selection made through the portal."
        action={<button className="btn-primary" disabled={!list.length} onClick={() => downloadCSV('placement-report.csv', list, [
          { label: 'Student', key: 'student' }, { label: 'Roll No', key: 'rollNo' }, { label: 'Email', key: 'email' }, { label: 'Branch', key: 'branch' },
          { label: 'Batch', key: 'batch' }, { label: 'CGPA', key: 'cgpa' }, { label: 'Company', key: 'company' }, { label: 'Role', key: 'title' },
          { label: 'Type', key: 'type' }, { label: 'CTC (LPA)', key: 'ctc' }, { label: 'Stipend (per month)', value: (r) => (r.type === 'Internship' ? r.stipend : '') },
          { label: 'Date', value: (r) => formatDate(r.date) },
        ])}><Download className="h-4 w-4" /> Download CSV</button>} />
      <div className="mb-5"><Tabs value={type} onChange={setType} tabs={[{ value: '', label: 'All', count: rows.length }, { value: 'Full-time', label: 'Full-time' }, { value: 'Internship', label: 'Internship' }]} /></div>
      {list.length === 0 ? <EmptyState icon={Award} title="No selections yet" /> : (
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Student</th><th>Branch / batch</th><th>Company and role</th><th>Package</th><th>Date</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {list.map((r) => (
                <tr key={r._id}>
                  <td><p className="font-medium whitespace-nowrap text-slate-900">{r.student}</p><p className="text-xs text-slate-500">{r.rollNo} · CGPA {r.cgpa}</p></td>
                  <td className="whitespace-nowrap">{r.branch} · {r.batch}</td>
                  <td><p className="whitespace-nowrap">{r.company}</p><p className="text-xs text-slate-500">{r.title} · {r.type}</p></td>
                  <td className="font-semibold whitespace-nowrap text-slate-900">{r.type === 'Internship' ? `₹${Number(r.stipend).toLocaleString('en-IN')}/mo` : `₹${r.ctc} LPA`}</td>
                  <td className="whitespace-nowrap">{formatDate(r.date)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
