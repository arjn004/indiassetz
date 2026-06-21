import type { UploadFile, UploadStatus } from '../types'
import { formatBytes, getFileKind } from '../utils/format'
import './fileCard.css'

interface FileCardProps {
  item: UploadFile
  onCancel: (id: string) => void
  onRetry: (id: string) => void
  onRemove: (id: string) => void
  onDownload: (id: string) => void
}

const STATUS_LABEL: Record<UploadStatus, string> = {
  queued: 'Queued',
  uploading: 'Uploading…',
  success: 'Success',
  error: 'Failed',
  canceled: 'Canceled',
}

export function FileCard({
  item,
  onCancel,
  onRetry,
  onRemove,
  onDownload,
}: FileCardProps) {
  const { id, name, size, status, progress, error } = item
  const isActive = status === 'uploading' || status === 'queued'

  return (
    <li className={`file-card file-card--${status}`}>
      <div className="file-card__icon" aria-hidden="true">
        {getFileKind(item.file)}
      </div>

      <div className="file-card__body">
        <div className="file-card__head">
          <span className="file-card__name" title={name}>
            {name}
          </span>
          <span className={`file-card__badge file-card__badge--${status}`}>
            {STATUS_LABEL[status]}
          </span>
        </div>

        <div className="file-card__meta">
          <span>{formatBytes(size)}</span>
          {status === 'uploading' && <span>{progress}%</span>}
          {status === 'success' && item.simulated && (
            <span
              className="file-card__tag"
              title="Simulated upload (Firebase not configured)"
            >
              simulated
            </span>
          )}
          {status === 'error' && error && (
            <span className="file-card__error">{error}</span>
          )}
        </div>

        <div
          className="file-card__progress"
          role="progressbar"
          aria-valuenow={progress}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className="file-card__progress-bar"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      <div className="file-card__actions">
        {isActive && (
          <button
            type="button"
            className="file-card__btn"
            onClick={() => onCancel(id)}
          >
            Cancel
          </button>
        )}
        {(status === 'error' || status === 'canceled') && (
          <button
            type="button"
            className="file-card__btn file-card__btn--primary"
            onClick={() => onRetry(id)}
          >
            Retry
          </button>
        )}
        {status === 'success' && (
          <button
            type="button"
            className="file-card__btn file-card__btn--primary"
            onClick={() => onDownload(id)}
          >
            Download
          </button>
        )}
        {!isActive && (
          <button
            type="button"
            className="file-card__btn file-card__btn--icon"
            aria-label={`Remove ${name}`}
            onClick={() => onRemove(id)}
          >
            ×
          </button>
        )}
      </div>
    </li>
  )
}
