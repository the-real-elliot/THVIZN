import React from 'react';
import { formatINR } from '../../utils/format';

interface SeriesPoint {
  label: string;
  value: number;
}

export const SimpleAreaLineChart: React.FC<{
  title: string;
  subtitle: string;
  data: SeriesPoint[];
  valueFormatter?: (v: number) => string;
  accentColor?: string;
}> = ({
  title,
  subtitle,
  data,
  valueFormatter = (v) => formatINR(v),
  accentColor = '#111111',
}) => {
  const maxVal = Math.max(...data.map((d) => d.value), 1);
  const w = 520;
  const h = 175;
  const padX = 24;
  const padY = 20;

  if (data.length === 0 || data.every((d) => d.value === 0)) {
    return (
      <div className="rounded-lg border border-neutral-200 bg-white p-5">
        <div className="mb-3">
          <h3 className="text-sm font-bold text-neutral-950">{title}</h3>
          <p className="text-xs text-neutral-500">{subtitle}</p>
        </div>
        <div className="flex h-40 items-center justify-center rounded border border-dashed border-neutral-200 bg-[#FAF9F6] text-xs text-neutral-500">
          No recorded activity in this date window.
        </div>
      </div>
    );
  }

  const pts = data.map((d, i) => {
    const x =
      data.length === 1
        ? w / 2
        : padX + (i / (data.length - 1)) * (w - padX * 2);
    const y = h - padY - (d.value / maxVal) * (h - padY * 2);
    return { x, y, ...d };
  });

  const polyline = pts.map((p) => `${p.x},${p.y}`).join(' ');
  const area = `${padX},${h - padY} ${polyline} ${pts[pts.length - 1].x},${h - padY}`;

  return (
    <div className="rounded-lg border border-neutral-200 bg-white p-5">
      <div className="mb-3 flex items-baseline justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-neutral-950">{title}</h3>
          <p className="text-xs text-neutral-500">{subtitle}</p>
        </div>
        <span className="text-xs font-semibold tabular-nums text-neutral-700">
          Peak: {valueFormatter(maxVal)}
        </span>
      </div>

      <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-44 overflow-visible">
        {/* Grid lines */}
        {[0.25, 0.5, 0.75, 1].map((t) => {
          const gy = h - padY - t * (h - padY * 2);
          return (
            <line
              key={t}
              x1={padX}
              x2={w - padX}
              y1={gy}
              y2={gy}
              stroke="#E5E5E5"
              strokeDasharray="3 3"
            />
          );
        })}

        <polygon points={area} fill={accentColor} fillOpacity="0.08" />
        <polyline
          fill="none"
          stroke={accentColor}
          strokeWidth="2.2"
          strokeLinejoin="round"
          points={polyline}
        />

        {pts.map((p, idx) => (
          <g key={idx}>
            <circle cx={p.x} cy={p.y} r="3.5" fill="#FFFFFF" stroke={accentColor} strokeWidth="2" />
            <title>{`${p.label}: ${valueFormatter(p.value)}`}</title>
          </g>
        ))}

        {pts.map((p, idx) =>
          pts.length <= 10 || idx % 2 === 0 ? (
            <text
              key={`lbl-${idx}`}
              x={p.x}
              y={h - 3}
              textAnchor="middle"
              fontSize="10"
              fill="#737373"
            >
              {p.label}
            </text>
          ) : null
        )}
      </svg>
    </div>
  );
};

export const SimpleVerticalBarChart: React.FC<{
  title: string;
  subtitle: string;
  data: SeriesPoint[];
}> = ({ title, subtitle, data }) => {
  const maxVal = Math.max(...data.map((d) => d.value), 1);

  if (data.length === 0 || data.every((d) => d.value === 0)) {
    return (
      <div className="rounded-lg border border-neutral-200 bg-white p-5">
        <div className="mb-3">
          <h3 className="text-sm font-bold text-neutral-950">{title}</h3>
          <p className="text-xs text-neutral-500">{subtitle}</p>
        </div>
        <div className="flex h-40 items-center justify-center rounded border border-dashed border-neutral-200 bg-[#FAF9F6] text-xs text-neutral-500">
          No orders recorded in this date window.
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-neutral-200 bg-white p-5">
      <div className="mb-4 flex items-baseline justify-between">
        <div>
          <h3 className="text-sm font-bold text-neutral-950">{title}</h3>
          <p className="text-xs text-neutral-500">{subtitle}</p>
        </div>
      </div>

      <div className="flex h-40 items-end gap-2 border-b border-neutral-200 pt-4">
        {data.map((d, i) => {
          const pct = Math.max(4, Math.round((d.value / maxVal) * 100));
          return (
            <div key={i} className="flex flex-1 flex-col items-center gap-1.5 h-full justify-end">
              <span className="text-[10px] font-semibold tabular-nums text-neutral-600">
                {d.value}
              </span>
              <div
                className="w-full max-w-[34px] rounded-t-sm bg-[#141414] transition-all hover:bg-[#FF2C2C]"
                style={{ height: `${pct}%` }}
                title={`${d.label}: ${d.value} orders`}
              />
            </div>
          );
        })}
      </div>
      <div className="mt-2 flex gap-2 text-center">
        {data.map((d, i) => (
          <span key={i} className="flex-1 truncate text-[10px] text-neutral-500">
            {d.label}
          </span>
        ))}
      </div>
    </div>
  );
};

export const HorizontalBreakdownCard: React.FC<{
  title: string;
  subtitle: string;
  rows: { label: string; value: number; display: string; accent?: string }[];
  emptyMessage?: string;
}> = ({ title, subtitle, rows, emptyMessage = 'No data available yet.' }) => {
  const maxVal = Math.max(...rows.map((r) => r.value), 1);

  return (
    <div className="rounded-lg border border-neutral-200 bg-white p-5">
      <div className="mb-4">
        <h3 className="text-sm font-bold text-neutral-950">{title}</h3>
        <p className="text-xs text-neutral-500">{subtitle}</p>
      </div>

      {rows.length === 0 ? (
        <div className="flex h-36 items-center justify-center rounded border border-dashed border-neutral-200 bg-[#FAF9F6] text-xs text-neutral-500">
          {emptyMessage}
        </div>
      ) : (
        <div className="space-y-3">
          {rows.map((r) => {
            const pct = Math.max(4, Math.round((r.value / maxVal) * 100));
            return (
              <div key={r.label} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-neutral-800 truncate pr-2">{r.label}</span>
                  <span className="font-semibold tabular-nums text-neutral-950 shrink-0">
                    {r.display}
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-neutral-100 overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${pct}%`,
                      backgroundColor: r.accent ?? '#111111',
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
