export function downloadPdfBytes(bytes: Uint8Array, filename: string): void {
  const safeName = filename.toLowerCase().endsWith('.pdf') ? filename : `${filename}.pdf`;
  triggerBlobDownload(new Blob([new Uint8Array(bytes)], { type: 'application/pdf' }), safeName);
}

export function downloadDocxBytes(bytes: Uint8Array, filename: string): void {
  const safeName = filename.toLowerCase().endsWith('.docx') ? filename : `${filename}.docx`;
  triggerBlobDownload(
    new Blob([new Uint8Array(bytes)], {
      type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    }),
    safeName
  );
}

export function downloadTextFile(content: string, filename: string): void {
  const safeName = filename.toLowerCase().endsWith('.txt') ? filename : `${filename}.txt`;
  triggerBlobDownload(new Blob([content], { type: 'text/plain;charset=utf-8' }), safeName);
}

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function buildOutputFilename(originalName: string, suffix: string, ext = 'pdf'): string {
  const dotIndex = originalName.lastIndexOf('.');
  const base = dotIndex > 0 ? originalName.slice(0, dotIndex) : originalName;
  return suffix ? `${base}-${suffix}.${ext}` : `${base}.${ext}`;
}
