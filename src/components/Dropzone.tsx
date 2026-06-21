import { useCallback, useId, useRef, useState } from 'react'
import './dropzone.css'

interface DropzoneProps {
  onFiles: (files: FileList | File[]) => void
}

export function Dropzone({ onFiles }: DropzoneProps) {
  const [isDragging, setIsDragging] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const inputId = useId()

  const openFileDialog = useCallback(() => {
    inputRef.current?.click()
  }, [])

  const handleInputChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      if (event.target.files && event.target.files.length > 0) {
        onFiles(event.target.files)
      }
      // Reset so selecting the same file again still triggers a change event.
      event.target.value = ''
    },
    [onFiles],
  )

  const handleDrop = useCallback(
    (event: React.DragEvent<HTMLDivElement>) => {
      event.preventDefault()
      setIsDragging(false)
      if (event.dataTransfer.files && event.dataTransfer.files.length > 0) {
        onFiles(event.dataTransfer.files)
      }
    },
    [onFiles],
  )

  const handleDragOver = useCallback(
    (event: React.DragEvent<HTMLDivElement>) => {
      event.preventDefault()
      setIsDragging(true)
    },
    [],
  )

  const handleDragLeave = useCallback(
    (event: React.DragEvent<HTMLDivElement>) => {
      event.preventDefault()
      // Only clear when the pointer actually leaves the dropzone bounds.
      if (event.currentTarget.contains(event.relatedTarget as Node)) return
      setIsDragging(false)
    },
    [],
  )

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault()
        openFileDialog()
      }
    },
    [openFileDialog],
  )

  return (
    <div
      className={`dropzone${isDragging ? ' dropzone--active' : ''}`}
      role="button"
      tabIndex={0}
      aria-label="Upload files. Click to browse or drag and drop."
      onClick={openFileDialog}
      onKeyDown={handleKeyDown}
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
    >
      <input
        id={inputId}
        ref={inputRef}
        type="file"
        multiple
        className="dropzone__input"
        onChange={handleInputChange}
      />

      <div className="dropzone__icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="40" height="40" fill="none">
          <path
            d="M12 16V4m0 0L7 9m5-5 5 5"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      <p className="dropzone__title">
        {isDragging ? 'Drop files to upload' : 'Drag & drop files here'}
      </p>
      <p className="dropzone__hint">
        or <span className="dropzone__link">browse</span> — multiple &amp;
        large files supported
      </p>
    </div>
  )
}
