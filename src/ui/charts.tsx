// Lightweight SVG charts with hover tooltips. Every chart takes explicit series so nothing is decorative.
import { useMemo, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

export interface Series { key: string; label: string; color: string; values: number[] }
function niceMax(v: number) { if (v <= 0) return 1; const p = 10 ** Math.floor(Math.log10(v)); const n = v / p; return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p }
function useTip() {
  const [tip, setTip] = useState<{ x: number; y: number; content: ReactNode } | null>(null)
  const el = tip ? createPortal(<div className="chart-tip" style={{ left: Math.min(tip.x + 14, window.innerWidth - 220), top: tip.y + 12 }}>{tip.content}</div>, document.body) : null
  return { tip: el, show: (e: React.MouseEvent, content: ReactNode) => setTip({ x: e.clientX, y: e.clientY, content }), hide: () => setTip(null) }
}
function TipRows({ title, rows, fmt, total }: { title: ReactNode; rows: { label: string; color: string; value: number }[]; fmt: (n: number) => string; total?: boolean }) {
  return <><div className="strong mb8" style={{ fontSize: 12 }}>{title}</div>{rows.map(r => <div className="r" key={r.label}><span><i style={{ background: r.color }} />{r.label}</span><span className="tnum">{fmt(r.value)}</span></div>)}{total && rows.length > 1 && <div className="r mt4" style={{ borderTop: '1px solid var(--line)', paddingTop: 4 }}><span>Total</span><span className="tnum strong">{fmt(rows.reduce((a, r) => a + r.value, 0))}</span></div>}</>
}

export function BarChart({ labels, series, height = 200, fmt = String, stacked = true, axisLabels, onBarClick }: { labels: string[]; series: Series[]; height?: number; fmt?: (n: number) => string; stacked?: boolean; axisLabels?: (i: number) => string; onBarClick?: (i: number) => void }) {
  const { tip, show, hide } = useTip()
  const W = 640, H = height, pl = 46, pb = 22, pt = 8
  const totals = labels.map((_, i) => stacked ? series.reduce((a, s) => a + s.values[i], 0) : Math.max(...series.map(s => s.values[i])))
  const max = niceMax(Math.max(...totals, 0))
  const bw = (W - pl) / labels.length
  const y = (v: number) => pt + (H - pb - pt) * (1 - v / max)
  const every = Math.ceil(labels.length / 10)
  return <div style={{ position: 'relative' }}>
    <svg className="chart" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" style={{ height }} role="img" aria-label="Bar chart">
      <g className="grid">{[0, .25, .5, .75, 1].map(t => <g key={t}><line x1={pl} x2={W} y1={y(max * t)} y2={y(max * t)} /><text x={pl - 6} y={y(max * t) + 3} textAnchor="end">{fmt(max * t)}</text></g>)}</g>
      {labels.map((l, i) => {
        let acc = 0
        const x = pl + i * bw + bw * 0.18, w = bw * 0.64
        return <g key={l} onMouseMove={e => show(e, <TipRows title={axisLabels ? axisLabels(i) : l} rows={series.map(s => ({ label: s.label, color: s.color, value: s.values[i] }))} fmt={fmt} total={stacked} />)} onMouseLeave={hide} onClick={() => onBarClick?.(i)} style={{ cursor: onBarClick ? 'pointer' : 'default' }}>
          <rect x={pl + i * bw} y={pt} width={bw} height={H - pb - pt} fill="transparent" />
          {stacked ? series.map(s => { const v = s.values[i]; const r = <rect key={s.key} x={x} y={y(acc + v)} width={w} height={Math.max(0, y(acc) - y(acc + v))} fill={s.color} rx={1.5}><animate attributeName="height" from="0" to={Math.max(0, y(acc) - y(acc + v))} dur=".35s" /></rect>; acc += v; return r })
            : series.map((s, k) => { const ww = w / series.length; return <rect key={s.key} x={x + k * ww} y={y(s.values[i])} width={ww - 1} height={Math.max(0, y(0) - y(s.values[i]))} fill={s.color} rx={1.5} /> })}
          {i % every === 0 && <text x={pl + i * bw + bw / 2} y={H - 6} textAnchor="middle">{axisLabels ? axisLabels(i) : l}</text>}
        </g>
      })}
      <line className="axis" x1={pl} x2={W} y1={y(0)} y2={y(0)} />
    </svg>{tip}
  </div>
}

export function LineChart({ labels, series, height = 180, fmt = String, axisLabels, area = true }: { labels: string[]; series: Series[]; height?: number; fmt?: (n: number) => string; axisLabels?: (i: number) => string; area?: boolean }) {
  const { tip, show, hide } = useTip()
  const [hover, setHover] = useState<number | null>(null)
  const W = 640, H = height, pl = 40, pb = 22, pt = 8
  const max = niceMax(Math.max(...series.flatMap(s => s.values), 0))
  const x = (i: number) => pl + (labels.length < 2 ? 0 : (W - pl - 8) * i / (labels.length - 1))
  const y = (v: number) => pt + (H - pb - pt) * (1 - v / max)
  const every = Math.ceil(labels.length / 8)
  const ref = useRef<SVGSVGElement>(null)
  return <div style={{ position: 'relative' }}>
    <svg ref={ref} className="chart" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" style={{ height }} role="img" aria-label="Line chart"
      onMouseMove={e => { const r = ref.current!.getBoundingClientRect(); const px = (e.clientX - r.left) / r.width * W; const i = Math.max(0, Math.min(labels.length - 1, Math.round((px - pl) / ((W - pl - 8) / Math.max(1, labels.length - 1))))); setHover(i); show(e, <TipRows title={axisLabels ? axisLabels(i) : labels[i]} rows={series.map(s => ({ label: s.label, color: s.color, value: s.values[i] }))} fmt={fmt} />) }}
      onMouseLeave={() => { setHover(null); hide() }}>
      <g className="grid">{[0, .5, 1].map(t => <g key={t}><line x1={pl} x2={W} y1={y(max * t)} y2={y(max * t)} /><text x={pl - 6} y={y(max * t) + 3} textAnchor="end">{fmt(max * t)}</text></g>)}</g>
      {series.map(s => { const d = s.values.map((v, i) => `${i ? 'L' : 'M'}${x(i)},${y(v)}`).join(''); return <g key={s.key}>{area && <path d={`${d}L${x(s.values.length - 1)},${y(0)}L${x(0)},${y(0)}Z`} fill={s.color} opacity={.08} />}<path d={d} fill="none" stroke={s.color} strokeWidth={1.8} vectorEffect="non-scaling-stroke" /></g> })}
      {hover !== null && <line x1={x(hover)} x2={x(hover)} y1={pt} y2={H - pb} stroke="var(--line-2)" />}
      {hover !== null && series.map(s => <circle key={s.key} cx={x(hover)} cy={y(s.values[hover])} r={3} fill={s.color} />)}
      {labels.map((l, i) => i % every === 0 && <text key={l} x={x(i)} y={H - 6} textAnchor="middle">{axisLabels ? axisLabels(i) : l}</text>)}
    </svg>{tip}
  </div>
}

export function Legend({ series }: { series: { label: string; color: string }[] }) { return <div className="legend">{series.map(s => <span key={s.label}><i style={{ background: s.color }} />{s.label}</span>)}</div> }

export function HBars({ rows, fmt = String, max: maxIn }: { rows: { label: ReactNode; value: number; color?: string; note?: ReactNode; onClick?: () => void }[]; fmt?: (n: number) => string; max?: number }) {
  const max = maxIn ?? Math.max(1, ...rows.map(r => r.value))
  return <div>{rows.map((r, i) => <div key={i} className="hbar" onClick={r.onClick} style={{ cursor: r.onClick ? 'pointer' : undefined }}><span className="ellipsis">{r.label}</span><div className="bar"><i style={{ width: `${(r.value / max) * 100}%`, background: r.color }} /></div><span className="tnum small" style={{ minWidth: 60, textAlign: 'right' }}>{fmt(r.value)}{r.note && <span className="faint"> {r.note}</span>}</span></div>)}</div>
}

export function Funnel({ steps }: { steps: { label: string; value: number }[] }) {
  const max = Math.max(1, ...steps.map(s => s.value))
  return <div className="col gap4">{steps.map((s, i) => <div key={s.label}><div className="row between small"><span>{s.label}</span><span className="tnum">{s.value}{i > 0 && steps[i - 1].value > 0 && <span className="faint"> · {Math.round(s.value / steps[i - 1].value * 100)}%</span>}</span></div><div className="bar mt4" style={{ height: 8 }}><i style={{ width: `${s.value / max * 100}%`, background: i === steps.length - 1 ? 'var(--olive)' : 'color-mix(in srgb, var(--olive) 55%, var(--surface-3))' }} /></div></div>)}</div>
}

export function Spark({ values, color = 'var(--olive)', w = 90, h = 26 }: { values: number[]; color?: string; w?: number; h?: number }) {
  const d = useMemo(() => { const max = Math.max(1, ...values); return values.map((v, i) => `${i ? 'L' : 'M'}${(i / Math.max(1, values.length - 1)) * w},${h - 2 - (v / max) * (h - 4)}`).join('') }, [values, w, h])
  return <svg width={w} height={h} aria-hidden="true"><path d={d} fill="none" stroke={color} strokeWidth={1.5} /></svg>
}
export const DIV_COLORS = { soul: 'var(--div-soul)', strength: 'var(--div-strength)', strikers: 'var(--div-strikers)', academy: 'var(--div-academy)' } as const
