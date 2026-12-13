import { Link } from 'react-router-dom';
import { GraduationCap } from 'lucide-react';

export default function Logo({ to = '/', light = false }) {
  return (
    <Link to={to} className="flex items-center gap-2.5">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-600 text-white shadow-sm">
        <GraduationCap className="h-5 w-5" />
      </span>
      <span className="leading-tight">
        <span className={`block text-base font-extrabold tracking-tight ${light ? 'text-white' : 'text-slate-900'}`}>
          Smart<span className="text-primary-600">Campus</span>
        </span>
        <span className={`block text-[11px] font-medium ${light ? 'text-indigo-100' : 'text-slate-500'}`}>Placement Portal</span>
      </span>
    </Link>
  );
}
