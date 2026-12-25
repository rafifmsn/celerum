export type StreamStatus = 'connecting' | 'live' | 'reconnecting'

const STREAM_EVENTS = ['poll_complete', 'cluster_updated', 'dispatch_updated'] as const

export function subscribeTelemetryStream(
  onUpdate: () => void,
  onStatus?: (status: StreamStatus) => void,
): () => void {
  let source: EventSource | null = null
  let disposed = false

  const setStatus = (status: StreamStatus) => {
    onStatus?.(status)
    window.dispatchEvent(new CustomEvent<StreamStatus>('celerum:stream-status', { detail: status }))
  }

  const handleEvent = () => {
    setStatus('live')
    onUpdate()
  }

  const closeSource = () => {
    if (!source) return
    source.close()
    source = null
  }

  const connect = () => {
    if (disposed || source) return
    const next = new EventSource('/api/events')
    source = next
    setStatus('connecting')
    next.onopen = () => setStatus('live')
    next.onerror = () => setStatus('reconnecting')
    next.addEventListener('connected', () => setStatus('live'))
    for (const evt of STREAM_EVENTS) {
      next.addEventListener(evt, handleEvent)
    }
  }

  const onPageHide = () => closeSource()
  const onPageShow = (event: PageTransitionEvent) => {
    if (event.persisted) connect()
  }

  window.addEventListener('pagehide', onPageHide)
  window.addEventListener('beforeunload', onPageHide)
  window.addEventListener('pageshow', onPageShow)

  connect()

  return () => {
    disposed = true
    window.removeEventListener('pagehide', onPageHide)
    window.removeEventListener('beforeunload', onPageHide)
    window.removeEventListener('pageshow', onPageShow)
    closeSource()
  }
}
