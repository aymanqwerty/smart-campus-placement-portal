export const BRANCHES = {
  CSE: 'Computer Science & Engineering',
  IT: 'Information Technology',
  ECE: 'Electronics & Communication Engineering',
  EEE: 'Electrical & Electronics Engineering',
  ME: 'Mechanical Engineering',
  CE: 'Civil Engineering',
};
export const BRANCH_CODES = Object.keys(BRANCHES);
export const GRAD_YEARS = [2026, 2027, 2028, 2029];
export const PIPELINE = ['applied', 'shortlisted', 'interview', 'selected'];

// Used by <StatusBadge>: application and drive statuses
export const STATUS_STYLES = {
  applied: 'bg-slate-100 text-slate-700 ring-slate-200',
  shortlisted: 'bg-amber-50 text-amber-700 ring-amber-200',
  interview: 'bg-blue-50 text-blue-700 ring-blue-200',
  selected: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  rejected: 'bg-red-50 text-red-700 ring-red-200',
  withdrawn: 'bg-slate-50 text-slate-500 ring-slate-200',
  pending: 'bg-amber-50 text-amber-700 ring-amber-200',
  open: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  closed: 'bg-slate-100 text-slate-600 ring-slate-200',
};

const pad = (n) => String(n).padStart(2, '0');
export const toDateString = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const todayString = () => toDateString(new Date());

export function parseDate(str) {
  const [y, m, d] = str.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function formatDate(str, opts = {}) {
  if (!str) return '—';
  const d = typeof str === 'string' && str.length === 10 ? parseDate(str) : new Date(str);
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', ...opts });
}

export function formatTime(hhmm) {
  if (!hhmm) return '';
  const [h, m] = hhmm.split(':').map(Number);
  return `${h % 12 || 12}:${pad(m)} ${h >= 12 ? 'PM' : 'AM'}`;
}

export function daysLeft(deadline) {
  return Math.round((parseDate(deadline) - parseDate(todayString())) / 864e5);
}

export function deadlineLabel(deadline) {
  const n = daysLeft(deadline);
  if (n < 0) return 'Deadline passed';
  if (n === 0) return 'Closes today';
  if (n === 1) return '1 day left';
  return `${n} days left`;
}

export const pay = (d) =>
  d.type === 'Internship' ? `₹${Number(d.stipend || 0).toLocaleString('en-IN')}/month` : `₹${d.ctc} LPA`;

export function downloadCSV(filename, rows, columns) {
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv = [columns.map((c) => esc(c.label)).join(','), ...rows.map((r) => columns.map((c) => esc(typeof c.value === 'function' ? c.value(r) : r[c.key])).join(','))].join('\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export const firstName = (name = '') => name.replace(/^(dr|mr|mrs|ms|prof)\.?\s+/i, '').split(' ')[0];

export const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export function timeAgo(iso) {
  const s = Math.round((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  return `${Math.floor(s / 86400)} d ago`;
}
