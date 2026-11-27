import { GlobalWorkerOptions } from 'pdfjs-dist';
import workerSrc from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

let configured = false;

export function ensurePdfJsWorker(): void {
  if (!configured) {
    GlobalWorkerOptions.workerSrc = workerSrc;
    configured = true;
  }
}
