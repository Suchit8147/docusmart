import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChevronRight,
  Clock,
  Copy,
  Download,
  FileCheck2,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { AdSlot } from '../components/monetization/AdSlot';
import { SeoHead } from '../components/seo/SeoHead';
import { ToolSeoSection } from '../components/seo/ToolSeoSection';
import { Alert } from '../components/ui/Alert';
import { Button } from '../components/ui/Button';
import { ToolIcon } from '../components/ui/ToolIcon';
import {
  FileUpload,
  revokeFilePreviews,
  type SelectedBrowserFile,
} from '../components/workspace/FileUpload';
import type { OrganizedPageItem } from '../components/workspace/OrganizePdfPanel';
import type { ToolDefinition } from '../config/tools';
import { TOOL_SEO } from '../config/toolSeo';
import { applyPdfEdits, type PdfEditOperation } from '../services/pdf/editPdf';
import {
  imagesToPdf,
  type ImageFitMode,
  type PageOrientation,
  type PageSizeOption,
} from '../services/pdf/imageToPdf';
import { mergePdfs } from '../services/pdf/mergePdf';
import { recognizePdfPages } from '../services/pdf/ocrPdf';
import { organizePdfPages } from '../services/pdf/organizePdf';
import {
  addPageNumbersToPdf,
  formatPageNumberLabel,
  type PageNumberAlignment,
  type PageNumberFormat,
  type PageNumberVertical,
} from '../services/pdf/pageNumbersPdf';
import { getFriendlyPdfError, getPdfPageCount } from '../services/pdf/pdfClient';
import { convertPdfToDocx } from '../services/pdf/pdfToWord';
import { removePagesFromPdf } from '../services/pdf/removePagesPdf';
import { rotatePdfPages, type RotationAngle } from '../services/pdf/rotatePdf';
import { extractPagesFromPdf } from '../services/pdf/splitPdf';
import {
  addWatermarkToPdf,
  type WatermarkOrientation,
  type WatermarkPosition,
} from '../services/pdf/watermarkPdf';
import { convertDocxToPdf } from '../services/pdf/wordToPdf';
import {
  buildOutputFilename,
  downloadDocxBytes,
  downloadPdfBytes,
  downloadTextFile,
} from '../utils/download';
import { formatFileSize } from '../utils/format';
import { parsePageRanges } from '../utils/pageRanges';

const PdfEditorPanel = lazy(() =>
  import('../components/workspace/PdfEditorPanel').then((m) => ({
    default: m.PdfEditorPanel,
  }))
);
const OrganizePdfPanel = lazy(() =>
  import('../components/workspace/OrganizePdfPanel').then((m) => ({
    default: m.OrganizePdfPanel,
  }))
);
const CompressPdfPanel = lazy(() =>
  import('../components/workspace/CompressPdfPanel').then((m) => ({
    default: m.CompressPdfPanel,
  }))
);

function revokeEditorOperationUrls(ops: PdfEditOperation[]): void {
  for (const op of ops) {
    if (op.kind === 'image' && op.previewUrl) {
      URL.revokeObjectURL(op.previewUrl);
    }
  }
}

interface ToolWorkspacePageProps {
  tool: ToolDefinition;
}

interface ProcessedResult {
  kind: 'pdf' | 'docx' | 'txt';
  bytes?: Uint8Array;
  text?: string;
  filename: string;
  summary: string;
  warnings?: string[];
  alertVariant: 'success' | 'info';
}

export function ToolWorkspacePage({ tool }: ToolWorkspacePageProps) {
  const [files, setFiles] = useState<SelectedBrowserFile[]>([]);
  const [pageCount, setPageCount] = useState<number | null>(null);
  const [isReadingMeta, setIsReadingMeta] = useState(false);

  // Existing PDF tool options
  const [pageRangeInput, setPageRangeInput] = useState('');
  const [rotationAngle, setRotationAngle] = useState<RotationAngle>(90);
  const [rotateScope, setRotateScope] = useState<'all' | 'specific'>('all');

  // Image to PDF options
  const [pageSize, setPageSize] = useState<PageSizeOption>('a4');
  const [orientation, setOrientation] = useState<PageOrientation>('portrait');
  const [imageFit, setImageFit] = useState<ImageFitMode>('contain');
  const [marginPt, setMarginPt] = useState<number>(36);

  // PDF to Word options
  const [pdfToWordUseOcr, setPdfToWordUseOcr] = useState(true);

  // OCR options
  const [ocrScope, setOcrScope] = useState<'all' | 'specific'>('all');
  const [copiedText, setCopiedText] = useState(false);

  // Watermark options
  const [wmText, setWmText] = useState('CONFIDENTIAL');
  const [wmFontSize, setWmFontSize] = useState(42);
  const [wmColor, setWmColor] = useState('#2563eb');
  const [wmOpacity, setWmOpacity] = useState(0.3);
  const [wmOrientation, setWmOrientation] = useState<WatermarkOrientation>('diagonal');
  const [wmPosition, setWmPosition] = useState<WatermarkPosition>('center');
  const [wmScope, setWmScope] = useState<'all' | 'specific'>('all');

  // Page numbers options
  const [pnVertical, setPnVertical] = useState<PageNumberVertical>('bottom');
  const [pnAlignment, setPnAlignment] = useState<PageNumberAlignment>('center');
  const [pnFontSize, setPnFontSize] = useState(11);
  const [pnStartNumber, setPnStartNumber] = useState(1);
  const [pnFormat, setPnFormat] = useState<PageNumberFormat>('x-of-y');
  const [pnScope, setPnScope] = useState<'all' | 'specific'>('all');

  // Basic PDF Editor state
  const [editorOps, setEditorOps] = useState<PdfEditOperation[]>([]);

  // Organize PDF state
  const [organizedPages, setOrganizedPages] = useState<OrganizedPageItem[]>([]);

  // Processing state
  const [isProcessing, setIsProcessing] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [processError, setProcessError] = useState<string | null>(null);
  const [result, setResult] = useState<ProcessedResult | null>(null);

  const isImplemented = Boolean(tool.implemented);
  const isSinglePdfTool =
    isImplemented &&
    [
      'split-pdf',
      'rotate-pdf',
      'extract-pdf-pages',
      'remove-pdf-pages',
      'compress-pdf',
      'pdf-to-word',
      'pdf-ocr',
      'watermark-pdf',
      'add-page-numbers',
      'pdf-editor',
      'organize-pdf',
    ].includes(tool.id);

  const resetWorkspace = () => {
    revokeFilePreviews(files);
    revokeEditorOperationUrls(editorOps);
    setFiles([]);
    setPageCount(null);
    setPageRangeInput('');
    setRotationAngle(90);
    setRotateScope('all');
    setPageSize('a4');
    setOrientation('portrait');
    setImageFit('contain');
    setMarginPt(36);
    setPdfToWordUseOcr(true);
    setOcrScope('all');
    setCopiedText(false);
    setWmText('CONFIDENTIAL');
    setWmFontSize(42);
    setWmColor('#2563eb');
    setWmOpacity(0.3);
    setWmOrientation('diagonal');
    setWmPosition('center');
    setWmScope('all');
    setPnVertical('bottom');
    setPnAlignment('center');
    setPnFontSize(11);
    setPnStartNumber(1);
    setPnFormat('x-of-y');
    setPnScope('all');
    setEditorOps([]);
    setOrganizedPages([]);
    setIsProcessing(false);
    setStatusMessage(null);
    setProcessError(null);
    setResult(null);
  };

  // Reset state when switching tools
  useEffect(() => {
    resetWorkspace();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tool.id]);

  // Read total page count for single-PDF tools when file changes
  useEffect(() => {
    if (!isSinglePdfTool || files.length === 0) {
      setPageCount(null);
      return;
    }

    let cancelled = false;
    setIsReadingMeta(true);
    setProcessError(null);
    setResult(null);

    getPdfPageCount(files[0].file)
      .then((count) => {
        if (!cancelled) {
          setPageCount(count);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setPageCount(null);
          setProcessError(getFriendlyPdfError(err, 'Could not read PDF page count.'));
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsReadingMeta(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [isSinglePdfTool, files]);

  // Clear previous result/error when file list changes
  const handleFilesChange = (nextFiles: SelectedBrowserFile[]) => {
    setFiles(nextFiles);
    setResult(null);
    setProcessError(null);
    setStatusMessage(null);
    setCopiedText(false);
  };

  // Validate page range input live when needed
  const needsRangeInput =
    tool.id === 'split-pdf' ||
    tool.id === 'extract-pdf-pages' ||
    tool.id === 'remove-pdf-pages' ||
    (tool.id === 'rotate-pdf' && rotateScope === 'specific') ||
    (tool.id === 'pdf-ocr' && ocrScope === 'specific') ||
    (tool.id === 'watermark-pdf' && wmScope === 'specific') ||
    (tool.id === 'add-page-numbers' && pnScope === 'specific');

  const rangeValidation = useMemo(() => {
    if (!needsRangeInput || pageCount === null) return null;
    if (!pageRangeInput.trim()) return null;
    return parsePageRanges(pageRangeInput, pageCount);
  }, [needsRangeInput, pageCount, pageRangeInput]);

  const removeValidationError = useMemo(() => {
    if (tool.id !== 'remove-pdf-pages' || !rangeValidation || rangeValidation.error) {
      return null;
    }
    if (pageCount !== null && rangeValidation.pages.length >= pageCount) {
      return 'At least one page must remain in the PDF.';
    }
    return null;
  }, [tool.id, rangeValidation, pageCount]);

  const canProcess = useMemo(() => {
    if (!isImplemented || isProcessing || isReadingMeta) return false;
    if (tool.id === 'merge-pdf') {
      return files.length >= 2;
    }
    if (tool.id === 'image-to-pdf') {
      return files.length >= 1;
    }
    if (tool.id === 'word-to-pdf') {
      return files.length === 1;
    }
    if (files.length !== 1 || pageCount === null) return false;
    if (tool.id === 'watermark-pdf' && !wmText.trim()) return false;
    if (tool.id === 'pdf-editor' && editorOps.length === 0) return false;
    if (tool.id === 'organize-pdf' && organizedPages.length === 0) return false;
    if (needsRangeInput) {
      if (!pageRangeInput.trim()) return false;
      if (!rangeValidation || rangeValidation.error || rangeValidation.pages.length === 0) {
        return false;
      }
      if (removeValidationError) return false;
    }
    return true;
  }, [
    isImplemented,
    isProcessing,
    isReadingMeta,
    tool.id,
    files.length,
    pageCount,
    needsRangeInput,
    pageRangeInput,
    rangeValidation,
    removeValidationError,
    wmText,
    editorOps.length,
    organizedPages.length,
  ]);

  const triggerDownload = (res: ProcessedResult) => {
    if (res.kind === 'pdf' && res.bytes) {
      downloadPdfBytes(res.bytes, res.filename);
    } else if (res.kind === 'docx' && res.bytes) {
      downloadDocxBytes(res.bytes, res.filename);
    } else if (res.kind === 'txt' && res.text !== undefined) {
      downloadTextFile(res.text, res.filename);
    }
  };

  const handleCopyText = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedText(true);
      setTimeout(() => setCopiedText(false), 2000);
    } catch {
      // Clipboard API unavailable
    }
  };

  const handleProcess = async () => {
    if (!canProcess) return;

    setIsProcessing(true);
    setProcessError(null);
    setResult(null);
    setCopiedText(false);
    setStatusMessage('Starting...');

    try {
      let processed: ProcessedResult;
      let autoDownload = true;

      if (tool.id === 'merge-pdf') {
        const rawFiles = files.map((f) => f.file);
        const bytes = await mergePdfs(rawFiles);
        const filename = 'DocuSmart-merged.pdf';
        processed = {
          kind: 'pdf',
          bytes,
          filename,
          summary: `Merged ${rawFiles.length} PDF files into ${filename}.`,
          alertVariant: 'success',
        };
      } else if (tool.id === 'split-pdf' || tool.id === 'extract-pdf-pages') {
        const parsed = parsePageRanges(pageRangeInput, pageCount!);
        if (parsed.error) throw new Error(parsed.error);
        const bytes = await extractPagesFromPdf(files[0].file, parsed.pages);
        const suffix = tool.id === 'split-pdf' ? 'split' : 'extracted';
        const filename = buildOutputFilename(files[0].file.name, suffix);
        processed = {
          kind: 'pdf',
          bytes,
          filename,
          summary: `Created ${filename} with ${parsed.pages.length} selected page${parsed.pages.length === 1 ? '' : 's'}.`,
          alertVariant: 'success',
        };
      } else if (tool.id === 'rotate-pdf') {
        let target: number[] | 'all' = 'all';
        if (rotateScope === 'specific') {
          const parsed = parsePageRanges(pageRangeInput, pageCount!);
          if (parsed.error) throw new Error(parsed.error);
          target = parsed.pages;
        }
        const bytes = await rotatePdfPages(files[0].file, rotationAngle, target);
        const filename = buildOutputFilename(files[0].file.name, `rotated-${rotationAngle}`);
        processed = {
          kind: 'pdf',
          bytes,
          filename,
          summary:
            target === 'all'
              ? `Rotated all ${pageCount} pages by ${rotationAngle}°.`
              : `Rotated ${target.length} selected page${target.length === 1 ? '' : 's'} by ${rotationAngle}°.`,
          alertVariant: 'success',
        };
      } else if (tool.id === 'remove-pdf-pages') {
        const parsed = parsePageRanges(pageRangeInput, pageCount!);
        if (parsed.error) throw new Error(parsed.error);
        const bytes = await removePagesFromPdf(files[0].file, parsed.pages);
        const filename = buildOutputFilename(files[0].file.name, 'trimmed');
        const remaining = pageCount! - parsed.pages.length;
        processed = {
          kind: 'pdf',
          bytes,
          filename,
          summary: `Removed ${parsed.pages.length} page${parsed.pages.length === 1 ? '' : 's'}. ${remaining} page${remaining === 1 ? '' : 's'} remaining.`,
          alertVariant: 'success',
        };
      } else if (tool.id === 'image-to-pdf') {
        setStatusMessage('Embedding images into PDF...');
        const rawFiles = files.map((f) => f.file);
        const bytes = await imagesToPdf(rawFiles, {
          pageSize,
          orientation,
          fit: imageFit,
          marginPt,
        });
        const filename =
          rawFiles.length === 1
            ? buildOutputFilename(rawFiles[0].name, 'converted')
            : 'DocuSmart-images.pdf';
        processed = {
          kind: 'pdf',
          bytes,
          filename,
          summary: `Converted ${rawFiles.length} image${rawFiles.length === 1 ? '' : 's'} into ${filename}.`,
          alertVariant: 'success',
        };
      } else if (tool.id === 'word-to-pdf') {
        setStatusMessage('Converting DOCX to PDF in browser...');
        const res = await convertDocxToPdf(files[0].file);
        const filename = buildOutputFilename(files[0].file.name, 'converted', 'pdf');
        processed = {
          kind: 'pdf',
          bytes: res.bytes,
          filename,
          summary: `Converted "${files[0].file.name}" into a ${res.pageCount}-page PDF.`,
          warnings: res.warnings,
          alertVariant: 'success',
        };
      } else if (tool.id === 'pdf-to-word') {
        const res = await convertPdfToDocx(files[0].file, {
          useOcrForScanned: pdfToWordUseOcr,
          onStatus: (status) => setStatusMessage(status),
        });
        const filename = buildOutputFilename(files[0].file.name, 'converted', 'docx');
        const parts = [`${res.paragraphCount} paragraph(s)`];
        if (res.tableCount > 0) parts.push(`${res.tableCount} table/column block(s)`);
        if (res.imageCount > 0) parts.push(`${res.imageCount} image(s)`);
        processed = {
          kind: 'docx',
          bytes: res.bytes,
          filename,
          summary: `Created editable Word document (${parts.join(', ')}) across ${res.pageCount} page${res.pageCount === 1 ? '' : 's'}${res.usedOcr ? ' via OCR' : ''}.`,
          warnings: res.warnings,
          alertVariant: 'success',
        };
      } else if (tool.id === 'pdf-ocr') {
        const pagesToOcr =
          ocrScope === 'all'
            ? Array.from({ length: pageCount! }, (_, idx) => idx + 1)
            : parsePageRanges(pageRangeInput, pageCount!).pages;

        const res = await recognizePdfPages(files[0].file, pagesToOcr, (progress) => {
          setStatusMessage(progress.status);
        });
        const filename = buildOutputFilename(files[0].file.name, 'ocr', 'txt');
        autoDownload = false;
        processed = {
          kind: 'txt',
          text: res.text,
          filename,
          summary: `Completed OCR on ${res.processedPages} page${res.processedPages === 1 ? '' : 's'}. Review or download the recognized text below.`,
          alertVariant: 'success',
        };
      } else if (tool.id === 'watermark-pdf') {
        const target =
          wmScope === 'all'
            ? 'all'
            : parsePageRanges(pageRangeInput, pageCount!).pages;
        setStatusMessage('Applying watermark...');
        const bytes = await addWatermarkToPdf(files[0].file, {
          text: wmText,
          fontSize: wmFontSize,
          colorHex: wmColor,
          opacity: wmOpacity,
          orientation: wmOrientation,
          position: wmPosition,
          targetPages: target,
        });
        const filename = buildOutputFilename(files[0].file.name, 'watermarked');
        processed = {
          kind: 'pdf',
          bytes,
          filename,
          summary: `Added watermark "${wmText.trim()}" to ${
            target === 'all' ? `all ${pageCount} pages` : `${target.length} page(s)`
          }.`,
          alertVariant: 'success',
        };
      } else if (tool.id === 'add-page-numbers') {
        const target =
          pnScope === 'all'
            ? 'all'
            : parsePageRanges(pageRangeInput, pageCount!).pages;
        setStatusMessage('Adding page numbers...');
        const bytes = await addPageNumbersToPdf(files[0].file, {
          vertical: pnVertical,
          alignment: pnAlignment,
          fontSize: pnFontSize,
          startNumber: pnStartNumber,
          format: pnFormat,
          targetPages: target,
        });
        const filename = buildOutputFilename(files[0].file.name, 'numbered');
        processed = {
          kind: 'pdf',
          bytes,
          filename,
          summary: `Added page numbers to ${
            target === 'all' ? `all ${pageCount} pages` : `${target.length} page(s)`
          }.`,
          alertVariant: 'success',
        };
      } else if (tool.id === 'pdf-editor') {
        setStatusMessage('Applying edits to PDF...');
        const bytes = await applyPdfEdits(files[0].file, editorOps);
        const filename = buildOutputFilename(files[0].file.name, 'edited');
        processed = {
          kind: 'pdf',
          bytes,
          filename,
          summary: `Applied ${editorOps.length} edit${editorOps.length === 1 ? '' : 's'} to ${files[0].file.name}.`,
          alertVariant: 'success',
        };
      } else if (tool.id === 'organize-pdf') {
        setStatusMessage('Saving organized PDF...');
        const pageOrder = organizedPages.map((p) => p.originalPage);
        const bytes = await organizePdfPages(files[0].file, pageOrder);
        const filename = buildOutputFilename(files[0].file.name, 'organized');
        processed = {
          kind: 'pdf',
          bytes,
          filename,
          summary: `Saved organized PDF with ${pageOrder.length} page${pageOrder.length === 1 ? '' : 's'}.`,
          alertVariant: 'success',
        };
      } else {
        return;
      }

      if (autoDownload) {
        triggerDownload(processed);
      }
      setResult(processed);
    } catch (err) {
      setProcessError(getFriendlyPdfError(err, 'An error occurred while processing your file.'));
    } finally {
      setIsProcessing(false);
      setStatusMessage(null);
    }
  };

  const seoMeta = TOOL_SEO[tool.id];

  return (
    <>
      <SeoHead
        title={seoMeta?.title ?? `${tool.name} Online`}
        description={seoMeta?.description ?? tool.description}
        canonicalPath={tool.route}
        noIndex={!isImplemented}
      />
      <section className="bg-slate-50/60 py-10 sm:py-16">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        {/* Breadcrumb Navigation */}
        <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-2 text-sm text-slate-500">
          <Link to="/" className="transition hover:text-blue-600">
            Home
          </Link>
          <ChevronRight className="h-4 w-4 text-slate-400" aria-hidden="true" />
          <Link to="/tools" className="transition hover:text-blue-600">
            All PDF Tools
          </Link>
          <ChevronRight className="h-4 w-4 text-slate-400" aria-hidden="true" />
          <span className="font-medium text-slate-900" aria-current="page">
            {tool.name}
          </span>
        </nav>

        {/* Main Workspace Card */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-10">
          {/* Tool Header */}
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                <ToolIcon name={tool.iconName} className="h-6 w-6" />
              </div>
              <div>
                <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                  {tool.name}
                </h1>
                <p className="mt-1 text-sm leading-relaxed text-slate-600 sm:text-base">
                  {tool.description}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-8">
            <FileUpload
              acceptedExtensions={tool.upload.acceptedExtensions}
              acceptedMimeTypes={tool.upload.acceptedMimeTypes}
              acceptAttribute={tool.upload.acceptAttribute}
              formatLabel={tool.upload.formatLabel}
              allowMultiple={tool.upload.allowMultiple}
              allowReorder={tool.id === 'merge-pdf' || tool.id === 'image-to-pdf'}
              showImagePreviews={tool.id === 'image-to-pdf'}
              maxFileSizeMB={tool.upload.maxFileSizeMB}
              files={files}
              onFilesChange={handleFilesChange}
            />
          </div>

          {/* Page count / file size indicator for single-PDF tools */}
          {isSinglePdfTool && files.length === 1 && (
            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-600">
              <div className="flex items-center gap-2">
                <FileCheck2 className="h-4 w-4 text-blue-600" aria-hidden="true" />
                {isReadingMeta ? (
                  <span>Reading PDF metadata...</span>
                ) : pageCount !== null ? (
                  <span>
                    Total pages: <strong className="text-slate-900">{pageCount}</strong>
                  </span>
                ) : null}
              </div>
              <span>
                Original size:{' '}
                <strong className="text-slate-900">{formatFileSize(files[0].file.size)}</strong>
              </span>
            </div>
          )}

          {/* Isolated Compress PDF Panel */}
          {tool.id === 'compress-pdf' && files.length === 1 && pageCount !== null && (
            <div className="mt-6">
              <Suspense fallback={<p className="text-xs text-slate-500">Loading compressor...</p>}>
                <CompressPdfPanel file={files[0].file} onResetAll={resetWorkspace} />
              </Suspense>
            </div>
          )}

          {/* Tool-specific options for other implemented tools */}
          {isImplemented && tool.id !== 'compress-pdf' && files.length > 0 && (
            <div className="mt-6 space-y-5 rounded-2xl border border-slate-200 bg-slate-50/70 p-5">
              {tool.id === 'merge-pdf' && (
                <p className="text-sm text-slate-600">
                  {files.length < 2
                    ? 'Add at least one more PDF file to merge. Use the up/down arrows to set the final document order.'
                    : `Ready to merge ${files.length} PDF files in the order shown above. Use the up/down arrows to reorder.`}
                </p>
              )}

              {(tool.id === 'split-pdf' ||
                tool.id === 'extract-pdf-pages' ||
                tool.id === 'remove-pdf-pages') &&
                pageCount !== null && (
                  <div>
                    <label
                      htmlFor="page-range-input"
                      className="block text-sm font-semibold text-slate-900"
                    >
                      {tool.id === 'remove-pdf-pages'
                        ? 'Pages to remove'
                        : 'Pages or ranges to include'}
                    </label>
                    <p className="mt-1 text-xs text-slate-500">
                      Enter page numbers or ranges separated by commas (e.g.{' '}
                      <code className="rounded bg-slate-200/70 px-1 py-0.5 text-slate-800">
                        1-3, 5, 7-9
                      </code>
                      ). Document has {pageCount} page{pageCount === 1 ? '' : 's'}.
                    </p>
                    <input
                      id="page-range-input"
                      type="text"
                      value={pageRangeInput}
                      onChange={(e) => setPageRangeInput(e.target.value)}
                      placeholder={pageCount > 1 ? `e.g. 1-${Math.min(3, pageCount)}` : '1'}
                      className="mt-2.5 h-10 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                    />
                    {rangeValidation?.error && (
                      <p className="mt-2 text-xs font-medium text-rose-600">
                        {rangeValidation.error}
                      </p>
                    )}
                    {!rangeValidation?.error && removeValidationError && (
                      <p className="mt-2 text-xs font-medium text-rose-600">
                        {removeValidationError}
                      </p>
                    )}
                    {rangeValidation && !rangeValidation.error && !removeValidationError && (
                      <p className="mt-2 text-xs font-medium text-emerald-700">
                        {rangeValidation.pages.length} page
                        {rangeValidation.pages.length === 1 ? '' : 's'} selected:{' '}
                        {rangeValidation.pages.join(', ')}
                      </p>
                    )}
                  </div>
                )}

              {tool.id === 'rotate-pdf' && pageCount !== null && (
                <div className="space-y-4">
                  <div>
                    <span className="block text-sm font-semibold text-slate-900">
                      Rotation angle (clockwise)
                    </span>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {([90, 180, 270] as RotationAngle[]).map((angle) => (
                        <button
                          key={angle}
                          type="button"
                          onClick={() => setRotationAngle(angle)}
                          className={`rounded-xl px-4 py-2 text-sm font-medium transition ${
                            rotationAngle === angle
                              ? 'bg-blue-600 text-white shadow-xs'
                              : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          {angle}°
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <span className="block text-sm font-semibold text-slate-900">
                      Pages to rotate
                    </span>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setRotateScope('all')}
                        className={`rounded-xl px-4 py-2 text-sm font-medium transition ${
                          rotateScope === 'all'
                            ? 'bg-slate-900 text-white'
                            : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        All pages ({pageCount})
                      </button>
                      <button
                        type="button"
                        onClick={() => setRotateScope('specific')}
                        className={`rounded-xl px-4 py-2 text-sm font-medium transition ${
                          rotateScope === 'specific'
                            ? 'bg-slate-900 text-white'
                            : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        Specific pages
                      </button>
                    </div>

                    {rotateScope === 'specific' && (
                      <div className="mt-3">
                        <input
                          type="text"
                          value={pageRangeInput}
                          onChange={(e) => setPageRangeInput(e.target.value)}
                          placeholder={`e.g. 1-${Math.min(2, pageCount)}`}
                          aria-label="Specific pages to rotate"
                          className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                        />
                        {rangeValidation?.error && (
                          <p className="mt-2 text-xs font-medium text-rose-600">
                            {rangeValidation.error}
                          </p>
                        )}
                        {rangeValidation && !rangeValidation.error && (
                          <p className="mt-2 text-xs font-medium text-emerald-700">
                            Will rotate page(s): {rangeValidation.pages.join(', ')}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {tool.id === 'image-to-pdf' && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <span className="block text-sm font-semibold text-slate-900">Page size</span>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {(
                        [
                          { id: 'a4', label: 'A4' },
                          { id: 'letter', label: 'Letter' },
                          { id: 'original', label: 'Original' },
                        ] as { id: PageSizeOption; label: string }[]
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setPageSize(opt.id)}
                          className={`rounded-xl px-3.5 py-2 text-sm font-medium transition ${
                            pageSize === opt.id
                              ? 'bg-blue-600 text-white shadow-xs'
                              : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <span className="block text-sm font-semibold text-slate-900">
                      Orientation
                    </span>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {(['portrait', 'landscape'] as PageOrientation[]).map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          disabled={pageSize === 'original'}
                          onClick={() => setOrientation(opt)}
                          className={`rounded-xl px-3.5 py-2 text-sm font-medium capitalize transition disabled:cursor-not-allowed disabled:opacity-40 ${
                            orientation === opt && pageSize !== 'original'
                              ? 'bg-slate-900 text-white'
                              : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                    {pageSize === 'original' && (
                      <p className="mt-1.5 text-xs text-slate-500">
                        Original size matches each image&apos;s dimensions.
                      </p>
                    )}
                  </div>

                  <div>
                    <span className="block text-sm font-semibold text-slate-900">Image fit</span>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {(
                        [
                          { id: 'contain', label: 'Contain' },
                          { id: 'cover', label: 'Cover' },
                        ] as { id: ImageFitMode; label: string }[]
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setImageFit(opt.id)}
                          className={`rounded-xl px-3.5 py-2 text-sm font-medium transition ${
                            imageFit === opt.id
                              ? 'bg-slate-900 text-white'
                              : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                    <p className="mt-1.5 text-xs text-slate-500">
                      {imageFit === 'contain'
                        ? 'Preserves full image aspect ratio without cropping or stretching.'
                        : 'Scales proportionally to fill the page area.'}
                    </p>
                  </div>

                  <div>
                    <label
                      htmlFor="margin-select"
                      className="block text-sm font-semibold text-slate-900"
                    >
                      Page margins
                    </label>
                    <select
                      id="margin-select"
                      value={marginPt}
                      onChange={(e) => setMarginPt(Number(e.target.value))}
                      className="mt-2 h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                    >
                      <option value={0}>None (0 pt)</option>
                      <option value={18}>Small (18 pt)</option>
                      <option value={36}>Normal (36 pt)</option>
                      <option value={54}>Large (54 pt)</option>
                    </select>
                  </div>
                </div>
              )}

              {tool.id === 'word-to-pdf' && (
                <div className="space-y-1.5 text-xs leading-relaxed text-slate-600">
                  <p className="font-semibold text-slate-900">Browser DOCX conversion scope</p>
                  <p>
                    Converts headings, paragraphs, lists, basic tables, and embedded PNG/JPEG images
                    to A4 PDF pages locally. Complex Word layouts (headers/footers, floating shapes,
                    multi-column sections, custom fonts) require a LibreOffice backend for exact
                    pagination.
                  </p>
                </div>
              )}

              {tool.id === 'pdf-to-word' && pageCount !== null && (
                <div className="space-y-3 text-xs leading-relaxed text-slate-600">
                  <p className="font-semibold text-slate-900">
                    Layout-aware browser PDF-to-DOCX conversion
                  </p>
                  <p>
                    Preserves page dimensions, margins, font sizes, bold/italic styles, alignment,
                    detected tables/columns, and standard embedded images. Complex vector layouts
                    may still differ from a server-side LibreOffice conversion.
                  </p>
                  <label className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-white p-3">
                    <input
                      type="checkbox"
                      checked={pdfToWordUseOcr}
                      onChange={(e) => setPdfToWordUseOcr(e.target.checked)}
                      className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600"
                    />
                    <span>
                      <strong className="block text-slate-900">
                        Automatically run English OCR if PDF is scanned
                      </strong>
                      <span className="text-slate-500">
                        If no selectable text is found, Tesseract.js will recognize text locally and
                        build an editable DOCX.
                      </span>
                    </span>
                  </label>
                </div>
              )}

              {tool.id === 'pdf-ocr' && pageCount !== null && (
                <div className="space-y-4">
                  <div>
                    <span className="block text-sm font-semibold text-slate-900">
                      Pages to recognize (English)
                    </span>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setOcrScope('all')}
                        className={`rounded-xl px-4 py-2 text-sm font-medium transition ${
                          ocrScope === 'all'
                            ? 'bg-slate-900 text-white'
                            : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        All pages ({pageCount})
                      </button>
                      <button
                        type="button"
                        onClick={() => setOcrScope('specific')}
                        className={`rounded-xl px-4 py-2 text-sm font-medium transition ${
                          ocrScope === 'specific'
                            ? 'bg-slate-900 text-white'
                            : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        Specific pages
                      </button>
                    </div>

                    {ocrScope === 'specific' && (
                      <div className="mt-3">
                        <input
                          type="text"
                          value={pageRangeInput}
                          onChange={(e) => setPageRangeInput(e.target.value)}
                          placeholder={`e.g. 1-${Math.min(3, pageCount)}`}
                          aria-label="Specific pages for OCR"
                          className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                        />
                        {rangeValidation?.error && (
                          <p className="mt-2 text-xs font-medium text-rose-600">
                            {rangeValidation.error}
                          </p>
                        )}
                        {rangeValidation && !rangeValidation.error && (
                          <p className="mt-2 text-xs font-medium text-emerald-700">
                            Will run OCR on page(s): {rangeValidation.pages.join(', ')}
                          </p>
                        )}
                      </div>
                    )}
                  </div>

                  <p className="text-xs leading-relaxed text-slate-600">
                    Runs locally with PDF.js and Tesseract.js (English). Recognition accuracy depends
                    on scan resolution and contrast. First run fetches the English language model
                    once in your browser.
                  </p>
                </div>
              )}

              {tool.id === 'watermark-pdf' && pageCount !== null && (
                <div className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <label htmlFor="wm-text" className="block text-sm font-semibold text-slate-900">
                        Watermark text
                      </label>
                      <input
                        id="wm-text"
                        type="text"
                        value={wmText}
                        onChange={(e) => setWmText(e.target.value)}
                        placeholder="e.g. CONFIDENTIAL"
                        className="mt-1.5 h-10 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900"
                      />
                    </div>

                    <div>
                      <label htmlFor="wm-size" className="block text-xs font-semibold text-slate-700">
                        Font size: {wmFontSize} pt
                      </label>
                      <input
                        id="wm-size"
                        type="range"
                        min={16}
                        max={72}
                        value={wmFontSize}
                        onChange={(e) => setWmFontSize(Number(e.target.value))}
                        className="mt-2 w-full accent-blue-600"
                      />
                    </div>

                    <div>
                      <label htmlFor="wm-opacity" className="block text-xs font-semibold text-slate-700">
                        Opacity: {Math.round(wmOpacity * 100)}%
                      </label>
                      <input
                        id="wm-opacity"
                        type="range"
                        min={0.1}
                        max={1}
                        step={0.05}
                        value={wmOpacity}
                        onChange={(e) => setWmOpacity(Number(e.target.value))}
                        className="mt-2 w-full accent-blue-600"
                      />
                    </div>

                    <div>
                      <label htmlFor="wm-color" className="block text-xs font-semibold text-slate-700">
                        Text color
                      </label>
                      <input
                        id="wm-color"
                        type="color"
                        value={wmColor}
                        onChange={(e) => setWmColor(e.target.value)}
                        className="mt-1.5 h-9 w-20 cursor-pointer rounded-lg border border-slate-300 bg-white p-1"
                      />
                    </div>

                    <div>
                      <span className="block text-xs font-semibold text-slate-700">Orientation</span>
                      <div className="mt-1.5 flex gap-2">
                        {(['diagonal', 'horizontal'] as WatermarkOrientation[]).map((o) => (
                          <button
                            key={o}
                            type="button"
                            onClick={() => setWmOrientation(o)}
                            className={`rounded-xl px-3.5 py-1.5 text-xs font-medium capitalize transition ${
                              wmOrientation === o
                                ? 'bg-blue-600 text-white'
                                : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                            }`}
                          >
                            {o}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="sm:col-span-2">
                      <span className="block text-xs font-semibold text-slate-700">Position</span>
                      <div className="mt-1.5 flex flex-wrap gap-2">
                        {(
                          [
                            { id: 'center', label: 'Center' },
                            { id: 'top-left', label: 'Top Left' },
                            { id: 'top-right', label: 'Top Right' },
                            { id: 'bottom-left', label: 'Bottom Left' },
                            { id: 'bottom-right', label: 'Bottom Right' },
                          ] as { id: WatermarkPosition; label: string }[]
                        ).map((pos) => (
                          <button
                            key={pos.id}
                            type="button"
                            onClick={() => setWmPosition(pos.id)}
                            className={`rounded-xl px-3 py-1.5 text-xs font-medium transition ${
                              wmPosition === pos.id
                                ? 'bg-slate-900 text-white'
                                : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                            }`}
                          >
                            {pos.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="sm:col-span-2">
                      <span className="block text-xs font-semibold text-slate-700">Pages</span>
                      <div className="mt-1.5 flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => setWmScope('all')}
                          className={`rounded-xl px-3.5 py-1.5 text-xs font-medium transition ${
                            wmScope === 'all'
                              ? 'bg-slate-900 text-white'
                              : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          All pages ({pageCount})
                        </button>
                        <button
                          type="button"
                          onClick={() => setWmScope('specific')}
                          className={`rounded-xl px-3.5 py-1.5 text-xs font-medium transition ${
                            wmScope === 'specific'
                              ? 'bg-slate-900 text-white'
                              : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          Specific pages
                        </button>
                      </div>
                      {wmScope === 'specific' && (
                        <div className="mt-2.5">
                          <input
                            type="text"
                            value={pageRangeInput}
                            onChange={(e) => setPageRangeInput(e.target.value)}
                            placeholder={`e.g. 1-${Math.min(3, pageCount)}`}
                            className="h-9 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm"
                          />
                          {rangeValidation?.error && (
                            <p className="mt-1.5 text-xs font-medium text-rose-600">
                              {rangeValidation.error}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Watermark preview */}
                  <div className="flex h-28 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-white">
                    <span
                      className="select-none font-display font-bold"
                      style={{
                        color: wmColor,
                        opacity: wmOpacity,
                        fontSize: `${Math.min(36, Math.max(14, wmFontSize * 0.65))}px`,
                        transform: wmOrientation === 'diagonal' ? 'rotate(-25deg)' : 'none',
                      }}
                    >
                      {wmText.trim() || 'WATERMARK'}
                    </span>
                  </div>
                </div>
              )}

              {tool.id === 'add-page-numbers' && pageCount !== null && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <span className="block text-xs font-semibold text-slate-700">
                      Vertical position
                    </span>
                    <div className="mt-1.5 flex gap-2">
                      {(['top', 'bottom'] as PageNumberVertical[]).map((v) => (
                        <button
                          key={v}
                          type="button"
                          onClick={() => setPnVertical(v)}
                          className={`rounded-xl px-3.5 py-1.5 text-xs font-medium capitalize transition ${
                            pnVertical === v
                              ? 'bg-blue-600 text-white'
                              : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          {v}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <span className="block text-xs font-semibold text-slate-700">Alignment</span>
                    <div className="mt-1.5 flex gap-2">
                      {(['left', 'center', 'right'] as PageNumberAlignment[]).map((a) => (
                        <button
                          key={a}
                          type="button"
                          onClick={() => setPnAlignment(a)}
                          className={`rounded-xl px-3.5 py-1.5 text-xs font-medium capitalize transition ${
                            pnAlignment === a
                              ? 'bg-slate-900 text-white'
                              : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          {a}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label htmlFor="pn-size" className="block text-xs font-semibold text-slate-700">
                      Font size (pt)
                    </label>
                    <input
                      id="pn-size"
                      type="number"
                      min={8}
                      max={36}
                      value={pnFontSize}
                      onChange={(e) => setPnFontSize(Number(e.target.value) || 11)}
                      className="mt-1.5 h-9 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm"
                    />
                  </div>

                  <div>
                    <label htmlFor="pn-start" className="block text-xs font-semibold text-slate-700">
                      Starting number
                    </label>
                    <input
                      id="pn-start"
                      type="number"
                      min={1}
                      value={pnStartNumber}
                      onChange={(e) => setPnStartNumber(Number(e.target.value) || 1)}
                      className="mt-1.5 h-9 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <span className="block text-xs font-semibold text-slate-700">Format</span>
                    <div className="mt-1.5 flex flex-wrap gap-2">
                      {(
                        [
                          { id: 'number', label: formatPageNumberLabel(pnStartNumber, pnStartNumber + pageCount - 1, 'number') },
                          { id: 'page-number', label: formatPageNumberLabel(pnStartNumber, pnStartNumber + pageCount - 1, 'page-number') },
                          { id: 'x-of-y', label: formatPageNumberLabel(pnStartNumber, pnStartNumber + pageCount - 1, 'x-of-y') },
                        ] as { id: PageNumberFormat; label: string }[]
                      ).map((fmt) => (
                        <button
                          key={fmt.id}
                          type="button"
                          onClick={() => setPnFormat(fmt.id)}
                          className={`rounded-xl px-3.5 py-1.5 text-xs font-medium transition ${
                            pnFormat === fmt.id
                              ? 'bg-slate-900 text-white'
                              : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          {fmt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="sm:col-span-2">
                    <span className="block text-xs font-semibold text-slate-700">Pages</span>
                    <div className="mt-1.5 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setPnScope('all')}
                        className={`rounded-xl px-3.5 py-1.5 text-xs font-medium transition ${
                          pnScope === 'all'
                            ? 'bg-slate-900 text-white'
                            : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        All pages ({pageCount})
                      </button>
                      <button
                        type="button"
                        onClick={() => setPnScope('specific')}
                        className={`rounded-xl px-3.5 py-1.5 text-xs font-medium transition ${
                          pnScope === 'specific'
                            ? 'bg-slate-900 text-white'
                            : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        Specific pages
                      </button>
                    </div>
                    {pnScope === 'specific' && (
                      <div className="mt-2.5">
                        <input
                          type="text"
                          value={pageRangeInput}
                          onChange={(e) => setPageRangeInput(e.target.value)}
                          placeholder={`e.g. 1-${Math.min(3, pageCount)}`}
                          className="h-9 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm"
                        />
                        {rangeValidation?.error && (
                          <p className="mt-1.5 text-xs font-medium text-rose-600">
                            {rangeValidation.error}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {tool.id === 'pdf-editor' && pageCount !== null && (
                <Suspense fallback={<p className="text-xs text-slate-500">Loading editor...</p>}>
                  <PdfEditorPanel
                    file={files[0].file}
                    pageCount={pageCount}
                    operations={editorOps}
                    onOperationsChange={setEditorOps}
                  />
                </Suspense>
              )}

              {tool.id === 'organize-pdf' && pageCount !== null && (
                <Suspense fallback={<p className="text-xs text-slate-500">Loading page organizer...</p>}>
                  <OrganizePdfPanel
                    file={files[0].file}
                    pageCount={pageCount}
                    pages={organizedPages}
                    onPagesChange={setOrganizedPages}
                  />
                </Suspense>
              )}
            </div>
          )}

          {/* Error Alert */}
          {processError && (
            <Alert
              variant="error"
              title="Processing failed"
              onDismiss={() => setProcessError(null)}
              className="mt-6"
            >
              {processError}
            </Alert>
          )}

          {/* Result Alert */}
          {result && (
            <div className="mt-6 space-y-4">
              <Alert
                variant={result.alertVariant}
                title={
                  result.alertVariant === 'success'
                    ? result.kind === 'txt'
                      ? 'OCR complete'
                      : 'Conversion ready'
                    : 'Notice'
                }
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p>{result.summary}</p>
                    {result.bytes && (
                      <p className="mt-0.5 text-xs opacity-80">
                        Output size: {formatFileSize(result.bytes.byteLength)}
                      </p>
                    )}
                  </div>
                  <Button type="button" size="sm" onClick={() => triggerDownload(result)}>
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    {result.kind === 'txt'
                      ? 'Download TXT'
                      : result.kind === 'docx'
                        ? 'Download DOCX'
                        : 'Download PDF'}
                  </Button>
                </div>
              </Alert>

              {result.warnings && result.warnings.length > 0 && (
                <Alert variant="info" title="Conversion notes">
                  <ul className="list-disc space-y-1 pl-4">
                    {result.warnings.map((w) => (
                      <li key={w}>{w}</li>
                    ))}
                  </ul>
                </Alert>
              )}

              {result.kind === 'txt' && result.text !== undefined && (
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Recognized Text
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleCopyText(result.text ?? '')}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
                    >
                      {copiedText ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                          Copy text
                        </>
                      )}
                    </button>
                  </div>
                  <textarea
                    readOnly
                    value={result.text}
                    rows={10}
                    aria-label="Recognized OCR text"
                    className="w-full rounded-xl border border-slate-200 bg-white p-3 font-mono text-xs leading-relaxed text-slate-800 focus:outline-none"
                  />
                </div>
              )}
            </div>
          )}

          {/* Primary Action Bar (hidden when CompressPdfPanel manages its own controls) */}
          {!(tool.id === 'compress-pdf' && files.length === 1 && pageCount !== null) && (
            <div className="mt-8 flex flex-col items-start justify-between gap-4 border-t border-slate-100 pt-6 sm:flex-row sm:items-center">
              {isImplemented ? (
                <>
                  <p className="text-xs text-slate-500">
                    {isProcessing && statusMessage
                      ? statusMessage
                      : 'Ready to process locally without uploading to any server.'}
                  </p>
                  <div className="flex flex-wrap items-center gap-2.5">
                    {(files.length > 0 || result !== null) && (
                      <Button
                        type="button"
                        variant="outline"
                        size="lg"
                        disabled={isProcessing}
                        onClick={resetWorkspace}
                      >
                        <RotateCcw className="h-4 w-4" aria-hidden="true" />
                        Reset
                      </Button>
                    )}
                    <Button
                      type="button"
                      size="lg"
                      isLoading={isProcessing}
                      disabled={!canProcess}
                      onClick={() => void handleProcess()}
                    >
                      {tool.actionLabel}
                    </Button>
                  </div>
                </>
              ) : (
                <>
                  <div className="inline-flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-900">
                    <Clock className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
                    <span>
                      {tool.id === 'protect-pdf' || tool.id === 'unlock-pdf'
                        ? 'Requires backend or QPDF encryption support — pdf-lib does not support RC4/AES PDF encryption or password decryption.'
                        : 'Coming in the next development stage — processing is not enabled yet.'}
                    </span>
                  </div>
                  <Button
                    type="button"
                    size="lg"
                    disabled
                    title={
                      tool.id === 'protect-pdf' || tool.id === 'unlock-pdf'
                        ? 'Requires backend or QPDF encryption engine'
                        : 'PDF processing will be enabled in the next development stage'
                    }
                  >
                    {tool.actionLabel}
                  </Button>
                </>
              )}
            </div>
          )}

          {/* Privacy Notice */}
          <div className="mt-6 flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-xs text-slate-600 sm:text-sm">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" aria-hidden="true" />
            <p>
              <span className="font-semibold text-slate-900">Your files stay in your browser.</span>{' '}
              Document processing runs locally in browser memory (larger files may depend on available
              device memory).
            </p>
          </div>
        </div>

        <ToolSeoSection toolId={tool.id} />

        <AdSlot placement="tool-content-below" className="mt-8" />
      </div>
    </section>
    </>
  );
}
