import { escapeHtml } from '@/lib/utils'

export type BadgeTone =
  | 'default'
  | 'primary'
  | 'muted'
  | 'tier1'
  | 'tier2'
  | 'tier3'
  | 'breaking'
  | 'heartbeat'
  | 'info'
  | 'warning'
  | 'success'
  | 'error'

const BADGE_CLASSES: Record<BadgeTone, string> = {
  default: 'bg-secondary text-secondary-foreground border-border',
  primary: 'bg-primary text-primary-foreground border-primary font-semibold',
  muted: 'bg-muted text-muted-foreground border-border',
  tier1: 'bg-primary text-primary-foreground border-primary font-semibold',
  tier2: 'bg-secondary text-secondary-foreground border-border',
  tier3: 'bg-muted text-muted-foreground border-border',
  breaking: 'bg-warning/15 text-warning border-warning/35 font-semibold',
  heartbeat: 'bg-secondary text-secondary-foreground border-border',
  info: 'bg-info/15 text-info border-info/30',
  warning: 'bg-warning/15 text-warning border-warning/35',
  success: 'bg-success/15 text-success border-success/30',
  error: 'bg-error/15 text-error border-error/30',
}

export function badgeHtml(text: string, tone: BadgeTone = 'default', extraClass = ''): string {
  return `<span class="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium border leading-tight ${BADGE_CLASSES[tone]} ${extraClass}">${escapeHtml(text)}</span>`
}

export function badgeRawHtml(innerHtml: string, tone: BadgeTone = 'default', extraClass = ''): string {
  return `<span class="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium border leading-tight ${BADGE_CLASSES[tone]} ${extraClass}">${innerHtml}</span>`
}

export function tierBadgeTone(tier: number): BadgeTone {
  if (tier === 1) return 'tier1'
  if (tier === 2) return 'tier2'
  return 'tier3'
}

export function switchHtml(checked: boolean, attrs: string, label: string): string {
  return `<button type="button" role="switch" aria-checked="${checked}" aria-label="${escapeHtml(label)}" ${attrs} class="relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors cursor-pointer ${
    checked ? 'bg-primary border-primary' : 'bg-secondary border-border'
  }"><span class="pointer-events-none block h-3.5 w-3.5 rounded-full transition-transform ${
    checked ? 'translate-x-[18px] bg-primary-foreground' : 'translate-x-[2px] bg-muted-foreground'
  }"></span></button>`
}

export function noticeHtml(kind: 'ok' | 'err', text: string): string {
  const cls =
    kind === 'ok'
      ? 'bg-success/10 border-success/30 text-success'
      : 'bg-error/10 border-error/30 text-error'
  return `<div class="px-4 py-3 rounded-xl border text-[13px] ${cls}">${escapeHtml(text)}</div>`
}
