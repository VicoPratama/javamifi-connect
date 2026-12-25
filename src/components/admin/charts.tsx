"use client";
import { useEffect, useRef, useState } from "react";
import { cn, formatIdr, plural } from "@/lib/utils";

const niceMax = (v: number) => { if (v <= 0) return 100_000; const p = 10 ** Math.floor(Math.log10(v)); return [1, 2, 2.5, 5, 10].map((m) => m * p).find((m) => m >= v)!; };
/** Short axis labels: 250K, 1.5M. */
const short = (v: number) => (v >= 1e6 ? `${+(v / 1e6).toFixed(2)}M` : v >= 1e3 ? `${+(v / 1e3).toFixed(1)}K` : String(v));
const day = (d: string, long = false) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", ...(long ? { weekday: "short" } : {}), timeZone: "UTC" }).format(new Date(`${d}T00:00:00Z`));

/** Daily paid revenue: single series, 2px line, crosshair tooltip and a table alternative. */
export function SalesChart({ data }: { data: { day: string; total: number; orders: number }[] }) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(720);
  const [active, setActive] = useState<number | null>(null);
  useEffect(() => {
    const observer = new ResizeObserver(([e]) => setWidth(Math.max(260, e.contentRect.width)));
    if (box.current) observer.observe(box.current);
    return () => observer.disconnect();
  }, []);
  const H = 240, L = 48, R = 12, T = 12, B = 28;
  const max = niceMax(Math.max(...data.map((d) => d.total)));
  const x = (i: number) => L + (i * (width - L - R)) / (data.length - 1);
  const y = (v: number) => T + (1 - v / max) * (H - T - B);
  const path = data.map((d, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(d.total).toFixed(1)}`).join("");
  const every = width < 520 ? 10 : 5;
  const point = active === null ? null : data[active];
  return (
    <div>
      <div ref={box} className="relative">
        <svg width="100%" height={H} viewBox={`0 0 ${width} ${H}`} role="img" tabIndex={0} aria-label={`Paid revenue per day for the last 30 days, ${formatIdr(data.reduce((s, d) => s + d.total, 0))} in total. Use the arrow keys to read each day.`}
          className="touch-pan-y"
          onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); setActive(Math.max(0, Math.min(data.length - 1, Math.round(((e.clientX - r.left - L) / (width - L - R)) * (data.length - 1))))); }}
          onPointerLeave={() => setActive(null)} onBlur={() => setActive(null)} onFocus={() => setActive(data.length - 1)}
          onKeyDown={(e) => { const s = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (s) { e.preventDefault(); setActive((a) => Math.max(0, Math.min(data.length - 1, (a ?? data.length - 1) + s))); } }}>
          {[0, 0.5, 1].map((t) => <g key={t}><line x1={L} x2={width - R} y1={y(max * t)} y2={y(max * t)} stroke="var(--line)" /><text x={L - 8} y={y(max * t) + 4} textAnchor="end" className="num fill-fg-3 text-[11px]">{short(max * t)}</text></g>)}
          {data.map((d, i) => (data.length - 1 - i) % every === 0 && <text key={d.day} x={x(i)} y={H - 8} textAnchor={i === data.length - 1 ? "end" : "middle"} className="fill-fg-3 text-[11px]">{day(d.day)}</text>)}
          <path d={`${path}L${x(data.length - 1)},${y(0)}L${x(0)},${y(0)}Z`} fill="var(--chart-1)" opacity=".1" />
          <path d={path} fill="none" stroke="var(--chart-1)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
          {active !== null && point && <><line x1={x(active)} x2={x(active)} y1={T} y2={y(0)} stroke="var(--line-strong)" /><circle cx={x(active)} cy={y(point.total)} r="5" fill="var(--chart-1)" stroke="var(--surface)" strokeWidth="2" /></>}
        </svg>
        {active !== null && point && (
          <div role="status" className="pointer-events-none absolute top-1 z-10 rounded-md border bg-surface px-3 py-2 text-[13px] shadow-lift" style={x(active) > width / 2 ? { right: width - x(active) + 12 } : { left: x(active) + 12 }}>
            <p className="text-fg-2">{day(point.day, true)}</p><p className="font-bold">{formatIdr(point.total)}</p><p className="text-fg-3">{plural(point.orders, "paid order")}</p>
          </div>
        )}
      </div>
      <details className="mt-2 text-[13px]"><summary className="w-fit cursor-pointer font-semibold text-link">View as table</summary>
        <div className="mt-2 max-h-52 overflow-y-auto"><table className="w-full"><thead><tr className="text-left text-fg-3"><th scope="col">Day</th><th scope="col">Orders</th><th scope="col">Revenue</th></tr></thead><tbody>{data.map((d) => <tr key={d.day} className="border-t"><td className="py-1">{day(d.day)}</td><td className="num">{d.orders}</td><td className="num">{formatIdr(d.total)}</td></tr>)}</tbody></table></div>
      </details>
    </div>
  );
}

export interface BarRow { label: string; value: number; display: string; detail?: string; color?: string }
/** Labelled horizontal bars. Every value is printed, so nothing depends on colour or hover. */
export function Bars({ rows, className }: { rows: BarRow[]; className?: string }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <ul className={cn("grid gap-4", className)}>
      {rows.map((r) => (
        <li key={r.label} title={r.detail ? `${r.label}: ${r.display}, ${r.detail}` : undefined}>
          <div className="mb-1.5 flex justify-between gap-3 text-sm"><span className="truncate">{r.label}{r.detail && <span className="text-fg-3">, {r.detail}</span>}</span><span className="num font-bold">{r.display}</span></div>
          <div className="h-2.5 rounded-r-sm bg-surface-2">{r.value > 0 && <div className="h-full rounded-r-[4px]" style={{ width: `${Math.max(1.5, (r.value / max) * 100)}%`, background: r.color ?? "var(--chart-1)" }} />}</div>
        </li>
      ))}
    </ul>
  );
}
