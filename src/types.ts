export type UploadStatus =
  | 'queued'
  | 'uploading'
  | 'success'
  | 'error'
  | 'canceled'

export interface UploadFile {
  /** Stable unique id used as React key and for lookups. */
  id: string
  /** The original browser File object. */
  file: File
  name: string
  size: number
  type: string
  status: UploadStatus
  /** Upload progress as a whole-number percentage (0–100). */
  progress: number
  /** Human readable error message, present only when status === 'error'. */
  error?: string
  /** Public URL returned by the API, present only when status === 'success'. */
  url?: string
  /** True when the upload was simulated (large file) rather than sent to the API. */
  simulated?: boolean
}
