import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Megaphone, Pin } from 'lucide-react';
import api, { errorMessage } from '../api/client';
import { EmptyState, PageHeader, PageLoader } from '../components/ui';
import { formatDate } from '../utils/helpers';

// Notice board for students and recruiters
export default function Notices() {
  const [list, setList] = useState(null);
  useEffect(() => {
    api.get('/announcements').then(({ data }) => setList(data.announcements)).catch((err) => toast.error(errorMessage(err)));
  }, []);

  if (!list) return <PageLoader />;
  return (
    <div>
      <PageHeader title="Notice board" subtitle="Announcements from the Training & Placement Cell." />
      {list.length === 0 ? (
        <EmptyState icon={Megaphone} title="No notices yet" />
      ) : (
        <div className="space-y-4">
          {list.map((n) => (
            <article key={n._id} className={`card p-5 ${n.pinned ? 'border-primary-200 bg-primary-50/40' : ''}`}>
              <div className="flex items-start justify-between gap-3">
                <h2 className="flex items-center gap-2 font-semibold text-slate-900">{n.pinned && <Pin className="h-4 w-4 text-primary-600" />}{n.title}</h2>
                <span className="shrink-0 text-xs text-slate-400">{formatDate(n.createdAt)}</span>
              </div>
              <p className="mt-2 text-sm leading-relaxed whitespace-pre-line text-slate-600">{n.body}</p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
