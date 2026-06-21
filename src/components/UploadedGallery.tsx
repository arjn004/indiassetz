import { useEffect, useMemo } from 'react'
import type { UploadFile } from '../types'
import { formatBytes, getFileKind } from '../utils/format'
import './uploadedGallery.css'

interface UploadedGalleryProps {
  /** Successfully uploaded files (real API uploads and simulated large ones). */
  files: UploadFile[]
  onDownload: (id: string) => void
}

/**
 * Shows files that have finished uploading. Real uploads are previewed/opened
 * from their hosted API url; simulated large uploads are previewed from a local
 * object URL created from the in-browser File.
 */
export function UploadedGallery({ files, onDownload }: UploadedGalleryProps) {
  if (files.length === 0) return null

  return (
    <section className="gallery" aria-label="Uploaded files">
      <header className="gallery__header">
        <h2 className="gallery__title">Uploaded files</h2>
        <span className="gallery__count">{files.length} uploaded</span>
      </header>

      <ul className="gallery__grid">
        {files.map((item) => (
          <li key={item.id} className="gallery__item">
            <div className="gallery__preview">
              <Thumbnail item={item} />
            </div>

            <div className="gallery__info">
              <span className="gallery__name" title={item.name}>
                {item.name}
              </span>
              <span className="gallery__size">
                {formatBytes(item.size)}
                {item.simulated && ' · simulated'}
              </span>
            </div>

            <div className="gallery__actions">
              <button
                type="button"
                className="gallery__btn gallery__btn--primary"
                onClick={() => onDownload(item.id)}
              >
                Download
              </button>
              {item.url && (
                <a
                  className="gallery__btn"
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Open
                </a>
              )}
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** Renders an image preview (api url or local object URL) or a file-kind badge. */
function Thumbnail({ item }: { item: UploadFile }) {
  const isImage = item.type.startsWith('image/')

  // For simulated (local) images, create an object URL to preview the File.
  const objectUrl = useMemo(() => {
    if (item.url || !isImage) return null
    return URL.createObjectURL(item.file)
  }, [item.url, item.file, isImage])

  // Release the object URL when it changes or the component unmounts.
  useEffect(() => {
    if (!objectUrl) return
    return () => URL.revokeObjectURL(objectUrl)
  }, [objectUrl])

  const src = item.url ?? objectUrl

  if (isImage && src) {
    return (
      <img
        src={src}
        alt={item.name}
        loading="lazy"
        className="gallery__thumb"
      />
    )
  }

  return (
    <span className="gallery__kind" aria-hidden="true">
      {getFileKind(item.file)}
    </span>
  )
}
