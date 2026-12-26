// Keep the current tab and its unsaved drafts intact. Never forward the trip hash.
export function editionUrl(configured: string | undefined, current: URL, target: 'Lite' | 'Cinematic') {
  const value = configured?.trim()
  if (value) {
    if (!URL.canParse(value)) return
    const url = new URL(value)
    if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password) return
    return url.href
  }
  if (!['localhost', '127.0.0.1', '[::1]'].includes(current.hostname)) return
  const dev = current.port === '5173' || current.port === '5174'
  const port = (dev ? 5173 : 4173) + (target === 'Lite' ? 1 : 0)
  if (String(port) === current.port) return
  const local = new URL('/', current)
  local.port = String(port)
  return local.href
}
