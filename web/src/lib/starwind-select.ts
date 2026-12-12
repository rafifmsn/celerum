import { iconSvg } from '@/lib/icons'
import { escapeHtml } from '@/lib/utils'

export interface SelectOption {
  value: string
  label: string
}

const ITEM_BASE_CLASS =
  'starwind-select-item relative flex w-full cursor-pointer select-none items-center justify-between gap-2 rounded-sm py-1.5 pl-2.5 pr-8 text-sm text-popover-foreground outline-none transition-colors hover:bg-accent hover:text-accent-foreground focus:bg-accent focus:text-accent-foreground data-[selected=true]:bg-accent/70 data-[selected=true]:text-accent-foreground'

function closeAllExcept(except?: HTMLElement) {
  document.querySelectorAll<HTMLElement>('[data-slot="select"][data-state="open"]').forEach((root) => {
    if (root === except) return
    setOpen(root, false)
  })
}

function setOpen(root: HTMLElement, open: boolean) {
  const trigger = root.querySelector<HTMLButtonElement>('[data-slot="select-trigger"]')
  const content = root.querySelector<HTMLElement>('[data-slot="select-content"]')
  root.dataset.state = open ? 'open' : 'closed'
  if (trigger) trigger.setAttribute('aria-expanded', String(open))
  if (content) {
    content.dataset.state = open ? 'open' : 'closed'
    content.hidden = !open
  }
}

export function setSelectValue(root: HTMLElement, value: string, emit = false) {
  const input = root.querySelector<HTMLInputElement>('[data-slot="select-input"]')
  const valueEl = root.querySelector<HTMLElement>('[data-slot="select-value"]')
  const items = root.querySelectorAll<HTMLElement>('[data-slot="select-item"]')

  let matchedLabel = ''
  items.forEach((item) => {
    const selected = (item.dataset.value ?? '') === value
    item.dataset.selected = String(selected)
    item.setAttribute('aria-selected', String(selected))
    const check = item.querySelector<HTMLElement>('[data-slot="select-check"]')
    if (check) check.classList.toggle('opacity-0', !selected)
    if (selected) {
      matchedLabel = item.dataset.label ?? item.textContent?.trim() ?? ''
    }
  })

  if (input) input.value = value
  if (valueEl) {
    valueEl.textContent = matchedLabel || valueEl.dataset.placeholder || ''
  }
  root.dataset.value = value

  if (emit) {
    root.dispatchEvent(
      new CustomEvent('starwind-select:change', {
        bubbles: true,
        detail: { value, label: matchedLabel },
      }),
    )
  }
}

export function setSelectOptions(root: HTMLElement, options: SelectOption[], currentValue: string) {
  const list = root.querySelector<HTMLElement>('[data-slot="select-list"]')
  if (!list) return

  const sig = options.map((o) => `${o.value}\u0000${o.label}`).join('\u0001')
  if (list.dataset.sig !== sig) {
    list.dataset.sig = sig
    list.innerHTML = options
      .map(
        (opt) => `
        <button
          type="button"
          role="option"
          data-slot="select-item"
          data-value="${escapeHtml(opt.value)}"
          data-label="${escapeHtml(opt.label)}"
          data-selected="false"
          aria-selected="false"
          class="${ITEM_BASE_CLASS}"
        >
          <span class="truncate">${escapeHtml(opt.label)}</span>
          <span data-slot="select-check" class="absolute right-2 flex items-center justify-center opacity-0 transition-opacity">
            ${iconSvg('check', 'w-4 h-4')}
          </span>
        </button>
      `,
      )
      .join('')
  }

  setSelectValue(root, currentValue, false)
}

let initialized = false

export function initStarwindSelects() {
  if (initialized) return
  initialized = true

  document.addEventListener('click', (e) => {
    const target = e.target as HTMLElement

    const trigger = target.closest<HTMLButtonElement>('[data-slot="select-trigger"]')
    if (trigger) {
      const root = trigger.closest<HTMLElement>('[data-slot="select"]')
      if (!root) return
      const isOpen = root.dataset.state === 'open'
      closeAllExcept(root)
      setOpen(root, !isOpen)
      return
    }

    const item = target.closest<HTMLElement>('[data-slot="select-item"]')
    if (item) {
      const root = item.closest<HTMLElement>('[data-slot="select"]')
      if (!root) return
      setSelectValue(root, item.dataset.value ?? '', true)
      setOpen(root, false)
      root.querySelector<HTMLButtonElement>('[data-slot="select-trigger"]')?.focus()
      return
    }

    if (!target.closest('[data-slot="select"]')) {
      closeAllExcept()
    }
  })

  document.addEventListener('keydown', (e) => {
    const openRoot = document.querySelector<HTMLElement>('[data-slot="select"][data-state="open"]')
    if (!openRoot) return

    if (e.key === 'Escape') {
      e.preventDefault()
      setOpen(openRoot, false)
      openRoot.querySelector<HTMLButtonElement>('[data-slot="select-trigger"]')?.focus()
      return
    }

    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      const items = Array.from(openRoot.querySelectorAll<HTMLButtonElement>('[data-slot="select-item"]'))
      if (items.length === 0) return
      const currentIdx = items.findIndex((el) => el === document.activeElement)
      const nextIdx =
        e.key === 'ArrowDown'
          ? (currentIdx + 1) % items.length
          : (currentIdx - 1 + items.length) % items.length
      items[nextIdx]?.focus()
    }
  })
}
