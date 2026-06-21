/**
 * File upload service.
 *
 * Primary path: uploads to **Firebase Storage** using a resumable upload, which
 * supports files of any size, reports true progress, can be cancelled, and
 * returns a permanent public download URL. This is configured via `.env`
 * (see `.env.example`); no backend lives in this repo.
 *
 * Fallback path: if Firebase isn't configured, uploads are *simulated* locally
 * (chunked, with progress + cancel) so the app still runs out of the box.
 */
import {
  ref,
  uploadBytesResumable,
  getDownloadURL,
} from 'firebase/storage'
import type { StorageError } from 'firebase/storage'
import { storage, isFirebaseConfigured } from './firebase'

/** Folder in the storage bucket where uploads are placed. */
const STORAGE_FOLDER = 'uploads'

/** Simulated (fallback) chunk size and pacing. */
const CHUNK_SIZE = 1024 * 1024
const MAX_SIM_STEPS = 40
const MIN_STEP_MS = 60
const MAX_STEP_MS = 170

/** Shape of a successful upload result. */
export interface UploadResult {
  originalname: string
  filename: string
  /** Public download URL (Firebase) or empty string for a simulated upload. */
  location: string
  /** True when the upload was simulated rather than sent to Firebase. */
  simulated: boolean
}

/** Thrown when an upload is cancelled by the user. */
export class UploadCanceledError extends Error {
  constructor() {
    super('Upload canceled')
    this.name = 'UploadCanceledError'
  }
}

/** Thrown when the upload fails. Carries a user-facing message. */
export class UploadFailedError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'UploadFailedError'
  }
}

export interface UploadOptions {
  /** Called with the new whole-number progress (0–100) as the upload advances. */
  onProgress?: (progress: number) => void
  /** Abort signal used to cancel the in-flight upload. */
  signal?: AbortSignal
}

/**
 * Upload a single file. Uses Firebase Storage when configured, otherwise a
 * local simulation.
 *
 * Resolves with an {@link UploadResult}. Rejects with {@link UploadCanceledError}
 * if aborted, or {@link UploadFailedError} on failure.
 */
export function uploadFile(
  file: File,
  options: UploadOptions = {},
): Promise<UploadResult> {
  if (isFirebaseConfigured && storage) {
    return firebaseUpload(file, options)
  }
  return simulateUpload(file, options)
}

/** Resumable upload to Firebase Storage: true progress, cancel, public URL. */
function firebaseUpload(
  file: File,
  { onProgress, signal }: UploadOptions,
): Promise<UploadResult> {
  return new Promise<UploadResult>((resolve, reject) => {
    if (signal?.aborted) {
      reject(new UploadCanceledError())
      return
    }

    // Unique path avoids collisions when uploading files with the same name.
    const safeName = file.name.replace(/[^\w.-]+/g, '_')
    const path = `${STORAGE_FOLDER}/${Date.now()}-${createId()}-${safeName}`
    const storageRef = ref(storage!, path)
    const task = uploadBytesResumable(storageRef, file, {
      contentType: file.type || 'application/octet-stream',
    })

    const onAbort = () => task.cancel()
    const cleanup = () => signal?.removeEventListener('abort', onAbort)
    signal?.addEventListener('abort', onAbort, { once: true })

    task.on(
      'state_changed',
      (snapshot) => {
        const progress = Math.round(
          (snapshot.bytesTransferred / snapshot.totalBytes) * 100,
        )
        onProgress?.(progress)
      },
      (error: StorageError) => {
        cleanup()
        if (error.code === 'storage/canceled') {
          reject(new UploadCanceledError())
        } else {
          reject(new UploadFailedError(mapStorageError(error)))
        }
      },
      async () => {
        cleanup()
        try {
          const url = await getDownloadURL(task.snapshot.ref)
          onProgress?.(100)
          resolve({
            originalname: file.name,
            filename: path,
            location: url,
            simulated: false,
          })
        } catch {
          reject(new UploadFailedError('Could not retrieve download URL'))
        }
      },
    )
  })
}

/** Translate Firebase storage error codes into user-friendly messages. */
function mapStorageError(error: StorageError): string {
  switch (error.code) {
    case 'storage/unauthorized':
      return 'Permission denied — check Storage security rules'
    case 'storage/quota-exceeded':
      return 'Storage quota exceeded'
    case 'storage/retry-limit-exceeded':
      return 'Network Error — retry limit exceeded'
    case 'storage/unauthenticated':
      return 'Not authenticated'
    default:
      return error.message || 'Upload failed'
  }
}

/** Simulated chunked upload used when Firebase isn't configured. */
async function simulateUpload(
  file: File,
  { onProgress, signal }: UploadOptions,
): Promise<UploadResult> {
  if (signal?.aborted) throw new UploadCanceledError()

  const totalChunks = Math.max(1, Math.ceil(file.size / CHUNK_SIZE))
  const steps = Math.min(totalChunks, MAX_SIM_STEPS)

  for (let step = 0; step < steps; step++) {
    await delay(randomBetween(MIN_STEP_MS, MAX_STEP_MS), signal)
    onProgress?.(Math.round(((step + 1) / steps) * 100))
  }

  onProgress?.(100)
  return {
    originalname: file.name,
    filename: file.name,
    location: '',
    simulated: true,
  }
}

function randomBetween(min: number, max: number): number {
  return Math.random() * (max - min) + min
}

function delay(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new UploadCanceledError())
      return
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort)
      resolve()
    }, ms)
    const onAbort = () => {
      clearTimeout(timer)
      reject(new UploadCanceledError())
    }
    signal?.addEventListener('abort', onAbort, { once: true })
  })
}

function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID().slice(0, 8)
  }
  return Math.random().toString(36).slice(2, 10)
}
