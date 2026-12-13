// Small building blocks shared by the placement pages
import { Link } from 'react-router-dom';
import { CalendarDays, Check, CircleX, Clock, IndianRupee, MapPin, Video, X } from 'lucide-react';
import Avatar from './Avatar';
import { StatusBadge } from './ui';
import { deadlineLabel, daysLeft, formatDate, formatTime, pay, PIPELINE } from '../utils/helpers';

export function EligibilityChip({ eligibility, application }) {
  if (application) return <StatusBadge status={application.status} />;
  if (!eligibility) return null;
  return eligibility.eligible ? (
    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200 ring-inset">
      <Check className="h-3.5 w-3.5" /> Eligible
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600 ring-1 ring-slate-200 ring-inset">
      <X className="h-3.5 w-3.5" /> Not eligible
    </span>
  );
}

export function DriveCard({ drive, to }) {
  const urgent = daysLeft(drive.deadline) <= 2;
  return (
    <Link to={to} className="card flex flex-col p-5 transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex items-start gap-3">
        <Avatar name={drive.company?.name} className="h-12 w-12" rounded="rounded-xl" textClass="text-sm" />
        <div className="min-w-0 flex-1">
          <p className="line-clamp-2 font-semibold text-slate-900">{drive.title}</p>
          <p className="truncate text-sm text-slate-500">{drive.company?.name}</p>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-slate-600">
        <EligibilityChip eligibility={drive.eligibility} application={drive.application} />
        <span className="flex items-center gap-1.5"><IndianRupee className="h-4 w-4 text-slate-400" />{pay(drive)}</span>
        <span className="flex items-center gap-1.5"><MapPin className="h-4 w-4 text-slate-400" />{drive.location || '—'}</span>
        <span className="rounded-md bg-primary-50 px-2 py-0.5 text-xs font-semibold text-primary-700">{drive.type}</span>
      </div>
      {drive.eligibility && !drive.eligibility.eligible && !drive.application && drive.eligibility.reasons?.length > 0 && (
        <p className="mt-3 text-xs text-slate-500">{drive.eligibility.reasons[0]}</p>
      )}
      <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
        <span className="text-slate-500">Eligible: {drive.eligibility?.branches?.join(', ')} · CGPA {drive.eligibility?.minCgpa}+</span>
        <span className={`flex items-center gap-1 font-semibold ${urgent ? 'text-red-600' : 'text-slate-600'}`}>
          <Clock className="h-3.5 w-3.5" /> {deadlineLabel(drive.deadline)}
        </span>
      </div>
    </Link>
  );
}

// Applied → Shortlisted → Interview → Selected, with the current step highlighted
export function Pipeline({ status }) {
  const stopped = ['rejected', 'withdrawn'].includes(status);
  const reached = stopped ? -1 : PIPELINE.indexOf(status);
  return (
    <div className="flex items-center">
      {PIPELINE.map((step, i) => {
        const done = i <= reached;
        return (
          <div key={step} className="flex flex-1 items-center last:flex-none">
            <div className="flex flex-col items-center">
              <span className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${done ? 'bg-primary-600 text-white' : 'bg-slate-200 text-slate-500'}`}>
                {done ? <Check className="h-4 w-4" /> : i + 1}
              </span>
              <span className={`mt-1 text-[11px] font-medium capitalize ${done ? 'text-slate-800' : 'text-slate-400'}`}>{step}</span>
            </div>
            {i < PIPELINE.length - 1 && <div className={`mx-1 mb-4 h-0.5 flex-1 ${i < reached ? 'bg-primary-600' : 'bg-slate-200'}`} />}
          </div>
        );
      })}
      {stopped && (
        <span className="ml-3 mb-4 inline-flex items-center gap-1 text-xs font-semibold text-red-600 capitalize">
          <CircleX className="h-4 w-4" /> {status}
        </span>
      )}
    </div>
  );
}

export function InterviewInfo({ interview }) {
  if (!interview?.date) return null;
  const isLink = /^https?:\/\//.test(interview.venue || '');
  return (
    <div className="rounded-xl bg-blue-50 p-3 text-sm text-blue-900">
      <p className="flex items-center gap-1.5 font-semibold"><CalendarDays className="h-4 w-4" /> Interview: {formatDate(interview.date, { weekday: 'short' })} at {formatTime(interview.time)}</p>
      <p className="mt-1 flex items-center gap-1.5">
        {interview.mode === 'Online' ? <Video className="h-4 w-4" /> : <MapPin className="h-4 w-4" />}
        {interview.mode}
        {interview.venue && (
          <>
            {' · '}
            {isLink ? <a href={interview.venue} target="_blank" rel="noreferrer" className="underline">Join link</a> : interview.venue}
          </>
        )}
      </p>
    </div>
  );
}
