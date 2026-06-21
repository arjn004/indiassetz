import { useMemo } from 'react'
import type { UploadFile } from '../types'
import { FileCard } from './FileCard'
import './fileList.css'

interface FileListProps {
  files: UploadFile[]
  onCancel: (id: string) => void
  onRetry: (id: string) => void
  onRemove: (id: string) => void
  onDownload: (id: string) => void
  onClearCompleted: () => void
}

export function FileList({
  files,
  onCancel,
  onRetry,
  onRemove,
  onDownload,
  onClearCompleted,
}: FileListProps) {
  const stats = useMemo(() => {
    return files.reduce(
      (acc, f) => {
        if (f.status === 'uploading' || f.status === 'queued') acc.active += 1
        if (f.status === 'success') acc.success += 1
        if (f.status === 'error') acc.error += 1
        return acc
      },
      { active: 0, success: 0, error: 0 },
    )
  }, [files])

  if (files.length === 0) {
    return (
      <div className="file-list__empty">
        <p>No files yet. Add some to get started.</p>
      </div>
    )
  }

  const hasCompleted = files.some(
    (f) =>
      f.status === 'success' ||
      f.status === 'error' ||
      f.status === 'canceled',
  )

  return (
    <section className="file-list" aria-label="Uploads">
      <header className="file-list__header">
        <div className="file-list__stats">
          <span>{files.length} total</span>
          {stats.active > 0 && (
            <span className="file-list__stat file-list__stat--active">
              {stats.active} uploading
            </span>
          )}
          {stats.success > 0 && (
            <span className="file-list__stat file-list__stat--success">
              {stats.success} done
            </span>
          )}
          {stats.error > 0 && (
            <span className="file-list__stat file-list__stat--error">
              {stats.error} failed
            </span>
          )}
        </div>
        {hasCompleted && (
          <button
            type="button"
            className="file-list__clear"
            onClick={onClearCompleted}
          >
            Clear finished
          </button>
        )}
      </header>

      <ul className="file-list__items">
        {files.map((item) => (
          <FileCard
            key={item.id}
            item={item}
            onCancel={onCancel}
            onRetry={onRetry}
            onRemove={onRemove}
            onDownload={onDownload}
          />
        ))}
      </ul>
    </section>
  )
}
