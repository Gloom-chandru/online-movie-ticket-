import React from 'react';

interface BarItem {
  label: string;
  value: number;
  displayValue?: string;
  color?: string;
}

export const MetricBarChart: React.FC<{
  title: string;
  subtitle?: string;
  items: BarItem[];
}> = ({ title, subtitle, items }) => {
  const max = Math.max(1, ...items.map((i) => i.value));

  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
      <div className="mb-4">
        <h3 className="font-heading text-lg font-bold text-[var(--text-heading)]">{title}</h3>
        {subtitle && <p className="text-[13px] text-[var(--text-muted)]">{subtitle}</p>}
      </div>
      <div className="space-y-3.5">
        {items.map((item) => {
          const pct = Math.max(6, Math.round((item.value / max) * 100));
          return (
            <div key={item.label} className="space-y-1.5">
              <div className="flex items-center justify-between text-[13px]">
                <span className="truncate pr-2 text-[var(--text-heading)]">{item.label}</span>
                <span className="shrink-0 font-semibold text-[var(--primary)]">
                  {item.displayValue ?? item.value}
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--surface)]">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${pct}%`,
                    backgroundColor: item.color ?? 'var(--primary)',
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const TrendSparkColumns: React.FC<{
  title: string;
  subtitle?: string;
  points: { label: string; value: number }[];
  accentHex?: string;
}> = ({ title, subtitle, points, accentHex = 'var(--primary)' }) => {
  const max = Math.max(1, ...points.map((p) => p.value));

  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
      <div className="mb-5">
        <h3 className="font-heading text-lg font-bold text-[var(--text-heading)]">{title}</h3>
        {subtitle && <p className="text-[13px] text-[var(--text-muted)]">{subtitle}</p>}
      </div>
      <div className="flex h-40 items-end justify-between gap-2 pt-4">
        {points.map((pt) => {
          const heightPct = Math.max(10, Math.round((pt.value / max) * 100));
          return (
            <div key={pt.label} className="flex flex-1 flex-col items-center gap-2">
              <span className="text-[13px] font-semibold text-[var(--primary)]">{pt.value}</span>
              <div className="flex h-28 w-full items-end rounded-lg border border-[var(--border)] bg-[var(--surface)] p-1">
                <div
                  className="w-full rounded-md transition-all duration-500"
                  style={{ height: `${heightPct}%`, backgroundColor: accentHex }}
                />
              </div>
              <span className="text-[13px] text-[var(--text-muted)]">{pt.label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
