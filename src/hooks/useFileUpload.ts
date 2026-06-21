import { useCallback, useEffect, useRef, useState } from 'react'
import type { UploadFile } from '../types'
import { createId } from '../utils/format'
import {
  uploadFile,
  UploadCanceledError,
  UploadFailedError,
} from '../services/uploadService'
import { downloadFromUrl, downloadLocalFile } from '../utils/download'
import { useToast } from './useToast'

/**
 * Manages the lifecycle of a set of file uploads.
 *
 * Each selected file gets its own entry and is uploaded independently and in
 * parallel. The hook owns the upload state, drives the simulated upload
 * service, fires success/error toasts, and exposes actions to add, cancel,
 * retry, and remove files.
 */
export function useFileUpload() {
  const [files, setFiles] = useState<UploadFile[]>([])
  const toast = useToast()

  // One AbortController per in-flight upload, keyed by file id.
  const controllers = useRef<Map<string, AbortController>>(new Map())
  // Avoid setting state after the component using this hook unmounts.
  const isMounted = useRef(true)

  useEffect(() => {
    isMounted.current = true
    const activeControllers = controllers.current
    return () => {
      isMounted.current = false
      activeControllers.forEach((controller) => controller.abort())
      activeControllers.clear()
    }
  }, [])

  const updateFile = useCallback(
    (id: string, patch: Partial<UploadFile>) => {
      if (!isMounted.current) return
      setFiles((prev) =>
        prev.map((f) => (f.id === id ? { ...f, ...patch } : f)),
      )
    },
    [],
  )

  /** Kick off (or restart) the simulated upload for a single file entry. */
  const startUpload = useCallback(
    async (item: UploadFile) => {
      const controller = new AbortController()
      controllers.current.set(item.id, controller)
      updateFile(item.id, {
        status: 'uploading',
        progress: 0,
        error: undefined,
        url: undefined,
        simulated: undefined,
      })

      try {
        const result = await uploadFile(item.file, {
          signal: controller.signal,
          onProgress: (progress) => updateFile(item.id, { progress }),
        })
        updateFile(item.id, {
          status: 'success',
          progress: 100,
          url: result.location || undefined,
          simulated: result.simulated,
        })
        toast.success(`File ${item.name} uploaded successfully!`)
      } catch (err) {
        if (err instanceof UploadCanceledError) {
          updateFile(item.id, { status: 'canceled' })
        } else {
          const message =
            err instanceof UploadFailedError ? err.message : 'Unknown error'
          updateFile(item.id, { status: 'error', error: message })
          toast.error(`Failed to upload ${item.name} — ${message}`)
        }
      } finally {
        controllers.current.delete(item.id)
      }
    },
    [toast, updateFile],
  )

  /** Add newly selected files and immediately begin uploading each one. */
  const addFiles = useCallback(
    (fileList: FileList | File[]) => {
      const incoming = Array.from(fileList)
      if (incoming.length === 0) return

      const newEntries: UploadFile[] = incoming.map((file) => ({
        id: createId(),
        file,
        name: file.name,
        size: file.size,
        type: file.type,
        status: 'queued',
        progress: 0,
      }))

      setFiles((prev) => [...prev, ...newEntries])
      // Uploads run in parallel and independently of one another.
      newEntries.forEach((entry) => void startUpload(entry))
    },
    [startUpload],
  )

  const cancelUpload = useCallback((id: string) => {
    controllers.current.get(id)?.abort()
  }, [])

  const retryUpload = useCallback(
    (id: string) => {
      const item = files.find((f) => f.id === id)
      if (item) void startUpload(item)
    },
    [files, startUpload],
  )

  const removeFile = useCallback((id: string) => {
    controllers.current.get(id)?.abort()
    setFiles((prev) => prev.filter((f) => f.id !== id))
  }, [])

  const download = useCallback(
    (id: string) => {
      const item = files.find((f) => f.id === id)
      if (!item) return
      if (item.url) {
        void downloadFromUrl(item.url, item.name).catch(() =>
          toast.error(`Could not download ${item.name}`),
        )
      } else {
        // Simulated large uploads are saved straight from the local File.
        downloadLocalFile(item.file, item.name)
      }
    },
    [files, toast],
  )

  const clearCompleted = useCallback(() => {
    setFiles((prev) =>
      prev.filter(
        (f) => f.status === 'uploading' || f.status === 'queued',
      ),
    )
  }, [])

  return {
    files,
    addFiles,
    cancelUpload,
    retryUpload,
    removeFile,
    download,
    clearCompleted,
  }
}
