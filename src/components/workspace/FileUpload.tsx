import { useEffect, useRef, useState, type DragEvent } from 'react';
import { ArrowDown, ArrowUp, FileText, Trash2, UploadCloud, X } from 'lucide-react';
import { Alert } from '../ui/Alert';
import { Button } from '../ui/Button';
import { validateSelectedFiles } from '../../utils/fileValidation';
import { formatFileSize } from '../../utils/format';

export interface SelectedBrowserFile {
  id: string;
  file: File;
  previewUrl?: string;
  dimensions?: { width: number; height: number };
}

interface FileUploadProps {
  acceptedExtensions: string[];
  acceptedMimeTypes: string[];
  acceptAttribute: string;
  formatLabel: string;
  allowMultiple: boolean;
  allowReorder?: boolean;
  showImagePreviews?: boolean;
  maxFileSizeMB: number;
  files: SelectedBrowserFile[];
  onFilesChange: (files: SelectedBrowserFile[]) => void;
}

function readImageMetadata(
  file: File
): Promise<{ previewUrl: string; dimensions: { width: number; height: number } }> {
  return new Promise((resolve, reject) => {
    const previewUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      resolve({
        previewUrl,
        dimensions: { width: img.naturalWidth, height: img.naturalHeight },
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(previewUrl);
      reject(new Error(`"${file.name}" could not be decoded as a valid image.`));
    };
    img.src = previewUrl;
  });
}

export function revokeFilePreviews(files: SelectedBrowserFile[]): void {
  for (const item of files) {
    if (item.previewUrl) {
      URL.revokeObjectURL(item.previewUrl);
    }
  }
}

export function FileUpload({
  acceptedExtensions,
  acceptedMimeTypes,
  acceptAttribute,
  formatLabel,
  allowMultiple,
  allowReorder = false,
  showImagePreviews = false,
  maxFileSizeMB,
  files,
  onFilesChange,
}: FileUploadProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const filesRef = useRef<SelectedBrowserFile[]>(files);
  filesRef.current = files;

  const [isDragging, setIsDragging] = useState(false);
  const [isReading, setIsReading] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);

  // Revoke any active object URLs on unmount
  useEffect(() => {
    return () => {
      revokeFilePreviews(filesRef.current);
    };
  }, []);

  const maxFileSizeBytes = maxFileSizeMB * 1024 * 1024;

  const handleIncomingFiles = async (incoming: FileList | File[] | null) => {
    const fileArray = incoming ? Array.from(incoming) : [];

    // Always reset the file input immediately after snapshotting File objects
    // so re-selecting the same filename after fixing it on disk still fires onChange.
    if (inputRef.current) {
      inputRef.current.value = '';
    }

    if (fileArray.length === 0) return;

    setErrors([]);
    const result = validateSelectedFiles(fileArray, {
      acceptedExtensions,
      acceptedMimeTypes,
      maxFileSizeBytes,
      allowMultiple,
      existingCount: files.length,
    });

    const nextErrors = [...result.errors];

    if (result.validFiles.length === 0) {
      setErrors(nextErrors);
      return;
    }

    setIsReading(true);
    try {
      const wrapped: SelectedBrowserFile[] = [];

      for (let idx = 0; idx < result.validFiles.length; idx++) {
        const file = result.validFiles[idx];
        const id = `${file.name}-${file.size}-${file.lastModified}-${Date.now()}-${idx}`;

        if (showImagePreviews) {
          try {
            const meta = await readImageMetadata(file);
            wrapped.push({
              id,
              file,
              previewUrl: meta.previewUrl,
              dimensions: meta.dimensions,
            });
          } catch (err) {
            nextErrors.push(
              err instanceof Error ? err.message : `"${file.name}" is not a valid image.`
            );
          }
        } else {
          const headBuffer = await file.slice(0, 64).arrayBuffer();
          if (headBuffer.byteLength === 0) {
            nextErrors.push(
              `"${file.name}" could not be read (0 bytes returned by browser).`
            );
            continue;
          }
          wrapped.push({ id, file });
        }
      }

      if (nextErrors.length > 0) {
        setErrors(nextErrors);
      }

      if (wrapped.length > 0) {
        if (allowMultiple) {
          onFilesChange([...files, ...wrapped]);
        } else {
          revokeFilePreviews(files);
          onFilesChange([wrapped[0]]);
        }
      }
    } catch {
      setErrors(['Could not read one or more selected files in the browser.']);
    } finally {
      setIsReading(false);
    }
  };

  const handleDragEnter = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.currentTarget.contains(e.relatedTarget as Node)) return;
    setIsDragging(false);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      void handleIncomingFiles(e.dataTransfer.files);
      return;
    }

    // Fallback to DataTransferItemList when browser provides items instead of files
    if (e.dataTransfer.items && e.dataTransfer.items.length > 0) {
      const extracted: File[] = [];
      for (let i = 0; i < e.dataTransfer.items.length; i++) {
        const item = e.dataTransfer.items[i];
        if (item.kind === 'file') {
          const f = item.getAsFile();
          if (f) extracted.push(f);
        }
      }
      if (extracted.length > 0) {
        void handleIncomingFiles(extracted);
      }
    }
  };

  const removeFile = (id: string) => {
    const target = files.find((item) => item.id === id);
    if (target?.previewUrl) {
      URL.revokeObjectURL(target.previewUrl);
    }
    onFilesChange(files.filter((item) => item.id !== id));
  };

  const moveFile = (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= files.length) return;
    const next = [...files];
    const [moved] = next.splice(index, 1);
    next.splice(targetIndex, 0, moved);
    onFilesChange(next);
  };

  const clearAll = () => {
    revokeFilePreviews(files);
    onFilesChange([]);
    setErrors([]);
  };

  return (
    <div className="space-y-5">
      {/* Dropzone */}
      <div
        onDragEnter={handleDragEnter}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`relative rounded-2xl border-2 border-dashed p-8 text-center transition-colors sm:p-10 ${
          isDragging
            ? 'border-blue-600 bg-blue-50/70'
            : 'border-slate-300 bg-slate-50/60 hover:border-blue-400 hover:bg-slate-50'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept={acceptAttribute}
          multiple={allowMultiple}
          onChange={(e) => void handleIncomingFiles(e.target.files)}
          className="sr-only"
          aria-label="Choose files to load in browser"
        />

        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
          <UploadCloud className="h-6 w-6" aria-hidden="true" />
        </div>

        <h2 className="mt-4 font-display text-base font-semibold text-slate-900 sm:text-lg">
          {isDragging
            ? 'Drop your files here'
            : allowMultiple
              ? 'Drag and drop your files here'
              : 'Drag and drop your file here'}
        </h2>

        <p className="mt-1.5 text-sm text-slate-600">
          or select {allowMultiple ? 'files' : 'a file'} from your device
        </p>

        <div className="mt-5">
          <Button
            type="button"
            variant="outline"
            isLoading={isReading}
            onClick={() => inputRef.current?.click()}
          >
            Browse Files
          </Button>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-slate-500">
          <span>Accepted: {formatLabel}</span>
          <span aria-hidden="true">•</span>
          <span>Max size: {maxFileSizeMB} MB per file</span>
          <span aria-hidden="true">•</span>
          <span>{allowMultiple ? 'Multiple files supported' : 'Single file'}</span>
        </div>
      </div>

      {/* Validation Errors */}
      {errors.length > 0 && (
        <Alert
          variant="error"
          title="File validation issue"
          onDismiss={() => setErrors([])}
        >
          <ul className="list-disc space-y-1 pl-4">
            {errors.map((err) => (
              <li key={err}>{err}</li>
            ))}
          </ul>
        </Alert>
      )}

      {/* Selected File List */}
      {files.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
            <p className="text-sm font-semibold text-slate-900">
              Selected {files.length === 1 ? 'file' : `files (${files.length})`}
            </p>
            <button
              type="button"
              onClick={clearAll}
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium text-slate-600 transition hover:bg-slate-100 hover:text-rose-600"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              Clear all
            </button>
          </div>

          <ul className="divide-y divide-slate-100">
            {files.map(({ id, file, previewUrl, dimensions }, index) => (
              <li
                key={id}
                className="flex items-center justify-between gap-4 px-5 py-3.5"
              >
                <div className="flex min-w-0 items-center gap-3">
                  {previewUrl ? (
                    <img
                      src={previewUrl}
                      alt={file.name}
                      className="h-12 w-12 shrink-0 rounded-xl border border-slate-200 bg-slate-50 object-cover"
                    />
                  ) : (
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                      <FileText className="h-4 w-4" aria-hidden="true" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-900">
                      {file.name}
                    </p>
                    <p className="text-xs text-slate-500">
                      {formatFileSize(file.size)}
                      {dimensions ? ` • ${dimensions.width} × ${dimensions.height} px` : ''}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  {allowReorder && files.length > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={() => moveFile(index, -1)}
                        disabled={index === 0}
                        aria-label={`Move ${file.name} up`}
                        title="Move up"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-30"
                      >
                        <ArrowUp className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveFile(index, 1)}
                        disabled={index === files.length - 1}
                        aria-label={`Move ${file.name} down`}
                        title="Move down"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-30"
                      >
                        <ArrowDown className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => removeFile(id)}
                    aria-label={`Remove ${file.name}`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-rose-600"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
