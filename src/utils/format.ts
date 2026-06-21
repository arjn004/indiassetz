/** Format a byte count into a human readable string (e.g. 1.5 MB). */
export function formatBytes(bytes: number, decimals = 1): string {
  if (bytes <= 0) return '0 B'
  const k = 1024
  const units = ['B', 'KB', 'MB', 'GB', 'TB']
  const i = Math.min(
    Math.floor(Math.log(bytes) / Math.log(k)),
    units.length - 1,
  )
  const value = bytes / Math.pow(k, i)
  return `${value.toFixed(i === 0 ? 0 : decimals)} ${units[i]}`
}

/** Generate a collision-resistant unique id without external dependencies. */
export function createId(): string {
  if (
    typeof crypto !== 'undefined' &&
    typeof crypto.randomUUID === 'function'
  ) {
    return crypto.randomUUID()
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

/** Map a file extension / mime type to a short label used in the file icon. */
export function getFileKind(file: File): string {
  const type = file.type
  if (type.startsWith('image/')) return 'IMG'
  if (type.startsWith('video/')) return 'VID'
  if (type.startsWith('audio/')) return 'AUD'
  if (type === 'application/pdf') return 'PDF'
  if (type.includes('zip') || type.includes('compressed')) return 'ZIP'
  const ext = file.name.split('.').pop()
  return ext ? ext.slice(0, 4).toUpperCase() : 'FILE'
}
