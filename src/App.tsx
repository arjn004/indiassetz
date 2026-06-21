import { useMemo } from 'react'
import { useFileUpload } from './hooks/useFileUpload'
import { Dropzone } from './components/Dropzone'
import { FileList } from './components/FileList'
import { UploadedGallery } from './components/UploadedGallery'
import './App.css'

function App() {
  const {
    files,
    addFiles,
    cancelUpload,
    retryUpload,
    removeFile,
    download,
    clearCompleted,
  } = useFileUpload()

  // Files that finished uploading (real API uploads + simulated large ones).
  const uploadedFiles = useMemo(
    () => files.filter((f) => f.status === 'success'),
    [files],
  )

  return (
    <main className="app">
      <header className="app__header">
        <h1 className="app__title">File Uploader</h1>
        <p className="app__subtitle">
          Upload multiple files of any size in parallel with live progress,
          cancel &amp; retry. Files are uploaded to Firebase Storage and served
          back for preview &amp; download.
        </p>
      </header>

      <Dropzone onFiles={addFiles} />

      <FileList
        files={files}
        onCancel={cancelUpload}
        onRetry={retryUpload}
        onRemove={removeFile}
        onDownload={download}
        onClearCompleted={clearCompleted}
      />

      <UploadedGallery files={uploadedFiles} onDownload={download} />

      <footer className="app__footer">
        Built with React + TypeScript · uploads to Firebase Storage
      </footer>
    </main>
  )
}

export default App
