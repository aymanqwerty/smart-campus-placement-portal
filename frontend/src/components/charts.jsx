import { useState } from 'react';

// Round the axis maximum up to a clean number (1, 2, 5, 10, 20, 50 ...)
function niceMax(value) {
  if (value <= 4) return 4;
  const pow = 10 ** Math.floor(Math.log10(value));
  for (const m of [1, 2, 2.5, 5, 10]) {
    if (m * pow >= value) return m * pow;
  }
  return 10 * pow;
}

export function ChartViewToggle({ view, onChange }) {
  return (
    <div className="flex rounded-lg bg-slate-100 p-0.5 text-xs font-medium">
      {['chart', 'table'].map((v) => (
        <button
          key={v}
          onClick={() => onChange(v)}
          className={`rounded-md px-2.5 py-1 capitalize ${view === v ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'}`}
        >
          {v}
        </button>
      ))}
    </div>
  );
}

// Single-series column chart: one hue, hover/focus tooltip per column, only the peak labelled
export function ColumnChart({ data, height = 200, valueLabel = 'appointments' }) {
  const [active, setActive] = useState(null);
  const max = niceMax(Math.max(...data.map((d) => d.value), 0));
  const ticks = [0, max / 4, max / 2, (3 * max) / 4, max].filter((t) => Number.isInteger(t));
  const peak = data.reduce((best, d, i) => (d.value > (data[best]?.value ?? -1) ? i : best), 0);

  return (
    <div className="flex gap-3">
      {/* y-axis */}
      <div className="relative w-6 shrink-0 text-right text-[11px] text-slate-400 tabular-nums" style={{ height }}>
        {ticks.map((t) => (
          <span key={t} className="absolute right-0" style={{ bottom: `${(t / max) * 100}%`, transform: 'translateY(50%)' }}>
            {t}
          </span>
        ))}
      </div>
      <div className="min-w-0 flex-1">
        <div className="relative" style={{ height }}>
          {/* gridlines */}
          {ticks.map((t) => (
            <div key={t} className="absolute inset-x-0 border-t border-slate-100" style={{ bottom: `${(t / max) * 100}%` }} />
          ))}
          <div className="absolute inset-0 flex">
            {data.map((d, i) => {
              const h = (d.value / max) * 100;
              const isActive = active === i;
              return (
                <div
                  key={d.key}
                  tabIndex={0}
                  role="img"
                  aria-label={`${d.label}: ${d.value} ${valueLabel}`}
                  onPointerEnter={() => setActive(i)}
                  onPointerLeave={() => setActive(null)}
                  onFocus={() => setActive(i)}
                  onBlur={() => setActive(null)}
                  className="relative flex flex-1 cursor-default items-end justify-center outline-none"
                >
                  {isActive && (
                    <div
                      className="pointer-events-none absolute z-10 -translate-x-1/2 rounded-lg bg-slate-900 px-2.5 py-1.5 text-center whitespace-nowrap shadow-lg"
                      style={{ bottom: `calc(${h}% + 10px)`, left: '50%' }}
                    >
                      <p className="text-sm font-semibold text-white">{d.value}</p>
                      <p className="text-[11px] text-slate-300">{d.label}</p>
                    </div>
                  )}
                  {i === peak && d.value > 0 && !isActive && (
                    <span className="absolute text-xs font-semibold text-slate-700" style={{ bottom: `calc(${h}% + 4px)` }}>
                      {d.value}
                    </span>
                  )}
                  <div
                    className={`w-full max-w-6 rounded-t transition-colors ${isActive ? 'bg-primary-400' : 'bg-primary-600'}`}
                    style={{ height: `${h}%`, minHeight: d.value > 0 ? 2 : 0 }}
                  />
                </div>
              );
            })}
          </div>
        </div>
        {/* x labels */}
        <div className="mt-2 flex border-t border-slate-200 pt-2">
          {data.map((d) => (
            <div key={d.key} className="flex-1 text-center text-[11px] leading-tight text-slate-500">
              <p className="font-medium text-slate-600">{d.short}</p>
              <p>{d.sub}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// Part-to-whole bar with a 2px gap between segments and a labelled legend
export function StackedBar({ segments }) {
  const total = segments.reduce((s, x) => s + x.value, 0);
  const [active, setActive] = useState(null);

  return (
    <div>
      <div className="flex h-3 w-full gap-0.5 overflow-hidden rounded bg-slate-100">
        {total > 0 &&
          segments
            .filter((s) => s.value > 0)
            .map((s) => (
              <div
                key={s.key}
                tabIndex={0}
                aria-label={`${s.label}: ${s.value}`}
                onPointerEnter={() => setActive(s.key)}
                onPointerLeave={() => setActive(null)}
                onFocus={() => setActive(s.key)}
                onBlur={() => setActive(null)}
                className={`h-full outline-none transition-opacity ${active && active !== s.key ? 'opacity-40' : ''}`}
                style={{ width: `${(s.value / total) * 100}%`, backgroundColor: s.color }}
              />
            ))}
      </div>
      <ul className="mt-5 space-y-3">
        {segments.map((s) => (
          <li
            key={s.key}
            onPointerEnter={() => setActive(s.key)}
            onPointerLeave={() => setActive(null)}
            className={`flex items-center justify-between text-sm transition-opacity ${active && active !== s.key ? 'opacity-50' : ''}`}
          >
            <span className="flex items-center gap-2.5 text-slate-600">
              <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: s.color }} />
              {s.label}
            </span>
            <span className="text-slate-500 tabular-nums">
              <span className="font-semibold text-slate-900">{s.value}</span>
              <span className="ml-2 inline-block w-10 text-right text-xs">{total ? Math.round((s.value / total) * 100) : 0}%</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// Ranked horizontal bars, one hue, value at the tip
export function BarList({ items, emptyText = 'No data yet' }) {
  const max = Math.max(...items.map((i) => i.value), 0);
  if (!items.length) return <p className="py-6 text-center text-sm text-slate-400">{emptyText}</p>;
  return (
    <ul className="space-y-3.5">
      {items.map((item) => (
        <li key={item.label}>
          <div className="mb-1.5 flex justify-between text-sm">
            <span className="truncate text-slate-600">{item.label}</span>
            <span className="font-semibold text-slate-900 tabular-nums">{item.value}</span>
          </div>
          <div className="h-2 w-full rounded bg-slate-100">
            <div className="h-2 rounded bg-primary-600" style={{ width: `${max ? (item.value / max) * 100 : 0}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
