import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BadgeCheck,
  Bell,
  Briefcase,
  Building2,
  CalendarClock,
  ChartColumn,
  Filter,
  GraduationCap,
  ShieldCheck,
  Users,
} from 'lucide-react';
import api from '../api/client';
import Avatar from '../components/Avatar';
import { useAuth, homePathFor } from '../context/AuthContext';
import { deadlineLabel, pay } from '../utils/helpers';

const roles = [
  {
    icon: GraduationCap,
    title: 'For students',
    points: ['One verified profile for every drive', 'See which drives you are eligible for, and why', 'Track every round and interview in one place'],
  },
  {
    icon: Building2,
    title: 'For recruiters',
    points: ['Post drives with clear eligibility rules', 'Receive only eligible applicants', 'Shortlist, schedule interviews and select in a few clicks'],
  },
  {
    icon: ShieldCheck,
    title: 'For the placement cell',
    points: ['Verify students and approve companies', 'Approve drives before they go live', 'Live placement statistics and reports'],
  },
];

const features = [
  { icon: Filter, title: 'Automatic eligibility', text: 'Branch, batch, CGPA, backlogs and deadlines are checked before an application is accepted.' },
  { icon: BadgeCheck, title: 'Dream-offer rule', text: 'Placed students can apply only to roles that pay at least 1.5 times their current offer.' },
  { icon: CalendarClock, title: 'Interview scheduling', text: 'Recruiters schedule online or offline interviews and students see them on their dashboard.' },
  { icon: Bell, title: 'Instant notifications', text: 'Students hear about new eligible drives, shortlists, interviews and offers right away.' },
  { icon: ChartColumn, title: 'Placement analytics', text: 'Placement percentage, highest and average package and branch-wise results for the TPO.' },
  { icon: Users, title: 'Three roles, one portal', text: 'Students, recruiters and the placement cell each get a dashboard built for their work.' },
];

export default function Home() {
  const { user } = useAuth();
  const [data, setData] = useState(null);

  useEffect(() => {
    api.get('/public/stats').then((res) => setData(res.data)).catch(() => setData(null));
  }, []);

  const s = data?.stats;
  const tiles = [
    { label: 'Recruiting companies', value: s ? s.companies : '—' },
    { label: 'Offers made', value: s ? s.offers : '—' },
    { label: 'Highest package', value: s ? `₹${s.highestCtc} LPA` : '—' },
    { label: 'Average package', value: s ? `₹${s.averageCtc} LPA` : '—' },
  ];

  return (
    <>
      <section className="relative overflow-hidden bg-linear-to-br from-primary-800 via-primary-700 to-violet-600">
        <div className="absolute -top-24 -right-24 h-96 w-96 rounded-full bg-white/10 blur-3xl" />
        <div className="container-app relative grid items-center gap-12 py-16 lg:grid-cols-[1.1fr_1fr] lg:py-24">
          <div className="text-white">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold ring-1 ring-white/25">
              <Briefcase className="h-4 w-4" /> Campus placements, simplified
            </span>
            <h1 className="mt-5 text-4xl leading-tight font-extrabold tracking-tight sm:text-5xl">From notice board to offer letter, in one portal.</h1>
            <p className="mt-5 max-w-xl text-lg text-indigo-100">
              Students apply only where they are eligible, recruiters shortlist in minutes, and the placement cell sees every result live.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              {user ? (
                <Link to={homePathFor(user.role)} className="btn bg-white px-6 py-3 text-primary-700 shadow-lg hover:bg-indigo-50">
                  Open my dashboard <ArrowRight className="h-4 w-4" />
                </Link>
              ) : (
                <>
                  <Link to="/register" className="btn bg-white px-6 py-3 text-primary-700 shadow-lg hover:bg-indigo-50">
                    Register as student <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link to="/register?role=recruiter" className="btn px-6 py-3 text-white ring-1 ring-white/40 hover:bg-white/10">
                    I am a recruiter
                  </Link>
                </>
              )}
            </div>
            <dl className="mt-10 grid max-w-xl grid-cols-2 gap-6 sm:grid-cols-4">
              {tiles.map((t) => (
                <div key={t.label}>
                  <dt className="text-xs text-indigo-200">{t.label}</dt>
                  <dd className="text-2xl font-bold">{t.value}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <p className="font-semibold text-slate-900">Open drives</p>
              <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">{s ? `${s.openDrives} live` : '…'}</span>
            </div>
            <ul className="mt-4 space-y-3">
              {(data?.drives || []).slice(0, 4).map((d) => (
                <li key={d._id} className="flex items-center gap-3 rounded-2xl border border-slate-100 p-3">
                  <Avatar name={d.company?.name} className="h-11 w-11" rounded="rounded-xl" textClass="text-sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-slate-900">{d.title}</p>
                    <p className="truncate text-xs text-slate-500">{d.company?.name} · {d.branches.join(', ')}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-slate-900">{pay(d)}</p>
                    <p className="text-xs text-slate-500">{deadlineLabel(d.deadline)}</p>
                  </div>
                </li>
              ))}
              {data && data.drives.length === 0 && <li className="py-6 text-center text-sm text-slate-400">No open drives right now</li>}
              {!data && <li className="py-6 text-center text-sm text-slate-400">Loading drives…</li>}
            </ul>
            <Link to={user ? homePathFor(user.role) : '/login'} className="btn-outline mt-4 w-full">
              {user ? 'Go to dashboard' : 'Login to apply'}
            </Link>
          </div>
        </div>
      </section>

      <section className="container-app py-16">
        <h2 className="text-center text-3xl font-bold text-slate-900">One portal, three roles</h2>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {roles.map(({ icon: Icon, title, points }) => (
            <div key={title} className="card p-6">
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary-600 text-white">
                <Icon className="h-6 w-6" />
              </span>
              <h3 className="mt-5 text-lg font-semibold">{title}</h3>
              <ul className="mt-3 space-y-2 text-sm text-slate-600">
                {points.map((p) => (
                  <li key={p} className="flex gap-2"><BadgeCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary-600" />{p}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-white py-16">
        <div className="container-app">
          <h2 className="text-center text-3xl font-bold text-slate-900">What makes it smart</h2>
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {features.map(({ icon: Icon, title, text }) => (
              <div key={title} className="rounded-2xl border border-slate-200 p-6">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="mt-4 font-semibold text-slate-900">{title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-500">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="container-app py-16">
        <div className="flex flex-col items-start justify-between gap-6 rounded-3xl bg-slate-900 p-8 text-white sm:p-12 md:flex-row md:items-center">
          <div>
            <h2 className="text-2xl font-bold sm:text-3xl">Placement season is live.</h2>
            <p className="mt-2 text-slate-300">
              {s ? `${s.placedStudents} students placed so far · ${s.openDrives} drives open now.` : 'Create your profile and get verified before the next drive.'}
            </p>
          </div>
          <Link to={user ? homePathFor(user.role) : '/register'} className="btn bg-white px-6 py-3 text-slate-900 hover:bg-slate-100">
            {user ? 'Open dashboard' : 'Get started'} <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </>
  );
}
