import { formatFileSize } from './format';

export interface FileValidationOptions {
  acceptedExtensions: string[];
  acceptedMimeTypes?: string[];
  maxFileSizeBytes: number;
  allowMultiple: boolean;
  existingCount?: number;
}

export interface FileValidationResult {
  validFiles: File[];
  errors: string[];
}

function getExtension(fileName: string): string {
  const dotIndex = fileName.lastIndexOf('.');
  if (dotIndex === -1) return '';
  return fileName.slice(dotIndex).toLowerCase();
}

export function validateSelectedFiles(
  incoming: FileList | File[],
  options: FileValidationOptions
): FileValidationResult {
  const files = Array.from(incoming);
  const validFiles: File[] = [];
  const errors: string[] = [];

  if (files.length === 0) {
    return { validFiles, errors };
  }

  const normalizedExts = options.acceptedExtensions.map((ext) => ext.toLowerCase());
  const normalizedMimes = (options.acceptedMimeTypes ?? []).map((mime) => mime.toLowerCase());

  if (!options.allowMultiple && files.length > 1) {
    errors.push(
      'This tool accepts one file at a time. Only the first valid file will be considered.'
    );
  }

  const candidates = options.allowMultiple ? files : [files[0]];

  for (const file of candidates) {
    if (!(file instanceof File)) {
      errors.push('One of the selected items is not a valid browser File object.');
      continue;
    }

    const ext = getExtension(file.name);
    const mime = (file.type || '').toLowerCase();

    const extMatches = normalizedExts.includes(ext);
    const mimeMatches =
      normalizedMimes.length === 0 || mime === '' || normalizedMimes.includes(mime);

    if (!extMatches || !mimeMatches) {
      errors.push(
        `"${file.name}" is not a supported format. Accepted: ${normalizedExts.join(', ')}.`
      );
      continue;
    }

    if (typeof file.size !== 'number' || Number.isNaN(file.size) || file.size === 0) {
      errors.push(
        `"${file.name}" is empty (0 B) and cannot be processed. If this file is stored in cloud sync (e.g. OneDrive), make sure it is downloaded locally first.`
      );
      continue;
    }

    if (file.size > options.maxFileSizeBytes) {
      errors.push(
        `"${file.name}" (${formatFileSize(file.size)}) exceeds the ${formatFileSize(
          options.maxFileSizeBytes
        )} limit.`
      );
      continue;
    }

    validFiles.push(file);
  }

  return { validFiles, errors };
}
