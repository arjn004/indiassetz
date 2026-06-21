# File Uploader App

A responsive **File Uploader** web app built with **React 19 + TypeScript + Vite**.
It supports uploading **multiple files of any size** in **parallel**, shows
**live per-file progress**, and surfaces **success / error toast notifications**
gracefully.

Files are uploaded to **Firebase Storage** using a **resumable upload**, so:

- files of **any size** (e.g. > 50 MB) really upload to the server,
- progress comes from **genuine byte-level upload events**,
- uploads can be **cancelled** mid-way,
- and each file gets a **permanent public download URL**.

Uploaded files appear in a gallery with **image preview, Download, and Open**
(served straight from Firebase). No backend code lives in this repo — Firebase is
the storage backend, configured via environment variables.

> If Firebase isn't configured, the app automatically falls back to a **local
> simulated upload** (chunked, with progress + cancel) so it still runs out of
> the box. A `simulated` tag is shown on such files.

## Features

### Core requirements

- **Upload multiple files at once** — no limit on count; any file size.
- **Independent, parallel uploads** — each file uploads on its own, starting
  immediately after selection.
- **Real cloud storage** — files are uploaded to Firebase Storage and served back
  from a permanent public URL.
- **Per-file status** — `Queued`, `Uploading…`, `Success`, `Failed`, `Canceled`.
- **Uploaded files gallery** — image previews loaded from the file URL, plus
  **Download** and **Open** actions.
- **Download** — saves the file with its original name.
- **Toast notifications** (custom, dependency-free):
  - Success: `File abc.pdf uploaded successfully!`
  - Error: `Failed to upload image.png — Network Error` (with the specific error).
- **Clean, responsive UI** with light/dark mode (follows system preference).

### Bonus features (all implemented)

- **Progress bar per file (0–100%)** driven by real upload progress events.
- **Resumable / chunked upload** — Firebase's resumable protocol chunks large
  files automatically (the fallback simulation also uploads in chunks).
- **Cancel upload mid-way** via `AbortController` → `uploadTask.cancel()` (plus
  **Retry** for failed/canceled files).
- **Drag & drop area** with keyboard accessibility, alongside click-to-browse.

## Tech stack

- React 19 (hooks: `useState`, `useEffect`, `useCallback`, `useMemo`, `useRef`, `useId`, `useContext`)
- TypeScript (strict)
- Vite
- Firebase Storage (`firebase` JS SDK)
- Plain CSS with design tokens (no UI framework needed)

## Getting started

```bash
# 1. Install dependencies
npm install

# 2. (Recommended) Configure Firebase — see "Firebase setup" below
cp .env.example .env   # then fill in your values

# 3. Start the dev server
npm run dev

# 4. Open the printed URL (e.g. http://localhost:5173)
```

### Other scripts

```bash
npm run build     # type-check (tsc -b) + production build
npm run preview   # preview the production build locally
npm run lint      # run ESLint
```

## Firebase setup

This enables real uploads of any size. It takes ~5 minutes and the free **Spark**
plan is enough.

1. Go to the [Firebase Console](https://console.firebase.google.com/) and click
   **Add project** (give it any name, you can disable Analytics).
2. In the left sidebar open **Build → Storage**, then click **Get started**.
   Accept the default rules prompt and pick a location.
3. Make uploads/downloads work from the browser for this demo. Open the
   **Rules** tab in Storage and publish:

   ```
   rules_version = '2';
   service firebase.storage {
     match /b/{bucket}/o {
       match /{allPaths=**} {
         allow read, write: if true;   // demo only — open access
       }
     }
   }
   ```

   > ⚠️ These rules allow anyone to read/write. They're fine for an assignment
   > demo; tighten them (e.g. require auth) for anything real.

4. Get your web config: **Project settings (gear icon) → General →** scroll to
   **Your apps →** click the web icon **`</>`** to register a web app. Copy the
   values from the `firebaseConfig` object.
5. Create a `.env` file (copy `.env.example`) and fill it in:

   ```
   VITE_FIREBASE_API_KEY=...
   VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
   VITE_FIREBASE_PROJECT_ID=your-project
   VITE_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
   VITE_FIREBASE_MESSAGING_SENDER_ID=...
   VITE_FIREBASE_APP_ID=...
   ```

6. Restart `npm run dev`. Uploads now go to Firebase Storage.

If you also want to download cross-origin files via the in-app **Download**
button (blob download) without a CORS error, set a CORS rule on the bucket once
using `gsutil`:

```bash
echo '[{"origin":["*"],"method":["GET"],"maxAgeSeconds":3600}]' > cors.json
gsutil cors set cors.json gs://your-project.appspot.com
```

(If you skip this, Download still works — it falls back to opening the file URL
in a new tab.)

## Architecture / approach

The app is organized into small, focused units with a clear separation between
**state/logic** and **presentation**.

```
src/
├─ types.ts                     # Shared domain types (UploadFile, UploadStatus)
├─ services/
│  ├─ firebase.ts               # Firebase init from env; isFirebaseConfigured flag
│  └─ uploadService.ts          # Firebase resumable upload (any size) + simulation fallback
├─ hooks/
│  ├─ useFileUpload.ts          # Owns upload state; add / cancel / retry / remove / download
│  └─ useToast.ts               # Typed accessor for the toast context
├─ context/
│  ├─ toastContext.ts           # Toast context + types
│  └─ ToastProvider.tsx         # Toast state, auto-dismiss timers, renders container
├─ components/
│  ├─ Dropzone.tsx              # Drag & drop + click-to-browse, accessible
│  ├─ FileCard.tsx              # One file: icon, name, status badge, progress, actions
│  ├─ FileList.tsx              # List + summary stats + "clear finished"
│  ├─ UploadedGallery.tsx       # Uploaded files: preview + download/open
│  └─ Toast/ToastContainer.tsx  # Renders stacked toasts
├─ utils/
│  ├─ format.ts                 # formatBytes, createId, getFileKind helpers
│  └─ download.ts               # Save a remote (or local) file with its name
├─ App.tsx                      # Composition root
└─ main.tsx                     # Entry; wraps App in <ToastProvider>
```

Key design decisions:

- **Storage is isolated** behind `uploadService.ts`, which communicates only
  through an `onProgress` callback, an `AbortSignal`, and a returned
  `UploadResult`. Swapping Firebase for S3 / your own backend means changing only
  this file (and `firebase.ts`).
- **Resumable upload** (`uploadBytesResumable`) is used because it handles large
  files, exposes true progress (`bytesTransferred / totalBytes`), and supports
  `cancel()` — wired to an `AbortSignal`.
- **Graceful fallback** — when Firebase env vars are absent, uploads are
  simulated locally so the project runs without any setup.
- **`useFileUpload` is the single source of truth** for upload state. It keeps a
  `Map<id, AbortController>` so any individual upload can be cancelled, and guards
  against state updates after unmount.
- **Uploaded gallery is derived state** — just `files` filtered by
  `status === 'success'`, so there's no duplicated source of truth.
- **Custom, reusable toast system** via React Context — typed `success` / `error`
  / `info` helpers, auto-dismiss, and manual dismiss, with no third-party deps.
- **Typed errors** (`UploadFailedError`, `UploadCanceledError`) let the hook
  distinguish a real failure (show error toast) from a user cancel (no toast).

## Notes

- The storage folder and error messages are configurable at the top of
  `src/services/uploadService.ts`.
- `.env` is gitignored; only `.env.example` is committed. (Firebase web config
  values are not secrets — they're shipped to the client by design — but keeping
  them out of git is good hygiene.)
