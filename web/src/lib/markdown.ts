import { iconSvg } from '@/lib/icons'
import { escapeHtml } from '@/lib/utils'

type Block =
  | { type: 'heading'; text: string }
  | { type: 'ul'; items: string[] }
  | { type: 'ol'; items: string[] }
  | { type: 'paragraph'; text: string }

function normalizeInlineBullets(raw: string): string {
  return raw
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => {
      const bulletMatches = line.match(/(?:^|\s)•\s+/g)
      if (bulletMatches && bulletMatches.length >= 2) {
        return line.replace(/\s+•\s+/g, '\n• ')
      }
      if (/[:.!?]\s+•\s+/.test(line)) {
        return line.replace(/([:.!?])\s+•\s+/g, '$1\n• ')
      }
      return line
    })
    .join('\n')
}

function parseBlocks(raw: string): Block[] {
  const normalized = normalizeInlineBullets(raw).trim()
  if (!normalized) return []

  const lines = normalized.split('\n')
  const blocks: Block[] = []
  let paragraphLines: string[] = []
  let ulItems: string[] = []
  let olItems: string[] = []

  const flushParagraph = () => {
    if (paragraphLines.length > 0) {
      blocks.push({ type: 'paragraph', text: paragraphLines.join(' ') })
      paragraphLines = []
    }
  }

  const flushUl = () => {
    if (ulItems.length > 0) {
      blocks.push({ type: 'ul', items: ulItems })
      ulItems = []
    }
  }

  const flushOl = () => {
    if (olItems.length > 0) {
      blocks.push({ type: 'ol', items: olItems })
      olItems = []
    }
  }

  const flushAll = () => {
    flushParagraph()
    flushUl()
    flushOl()
  }

  for (const rawLine of lines) {
    const line = rawLine.trim()
    if (!line) {
      flushAll()
      continue
    }

    const headingMatch = line.match(/^#{1,3}\s+(.+)$/)
    if (headingMatch) {
      flushAll()
      blocks.push({ type: 'heading', text: headingMatch[1] })
      continue
    }

    const ulMatch = line.match(/^(?:•|-|\*)\s+(.+)$/)
    if (ulMatch) {
      flushParagraph()
      flushOl()
      ulItems.push(ulMatch[1])
      continue
    }

    const olMatch = line.match(/^\d+[.)]\s+(.+)$/)
    if (olMatch) {
      flushParagraph()
      flushUl()
      olItems.push(olMatch[1])
      continue
    }

    flushUl()
    flushOl()
    paragraphLines.push(line)
  }

  flushAll()
  return blocks
}

function renderInlineHtml(text: string): string {
  const tokenRegex = /(\*\*[^*]+\*\*|__[^_]+__|`[^`]+`|\*[^*\s][^*]*\*)/g
  let lastIndex = 0
  let match: RegExpExecArray | null
  let out = ''

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      out += escapeHtml(text.slice(lastIndex, match.index))
    }

    const token = match[0]
    if ((token.startsWith('**') && token.endsWith('**')) || (token.startsWith('__') && token.endsWith('__'))) {
      out += `<strong class="font-semibold text-foreground">${escapeHtml(token.slice(2, -2))}</strong>`
    } else if (token.startsWith('`') && token.endsWith('`')) {
      out += `<code class="px-1.5 py-0.5 rounded bg-muted text-foreground text-[12px] font-mono">${escapeHtml(token.slice(1, -1))}</code>`
    } else if (token.startsWith('*') && token.endsWith('*')) {
      out += `<em class="italic text-foreground/90">${escapeHtml(token.slice(1, -1))}</em>`
    } else {
      out += escapeHtml(token)
    }

    lastIndex = match.index + token.length
  }

  if (lastIndex < text.length) {
    out += escapeHtml(text.slice(lastIndex))
  }

  return out
}

function truncateText(text: string, maxChars: number): string {
  if (text.length <= maxChars) return text
  let sliced = text.slice(0, maxChars).replace(/\s+\S*$/, '') || text.slice(0, maxChars)

  for (const marker of ['**', '__', '`']) {
    const parts = sliced.split(marker)
    if (parts.length % 2 === 0) {
      const lastIdx = sliced.lastIndexOf(marker)
      if (lastIdx > 0) {
        sliced = sliced.slice(0, lastIdx).trimEnd()
      }
    }
  }

  sliced = sliced.replace(/\n(?:•|-|\*|\d+[.)])\s*$/, '').trimEnd()
  return `${sliced}...`
}

export function renderFormattedSummary(
  text: string,
  opts?: { maxChars?: number; expanded?: boolean; toggleId?: string },
): string {
  const maxChars = opts?.maxChars
  const expanded = Boolean(opts?.expanded)
  const isLong = typeof maxChars === 'number' && text.length > maxChars
  const visibleText = isLong && !expanded ? truncateText(text, maxChars) : text
  const blocks = parseBlocks(visibleText)

  const body = blocks
    .map((block) => {
      if (block.type === 'heading') {
        return `<div class="text-[13px] font-semibold text-foreground pt-1">${renderInlineHtml(block.text)}</div>`
      }
      if (block.type === 'ul') {
        const items = block.items.map((item) => `<li>${renderInlineHtml(item)}</li>`).join('')
        return `<ul class="space-y-1 pl-4 list-disc marker:text-muted-foreground">${items}</ul>`
      }
      if (block.type === 'ol') {
        const items = block.items.map((item) => `<li>${renderInlineHtml(item)}</li>`).join('')
        return `<ol class="space-y-1 pl-4 list-decimal marker:text-muted-foreground">${items}</ol>`
      }
      return `<p>${renderInlineHtml(block.text)}</p>`
    })
    .join('')

  const toggleBtn = isLong
    ? `<button type="button" data-summary-toggle="${escapeHtml(opts?.toggleId ?? 'summary')}" class="inline-flex items-center gap-1 text-[12px] font-medium text-foreground hover:underline cursor-pointer">
        <span>${expanded ? 'Read less' : 'Read more'}</span>
        ${iconSvg(expanded ? 'arrow-up' : 'arrow-down', 'w-3.5 h-3.5')}
      </button>`
    : ''

  return `<div class="space-y-2"><div class="space-y-2 text-[13px] text-muted-foreground leading-relaxed">${body}</div>${toggleBtn}</div>`
}
