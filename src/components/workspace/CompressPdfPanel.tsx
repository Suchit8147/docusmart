import { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Download, RotateCcw, Sliders } from 'lucide-react';
import { Alert } from '../ui/Alert';
import { Button } from '../ui/Button';
import {
  compressPdf,
  type CompressionMode,
  type CompressionResult,
  type QualityPreset,
} from '../../services/pdf/compressPdf';
import { buildOutputFilename, downloadPdfBytes } from '../../utils/download';
import { formatFileSize } from '../../utils/format';

interface CompressPdfPanelProps {
  file: File;
  onResetAll: () => void;
}

type TargetPreset = '500kb' | '1mb' | '2mb' | '5mb' | 'custom';

const PRESET_BYTES: Record<Exclude<TargetPreset, 'custom'>, number> = {
  '500kb': 500 * 1024,
  '1mb': 1024 * 1024,
  '2mb': 2 * 1024 * 1024,
  '5mb': 5 * 1024 * 1024,
};

export function CompressPdfPanel({ file, onResetAll }: CompressPdfPanelProps) {
  const [mode, setMode] = useState<CompressionMode>('strong');
  const [qualityPreset, setQualityPreset] = useState<QualityPreset>('balanced');

  // Target mode state (default to a valid target smaller than file.size)
  const [preset, setPreset] = useState<TargetPreset>(() => {
    if (file.size > 5 * 1024 * 1024) return '2mb';
    if (file.size > 2 * 1024 * 1024) return '1mb';
    if (file.size > 1024 * 1024) return '500kb';
    return 'custom';
  });
  const [customValue, setCustomValue] = useState(() =>
    String(Math.max(20, Math.round((file.size * 0.5) / 1024)))
  );
  const [customUnit, setCustomUnit] = useState<'KB' | 'MB'>('KB');

  // Strong mode state
  const [jpegQuality, setJpegQuality] = useState(0.62);
  const [resolutionScale, setResolutionScale] = useState(0.85);
  const [allowRasterFallback, setAllowRasterFallback] = useState(true);

  // Run state
  const [isProcessing, setIsProcessing] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<CompressionResult | null>(null);

  const computedTargetBytes = useMemo(() => {
    if (preset !== 'custom') return PRESET_BYTES[preset];
    const num = Number(customValue);
    if (!Number.isFinite(num) || num <= 0) return 0;
    return Math.round(num * (customUnit === 'MB' ? 1024 * 1024 : 1024));
  }, [preset, customValue, customUnit]);

  const resolvedTargetBytes = mode === 'target' ? computedTargetBytes : undefined;

  const targetError = useMemo(() => {
    if (mode !== 'target') return null;
    if (!resolvedTargetBytes || resolvedTargetBytes <= 0) {
      return 'Enter a valid positive target size.';
    }
    if (resolvedTargetBytes >= file.size) {
      return `Target size (${formatFileSize(
        resolvedTargetBytes
      )}) must be smaller than the original size (${formatFileSize(file.size)}).`;
    }
    return null;
  }, [mode, resolvedTargetBytes, file.size]);

  const unrealisticTargetWarning = useMemo(() => {
    if (mode !== 'target' || targetError || !resolvedTargetBytes) return null;
    if (resolvedTargetBytes < file.size * 0.15 || resolvedTargetBytes < 40 * 1024) {
      return 'Very small targets (< 40 KB or < 15%) may not be reachable if the PDF is already compact.';
    }
    return null;
  }, [mode, targetError, resolvedTargetBytes, file.size]);

  const executeCompression = async (overrides?: {
    mode?: CompressionMode;
    qualityPreset?: QualityPreset;
    allowRaster?: boolean;
    jpegQuality?: number;
    resolutionScale?: number;
    targetBytes?: number;
  }) => {
    const activeMode = overrides?.mode ?? mode;
    const activePreset = overrides?.qualityPreset ?? qualityPreset;
    const activeTargetBytes =
      activeMode === 'target' ? (overrides?.targetBytes ?? computedTargetBytes) : undefined;
    if (activeMode === 'target' && (!activeTargetBytes || activeTargetBytes <= 0 || activeTargetBytes >= file.size)) {
      return;
    }

    setIsProcessing(true);
    setErrorMsg(null);
    setResult(null);
    setStatusMsg('Starting compression...');

    try {
      const res = await compressPdf(file, {
        mode: activeMode,
        qualityPreset: activePreset,
        targetBytes: activeTargetBytes,
        jpegQuality: overrides?.jpegQuality ?? jpegQuality,
        resolutionScale: overrides?.resolutionScale ?? resolutionScale,
        allowPageRasterFallback: overrides?.allowRaster ?? allowRasterFallback,
        onStatus: (s) => setStatusMsg(s),
      });
      setResult(res);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to compress this PDF.');
    } finally {
      setIsProcessing(false);
      setStatusMsg(null);
    }
  };

  const outputFilename = buildOutputFilename(file.name, 'compressed');

  return (
    <div className="space-y-5">
      {/* Mode Selection */}
      <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-5">
        <span className="block text-sm font-semibold text-slate-900">Compression mode</span>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          <button
            type="button"
            onClick={() => {
              setMode('basic');
              setResult(null);
            }}
            className={`rounded-xl border p-3.5 text-left transition ${
              mode === 'basic'
                ? 'border-blue-600 bg-white ring-2 ring-blue-600/15'
                : 'border-slate-200 bg-white hover:border-slate-300'
            }`}
          >
            <div className="text-sm font-semibold text-slate-900">Basic (Lossless)</div>
            <p className="mt-1 text-xs text-slate-600">
              Lossless optimization. Preserves selectable text.
            </p>
          </button>

          <button
            type="button"
            onClick={() => {
              setMode('strong');
              setResult(null);
            }}
            className={`rounded-xl border p-3.5 text-left transition ${
              mode === 'strong'
                ? 'border-blue-600 bg-white ring-2 ring-blue-600/15'
                : 'border-slate-200 bg-white hover:border-slate-300'
            }`}
          >
            <div className="text-sm font-semibold text-slate-900">Strong (Images)</div>
            <p className="mt-1 text-xs text-slate-600">
              Recompresses images with custom quality &amp; scale.
            </p>
          </button>

          <button
            type="button"
            onClick={() => {
              setMode('target');
              setResult(null);
            }}
            className={`rounded-xl border p-3.5 text-left transition ${
              mode === 'target'
                ? 'border-blue-600 bg-white ring-2 ring-blue-600/15'
                : 'border-slate-200 bg-white hover:border-slate-300'
            }`}
          >
            <div className="text-sm font-semibold text-slate-900">Target Size</div>
            <p className="mt-1 text-xs text-slate-600">
              Auto-tunes compression to hit your KB/MB target.
            </p>
          </button>
        </div>

        {/* Strong Options */}
        {mode === 'strong' && (
          <div className="mt-4 space-y-4 border-t border-slate-200 pt-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="comp-quality" className="block text-xs font-semibold text-slate-700">
                  JPEG quality: {Math.round(jpegQuality * 100)}%
                </label>
                <input
                  id="comp-quality"
                  type="range"
                  min={0.3}
                  max={0.85}
                  step={0.05}
                  value={jpegQuality}
                  onChange={(e) => setJpegQuality(Number(e.target.value))}
                  className="mt-2 w-full accent-blue-600"
                />
              </div>
              <div>
                <label htmlFor="comp-scale" className="block text-xs font-semibold text-slate-700">
                  Image resolution scale: {Math.round(resolutionScale * 100)}%
                </label>
                <input
                  id="comp-scale"
                  type="range"
                  min={0.5}
                  max={1}
                  step={0.05}
                  value={resolutionScale}
                  onChange={(e) => setResolutionScale(Number(e.target.value))}
                  className="mt-2 w-full accent-blue-600"
                />
              </div>
            </div>
          </div>
        )}

        {/* Target Size Options + Quality Preset */}
        {mode === 'target' && (
          <div className="mt-4 space-y-4 border-t border-slate-200 pt-4">
            <div>
              <span className="block text-xs font-semibold text-slate-700">
                Choose target file size (Original: {formatFileSize(file.size)})
              </span>
              <div className="mt-2 flex flex-wrap gap-2">
                {(
                  [
                    { id: '500kb', label: '500 KB' },
                    { id: '1mb', label: '1 MB' },
                    { id: '2mb', label: '2 MB' },
                    { id: '5mb', label: '5 MB' },
                    { id: 'custom', label: 'Custom' },
                  ] as { id: TargetPreset; label: string }[]
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setPreset(opt.id)}
                    className={`rounded-xl px-3.5 py-1.5 text-xs font-medium transition ${
                      preset === opt.id
                        ? 'bg-slate-900 text-white'
                        : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {preset === 'custom' && (
                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                  <input
                    type="number"
                    min={1}
                    value={customValue}
                    onChange={(e) => setCustomValue(e.target.value)}
                    aria-label="Custom target size value"
                    className="h-9 w-32 rounded-xl border border-slate-300 bg-white px-3 text-sm"
                  />
                  <select
                    value={customUnit}
                    onChange={(e) => setCustomUnit(e.target.value as 'KB' | 'MB')}
                    aria-label="Custom target size unit"
                    className="h-9 rounded-xl border border-slate-300 bg-white px-2.5 text-sm"
                  >
                    <option value="KB">KB</option>
                    <option value="MB">MB</option>
                  </select>
                </div>
              )}

              {targetError && (
                <p className="mt-2 text-xs font-medium text-rose-600">{targetError}</p>
              )}
              {unrealisticTargetWarning && (
                <p className="mt-2 flex items-start gap-1.5 text-xs text-amber-800">
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" aria-hidden="true" />
                  <span>{unrealisticTargetWarning}</span>
                </p>
              )}
            </div>

            <div>
              <span className="block text-xs font-semibold text-slate-700">Quality preset</span>
              <div className="mt-2 flex flex-wrap gap-2">
                {(
                  [
                    { id: 'high', label: 'High quality' },
                    { id: 'balanced', label: 'Balanced' },
                    { id: 'maximum', label: 'Maximum compression' },
                  ] as { id: QualityPreset; label: string }[]
                ).map((q) => (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setQualityPreset(q.id)}
                    className={`rounded-xl px-3.5 py-1.5 text-xs font-medium transition ${
                      qualityPreset === q.id
                        ? 'bg-blue-600 text-white'
                        : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {q.label}
                  </button>
                ))}
              </div>
              {qualityPreset === 'maximum' && (
                <p className="mt-1.5 text-xs text-amber-800">
                  Lower image sharpness for maximum size reduction.
                </p>
              )}
            </div>
          </div>
        )}

        {/* Rasterization fallback opt-in for Strong & Target modes */}
        {(mode === 'strong' || mode === 'target') && (
          <label className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs text-amber-950">
            <input
              type="checkbox"
              checked={allowRasterFallback}
              onChange={(e) => setAllowRasterFallback(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-amber-400 text-blue-600"
            />
            <span>
              <strong className="block">Page rasterization fallback</strong>
              <span className="text-amber-900/90">
                Used only if needed; converts selectable text &amp; vectors into images.
              </span>
            </span>
          </label>
        )}
      </div>

      {/* Error */}
      {errorMsg && (
        <Alert variant="error" title="Compression error" onDismiss={() => setErrorMsg(null)}>
          {errorMsg}
        </Alert>
      )}

      {/* Results Interface */}
      {result && (
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-start gap-3">
            <CheckCircle2
              className={`mt-0.5 h-5 w-5 shrink-0 ${
                result.targetReached === false ? 'text-amber-600' : 'text-emerald-600'
              }`}
              aria-hidden="true"
            />
            <div className="min-w-0 flex-1">
              <h3 className="font-display text-base font-bold text-slate-900">
                {result.targetBytes !== undefined
                  ? result.targetReached
                    ? `Target reached — ${formatFileSize(result.outputSize)} (${result.reductionPercent}% smaller)`
                    : `Target not reached — achieved ${formatFileSize(result.outputSize)} (${result.reductionPercent}% smaller)`
                  : result.didReduce
                    ? `Compressed by ${result.reductionPercent}%`
                    : 'No further size reduction achieved'}
              </h3>
              {result.reasonNotReached ? (
                <p className="mt-1 text-xs font-medium text-amber-800">
                  {result.reasonNotReached}
                </p>
              ) : (
                <p className="mt-1 text-xs leading-relaxed text-slate-600">{result.note}</p>
              )}
            </div>
          </div>

          <div className="grid gap-3 rounded-xl bg-slate-50 p-4 text-xs sm:grid-cols-3">
            <div>
              <span className="text-slate-500">Original size</span>
              <p className="mt-0.5 text-sm font-semibold text-slate-900">
                {formatFileSize(result.originalSize)}
              </p>
            </div>
            <div>
              <span className="text-slate-500">Actual compressed size</span>
              <p className="mt-0.5 text-sm font-semibold text-slate-900">
                {formatFileSize(result.outputSize)}
              </p>
            </div>
            <div>
              <span className="text-slate-500">Space saved</span>
              <p className="mt-0.5 text-sm font-semibold text-emerald-700">
                {formatFileSize(result.savedBytes)} ({result.reductionPercent}%)
              </p>
            </div>
            <div>
              <span className="text-slate-500">Strategy ({result.attemptsRun} attempt{result.attemptsRun === 1 ? '' : 's'})</span>
              <p className="mt-0.5 font-medium text-slate-800">{result.strategyLabel}</p>
            </div>
            <div>
              <span className="text-slate-500">Selectable text</span>
              <p className="mt-0.5 font-medium text-slate-800">
                {result.selectableTextPreserved ? 'Preserved' : 'Rasterized to images'}
              </p>
            </div>
            {result.targetBytes !== undefined && (
              <div>
                <span className="text-slate-500">
                  Target ({formatFileSize(result.targetBytes)})
                </span>
                <p
                  className={`mt-0.5 font-semibold ${
                    result.targetReached ? 'text-emerald-700' : 'text-amber-700'
                  }`}
                >
                  {result.targetReached ? 'Target reached' : 'Not reached (best available)'}
                </p>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              type="button"
              onClick={() => downloadPdfBytes(result.bytes, outputFilename)}
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Download Compressed PDF
            </Button>

            {(!result.didReduce || result.targetReached === false) &&
              !result.reasonNotReached?.includes('already compact') &&
              !(mode === 'target' && qualityPreset === 'maximum' && allowRasterFallback) &&
              !(
                mode === 'strong' &&
                jpegQuality <= 0.35 &&
                resolutionScale <= 0.65 &&
                allowRasterFallback
              ) && (
              <Button
                type="button"
                variant="outline"
                disabled={isProcessing}
                onClick={() => {
                  setAllowRasterFallback(true);
                  if (mode === 'target') {
                    setQualityPreset('maximum');
                    void executeCompression({
                      mode: 'target',
                      qualityPreset: 'maximum',
                      targetBytes: computedTargetBytes,
                      allowRaster: true,
                    });
                  } else {
                    setMode('strong');
                    setJpegQuality(0.35);
                    setResolutionScale(0.65);
                    void executeCompression({
                      mode: 'strong',
                      jpegQuality: 0.35,
                      resolutionScale: 0.65,
                      allowRaster: true,
                    });
                  }
                }}
              >
                <Sliders className="h-4 w-4" aria-hidden="true" />
                Try Stronger Compression
              </Button>
            )}

            <Button type="button" variant="ghost" onClick={onResetAll}>
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Start New Compression
            </Button>
          </div>
        </div>
      )}

      {/* Action Bar */}
      <div className="flex flex-col items-start justify-between gap-4 border-t border-slate-100 pt-5 sm:flex-row sm:items-center">
        <p className="text-xs text-slate-500">
          {isProcessing && statusMsg
            ? statusMsg
            : 'Runs locally in your browser without uploading your PDF.'}
        </p>
        <div className="flex flex-wrap items-center gap-2.5">
          <Button type="button" variant="outline" size="lg" onClick={onResetAll}>
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Reset
          </Button>
          <Button
            type="button"
            size="lg"
            isLoading={isProcessing}
            disabled={isProcessing || Boolean(targetError)}
            onClick={() => void executeCompression()}
          >
            Compress PDF
          </Button>
        </div>
      </div>
    </div>
  );
}
