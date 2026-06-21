/**
 * Helpers for downloading uploaded files.
 *
 * Real uploads are fetched from their hosted API URL; simulated (large) uploads
 * never left the browser, so they're saved straight from the in-memory File.
 */

/** Download a remote file (served by the mock API) with its original name. */
export async function downloadFromUrl(
  url: string,
  filename: string,
): Promise<void> {
  try {
    const response = await fetch(url)
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    const blob = await response.blob()
    const objectUrl = URL.createObjectURL(blob)
    triggerAnchorDownload(objectUrl, filename)
    URL.revokeObjectURL(objectUrl)
  } catch {
    window.open(url, '_blank', 'noopener,noreferrer')
  }
}

/** Download a local File object (used for simulated large uploads). */
export function downloadLocalFile(file: File, filename: string): void {
  const objectUrl = URL.createObjectURL(file)
  triggerAnchorDownload(objectUrl, filename)
  // Defer revocation so the download has time to start in all browsers.
  setTimeout(() => URL.revokeObjectURL(objectUrl), 1500)
}

function triggerAnchorDownload(href: string, filename: string): void {
  const anchor = document.createElement('a')
  anchor.href = href
  anchor.download = filename
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
}
