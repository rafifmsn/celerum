import { clampPct, escapeHtml } from '@/lib/utils'
import type { HourlyPoint } from '@/types/api'

let chartUid = 0
function nextUid(prefix: string): string {
  chartUid += 1
  return `${prefix}-${chartUid}`
}

export function renderSemiCircularGauge(value: number, label: string): string {
  const gradId = nextUid('gauge')
  const pct = clampPct(value)
  const cx = 100
  const cy = 96
  const r = 74
  const theta = Math.PI * (1 - pct / 100)
  const x = cx + r * Math.cos(theta)
  const y = cy - r * Math.sin(theta)
  const arcPath = `M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${x.toFixed(2)} ${y.toFixed(2)}`

  return `
    <div class="relative w-full max-w-[230px] mx-auto pt-2 flex flex-col items-center">
      <svg viewBox="0 0 200 112" class="w-full h-auto overflow-visible">
        <defs>
          <linearGradient id="${gradId}" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stop-color="var(--primary)" />
            <stop offset="60%" stop-color="var(--primary-accent)" />
            <stop offset="100%" stop-color="var(--info)" />
          </linearGradient>
        </defs>
        <path
          d="M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}"
          fill="none"
          stroke="var(--secondary)"
          stroke-width="12"
          stroke-linecap="round"
        />
        ${
          pct > 0
            ? `<path d="${arcPath}" fill="none" stroke="url(#${gradId})" stroke-width="12" stroke-linecap="round" />`
            : ''
        }
        <circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="7" fill="var(--primary-foreground)" stroke="var(--primary)" stroke-width="2.5" />
      </svg>
      <div class="-mt-11 text-center">
        <div class="text-[28px] font-semibold tracking-tight text-foreground tabular-nums leading-none">
          ${Math.round(pct)}%
        </div>
        <div class="text-[11px] text-muted-foreground mt-1">${escapeHtml(label)}</div>
      </div>
    </div>
  `
}

export function renderBarcodeStrip(
  pct: number,
  tone: 'primary' | 'warning' | 'info' | 'success' | 'muted' = 'primary',
): string {
  const safePct = clampPct(pct)
  const color =
    tone === 'primary'
      ? 'var(--primary-accent)'
      : tone === 'warning'
        ? 'var(--warning)'
        : tone === 'info'
          ? 'var(--info)'
          : tone === 'success'
            ? 'var(--success)'
            : 'var(--muted-foreground)'

  return `
    <div class="h-[22px] w-full rounded-sm overflow-hidden bg-muted/60">
      <div
        class="h-full transition-all duration-300"
        style="width: ${safePct}%; background-image: repeating-linear-gradient(to right, ${color} 0px, ${color} 1.5px, transparent 1.5px, transparent 4px);"
      ></div>
    </div>
  `
}

function buildMonotonePath(points: Array<{ x: number; y: number }>): string {
  if (points.length === 0) return ''
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`
  let d = `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)]
    const p1 = points[i]
    const p2 = points[i + 1]
    const p3 = points[Math.min(points.length - 1, i + 2)]
    const cp1x = p1.x + (p2.x - p0.x) / 6
    const cp1y = p1.y + (p2.y - p0.y) / 6
    const cp2x = p2.x - (p3.x - p1.x) / 6
    const cp2y = p2.y - (p3.y - p1.y) / 6
    d += ` C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`
  }
  return d
}

export function renderWaveCombChart(series: HourlyPoint[], rightBaselineLabel = 'Now'): string {
  const uid = nextUid('comb')
  const safeSeries =
    series.length >= 2
      ? series
      : [
          { label: '-5h', value: 0 },
          { label: '-4h', value: 0 },
          { label: '-3h', value: 0 },
          { label: '-2h', value: 0 },
          { label: '-1h', value: 0 },
          { label: rightBaselineLabel, value: 0 },
        ]

  const width = 460
  const height = 104
  const padTop = 10
  const baselineY = 82
  const cursorX = width - 88
  const maxVal = Math.max(100, ...safeSeries.map((pt) => pt.value))

  const coords = safeSeries.map((pt, idx) => {
    const t = idx / (safeSeries.length - 1)
    const x = 4 + t * (cursorX - 4)
    const norm = Math.max(0, pt.value) / maxVal
    const y = baselineY - norm * (baselineY - padTop)
    return { x, y, label: pt.label, value: pt.value }
  })

  const curvePath = buildMonotonePath(coords)
  const last = coords[coords.length - 1]
  const areaPath = `${curvePath} L ${last.x.toFixed(2)} ${baselineY} L ${coords[0].x.toFixed(2)} ${baselineY} Z`

  const labels = coords
    .map(
      (pt, i) => `
      <text
        x="${pt.x.toFixed(2)}"
        y="${height - 2}"
        text-anchor="${i === 0 ? 'start' : 'middle'}"
        fill="var(--muted-foreground)"
        font-size="10"
        class="tabular-nums"
      >${escapeHtml(pt.label)}</text>`,
    )
    .join('')

  return `
    <div class="w-full pt-2">
      <svg viewBox="0 0 ${width} ${height}" class="w-full h-[108px] overflow-visible">
        <defs>
          <pattern id="${uid}" width="5" height="80" patternUnits="userSpaceOnUse">
            <line x1="1" y1="0" x2="1" y2="80" stroke="var(--primary-accent)" stroke-opacity="0.45" stroke-width="1" />
          </pattern>
        </defs>
        <line x1="0" y1="${baselineY}" x2="${width}" y2="${baselineY}" stroke="var(--border)" stroke-width="1" />
        <path d="${areaPath}" fill="url(#${uid})" opacity="0.85" />
        <path d="${curvePath}" fill="none" stroke="var(--primary-accent)" stroke-width="1.75" />
        <rect x="${cursorX + 4}" y="${baselineY - 8}" width="${width - cursorX - 4}" height="8" fill="url(#${uid})" opacity="0.55" />
        <line x1="${cursorX}" y1="4" x2="${cursorX}" y2="${baselineY}" stroke="var(--primary)" stroke-width="1.5" />
        <circle cx="${last.x.toFixed(2)}" cy="${last.y.toFixed(2)}" r="3.5" fill="var(--primary-foreground)" stroke="var(--primary)" stroke-width="1.5" />
        ${labels}
        <text x="${width - 4}" y="${height - 2}" text-anchor="end" fill="var(--muted-foreground)" font-size="10" class="tabular-nums">
          ${escapeHtml(rightBaselineLabel)}
        </text>
      </svg>
    </div>
  `
}
