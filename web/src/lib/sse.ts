export type StreamStatus = 'connecting' | 'live' | 'reconnecting'

const STREAM_EVENTS = ['poll_complete', 'cluster_updated', 'dispatch_updated'] as const

export function subscribeTelemetryStream(
  onUpdate: () => void,
  onStatus?: (status: StreamStatus) => void,
): () => void {
  const source = new EventSource('/api/events')
  const setStatus = (status: StreamStatus) => {
    onStatus?.(status)
    window.dispatchEvent(new CustomEvent<StreamStatus>('celerum:stream-status', { detail: status }))
  }

  const handleEvent = () => {
    setStatus('live')
    onUpdate()
  }

  setStatus('connecting')
  source.onopen = () => setStatus('live')
  source.onerror = () => setStatus('reconnecting')
  source.addEventListener('connected', () => setStatus('live'))
  for (const evt of STREAM_EVENTS) {
    source.addEventListener(evt, handleEvent)
  }

  return () => {
    source.close()
  }
}
