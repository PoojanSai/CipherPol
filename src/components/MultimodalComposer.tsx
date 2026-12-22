import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  FileText,
  Image as ImageIcon,
  Info,
  Link2,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import { ASSETS, QUICK_SAMPLE_CLAIMS, QUICK_SAMPLE_URLS } from '../data/samples';
import type {
  AnalysisJobStatus,
  AnalyzeRequestPayload,
  ScenarioPrefill,
  VerificationReport,
} from '../types/verification';
import { isValidHttpUrl } from '../utils/verification';
import { LiveVerificationProgress } from './LiveVerificationProgress';

export interface MultimodalComposerProps {
  initialTab?: 'media' | 'text' | 'url';
  compact?: boolean;
  prefill?: ScenarioPrefill | null;
  onClearPrefill?: () => void;
  onReportCreated: (report: VerificationReport) => void;
  onOpenSampleReport?: (reportId: string) => void;
}

const ACCEPTED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/bmp',
  'image/x-ms-bmp',
  'image/tiff',
  'image/x-tiff',
]);

const ACCEPTED_EXTENSIONS = /\.(jpe?g|png|webp|gif|bmp|tiff?)$/i;
const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

async function createCompactThumbnailAndPng(
  dataUrl: string,
  mimeType: string
): Promise<{
  dimensions?: string;
  previewUrl: string;
  thumbnailUrl?: string;
  modelPngBase64?: string;
}> {
  return await new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const dims = `${img.naturalWidth} × ${img.naturalHeight}`;
      try {
        const thumbMax = 360;
        const scale = Math.min(1, thumbMax / Math.max(img.naturalWidth, img.naturalHeight));
        const thumbCanvas = document.createElement('canvas');
        thumbCanvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
        thumbCanvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
        const tCtx = thumbCanvas.getContext('2d');
        let thumbnailUrl: string | undefined;
        if (tCtx) {
          tCtx.drawImage(img, 0, 0, thumbCanvas.width, thumbCanvas.height);
          const candidate = thumbCanvas.toDataURL('image/jpeg', 0.72);
          if (candidate.length <= 58000) {
            thumbnailUrl = candidate;
          }
        }

        let modelPngBase64: string | undefined;
        const needsConversion = mimeType.includes('bmp') || mimeType.includes('tiff');
        if (needsConversion) {
          const maxDim = 1600;
          const mScale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
          const mCanvas = document.createElement('canvas');
          mCanvas.width = Math.max(1, Math.round(img.naturalWidth * mScale));
          mCanvas.height = Math.max(1, Math.round(img.naturalHeight * mScale));
          const mCtx = mCanvas.getContext('2d');
          if (mCtx) {
            mCtx.drawImage(img, 0, 0, mCanvas.width, mCanvas.height);
            modelPngBase64 = mCanvas.toDataURL('image/png');
          }
        }

        resolve({
          dimensions: dims,
          previewUrl: modelPngBase64 || dataUrl,
          thumbnailUrl,
          modelPngBase64,
        });
      } catch {
        resolve({ dimensions: dims, previewUrl: dataUrl });
      }
    };
    img.onerror = () => {
      if (mimeType.includes('tiff')) {
        resolve({ previewUrl: '', dimensions: undefined });
      } else {
        reject(new Error('This image file appears corrupted or cannot be decoded.'));
      }
    };
    img.src = dataUrl;
  });
}

function describeActiveCombination(hasImage: boolean, hasText: boolean, hasUrl: boolean): string {
  if (hasImage && hasUrl && hasText) return 'Image + URL + Caption';
  if (hasImage && hasText) return 'Image + Caption';
  if (hasImage && hasUrl) return 'Image + URL';
  if (hasUrl && hasText) return 'URL + Caption';
  if (hasImage) return 'Image Only';
  if (hasUrl) return 'URL Only';
  if (hasText) return 'Caption / Text Only';
  return 'Select any combination of inputs';
}

export function MultimodalComposer({
  initialTab = 'media',
  compact = false,
  prefill = null,
  onClearPrefill,
  onReportCreated,
  onOpenSampleReport,
}: MultimodalComposerProps) {
  const [activeTab, setActiveTab] = useState<'media' | 'text' | 'url'>(initialTab);
  const [dragActive, setDragActive] = useState(false);

  const [selectedImage, setSelectedImage] = useState<{
    name: string;
    size: string;
    mimeType: string;
    rawDataUrl: string;
    previewUrl: string;
    thumbnailUrl?: string;
    modelPngBase64?: string;
    dimensions?: string;
  } | null>(null);
  const [captionText, setCaptionText] = useState('');
  const [urlInput, setUrlInput] = useState('');
  const [activeScenarioBanner, setActiveScenarioBanner] = useState<ScenarioPrefill | null>(null);

  // Live SSE backend job state (zero artificial progress!)
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [liveJob, setLiveJob] = useState<AnalysisJobStatus | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const eventSourceRef = useRef<EventSource | null>(null);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  // Clean up SSE connection on unmount
  useEffect(() => {
    return () => {
      eventSourceRef.current?.close();
      eventSourceRef.current = null;
    };
  }, []);

  const processUploadedFile = async (file: File) => {
    setErrorMsg(null);
    const mime = (file.type || '').toLowerCase();
    const validType = ACCEPTED_MIME_TYPES.has(mime) || ACCEPTED_EXTENSIONS.test(file.name);
    if (!validType) {
      setErrorMsg(
        'Unsupported file format. Please upload JPG, JPEG, PNG, WEBP, GIF, BMP, or TIFF.'
      );
      return;
    }

    if (file.size === 0) {
      setErrorMsg('The selected image file is empty.');
      return;
    }

    if (file.size > MAX_IMAGE_BYTES) {
      setErrorMsg('Image exceeds the 10 MB maximum file size limit.');
      return;
    }

    try {
      const rawDataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('Failed to read the selected image file.'));
        reader.readAsDataURL(file);
      });

      const resolvedMime =
        mime ||
        (file.name.toLowerCase().endsWith('.tiff') || file.name.toLowerCase().endsWith('.tif')
          ? 'image/tiff'
          : 'image/jpeg');

      const processed = await createCompactThumbnailAndPng(rawDataUrl, resolvedMime);

      setSelectedImage({
        name: file.name,
        size: formatBytes(file.size),
        mimeType: resolvedMime,
        rawDataUrl,
        previewUrl: processed.previewUrl,
        thumbnailUrl: processed.thumbnailUrl,
        modelPngBase64: processed.modelPngBase64,
        dimensions: processed.dimensions,
      });
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Could not validate the uploaded image. Please try another file.'
      );
    }
  };

  // Auto-populate inputs when launched from Scenarios page
  useEffect(() => {
    if (!prefill) return;
    setErrorMsg(null);
    setActiveScenarioBanner(prefill);
    setCaptionText(prefill.caption ?? '');
    setUrlInput(prefill.url ?? '');

    if (prefill.imageUrl) {
      setActiveTab('media');
      void (async () => {
        try {
          const resp = await fetch(prefill.imageUrl!);
          const blob = await resp.blob();
          const file = new File([blob], prefill.imageFileName || 'scenario_sample.jpg', {
            type: blob.type || 'image/jpeg',
          });
          await processUploadedFile(file);
        } catch {
          setErrorMsg('Could not load the scenario image automatically. You can upload an image manually.');
        }
      })();
    } else if (prefill.url) {
      setSelectedImage(null);
      setActiveTab('url');
    } else {
      setSelectedImage(null);
      setActiveTab('text');
    }
  }, [prefill]);

  // Ctrl/Cmd+V screenshot paste support
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      if (isAnalyzing) return;
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of Array.from(items)) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            setActiveTab('media');
            void processUploadedFile(file);
            break;
          }
        }
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [isAnalyzing]);

  const handleLoadSampleImage = async () => {
    setErrorMsg(null);
    setActiveScenarioBanner(null);
    try {
      const resp = await fetch(ASSETS.heroScanner);
      const blob = await resp.blob();
      const file = new File([blob], 'sample_paris_bridge.jpg', {
        type: blob.type || 'image/jpeg',
      });
      await processUploadedFile(file);
      setCaptionText(
        'Breaking: Massive power-grid surge illuminates Pont Alexandre III in neon emerald light after substation failure tonight.'
      );
    } catch {
      onOpenSampleReport?.('sample-bridge-01');
    }
  };

  const hasImage = Boolean(selectedImage);
  const hasText = captionText.trim().length > 0;
  const hasUrl = urlInput.trim().length > 0;
  const combinationLabel = describeActiveCombination(hasImage, hasText, hasUrl);

  const finalizeReport = (serverReport: VerificationReport) => {
    const report: VerificationReport = {
      ...serverReport,
      mediaUrl:
        selectedImage?.thumbnailUrl ||
        selectedImage?.previewUrl ||
        serverReport?.urlAnalysis?.ogImageUrl ||
        serverReport?.mediaUrl,
    };
    setIsAnalyzing(false);
    setLiveJob(null);
    onClearPrefill?.();
    onReportCreated(report);
  };

  const handleVerifySubmit = async () => {
    setErrorMsg(null);

    if (!hasImage && !hasText && !hasUrl) {
      setErrorMsg(
        'Provide at least one input: upload an image, enter a caption/claim, or paste a URL.'
      );
      return;
    }

    if (hasUrl && !isValidHttpUrl(urlInput.trim())) {
      setErrorMsg('Please enter a valid public URL starting with https:// or http://.');
      setActiveTab('url');
      return;
    }

    if (!hasImage && !hasUrl && captionText.trim().length < 8) {
      setErrorMsg('Please enter at least 8 characters of text or a factual claim to verify.');
      setActiveTab('text');
      return;
    }

    const payload: AnalyzeRequestPayload = {
      text: hasText ? captionText.trim() : undefined,
      url: hasUrl ? urlInput.trim() : undefined,
      fileName: selectedImage?.name,
      fileSize: selectedImage?.size,
      dimensions: selectedImage?.dimensions,
      mimeType: selectedImage?.mimeType,
      mediaBase64: selectedImage?.rawDataUrl,
      modelImageBase64: selectedImage?.modelPngBase64,
      modelMimeType: selectedImage?.modelPngBase64 ? 'image/png' : undefined,
      scenarioCategory: activeScenarioBanner?.category,
    };

    setIsAnalyzing(true);
    setLiveJob(null);

    try {
      const startRes = await fetch('/api/analyses/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const startData = await startRes.json();
      if (!startRes.ok) {
        throw new Error(startData.error || `Verification failed (HTTP ${startRes.status})`);
      }

      if (startData.job) {
        setLiveJob(startData.job as AnalysisJobStatus);
      }

      // Connect to real Server-Sent Events stream for live 10-agent task updates
      eventSourceRef.current?.close();
      const es = new EventSource(startData.streamUrl || `/api/analyses/${startData.id}/stream`);
      eventSourceRef.current = es;

      const handleSnapshotOrUpdate = (evt: MessageEvent) => {
        try {
          const parsed = JSON.parse(evt.data) as AnalysisJobStatus;
          setLiveJob(parsed);
        } catch {
          // Ignore malformed keepalive chunks
        }
      };

      es.addEventListener('snapshot', handleSnapshotOrUpdate);
      es.addEventListener('update', handleSnapshotOrUpdate);

      es.addEventListener('complete', (evt: MessageEvent) => {
        es.close();
        eventSourceRef.current = null;
        try {
          const parsed = JSON.parse(evt.data) as AnalysisJobStatus;
          setLiveJob(parsed);
          if (parsed.report) {
            finalizeReport(parsed.report);
          } else {
            throw new Error('Completed job did not include a report.');
          }
        } catch (err) {
          setIsAnalyzing(false);
          setLiveJob(null);
          setErrorMsg(err instanceof Error ? err.message : 'Failed to parse completed verification report.');
        }
      });

      es.addEventListener('error', (evt: Event) => {
        // Distinguish server-sent 'error' event (with JSON data) from connection drops
        const msgEvt = evt as MessageEvent;
        if (typeof msgEvt.data === 'string' && msgEvt.data) {
          es.close();
          eventSourceRef.current = null;
          try {
            const payloadErr = JSON.parse(msgEvt.data) as { error?: string; job?: AnalysisJobStatus };
            if (payloadErr.job) setLiveJob(payloadErr.job);
            setErrorMsg(payloadErr.error || 'Verification failed on the server.');
          } catch {
            setErrorMsg('Verification failed during pipeline execution.');
          }
          setIsAnalyzing(false);
          return;
        }

        // Network fallback: poll real /status endpoint if SSE dropped unexpectedly
        es.close();
        eventSourceRef.current = null;
        void (async () => {
          try {
            const pollRes = await fetch(`/api/analyses/${startData.id}/status`);
            if (pollRes.ok) {
              const st = (await pollRes.json()) as AnalysisJobStatus;
              setLiveJob(st);
              if (st.status === 'completed') {
                const repRes = await fetch(`/api/analyses/${startData.id}`);
                const repData = await repRes.json();
                if (repRes.ok && repData.report) {
                  finalizeReport(repData.report);
                  return;
                }
              }
              if (st.status === 'failed') {
                setErrorMsg(st.error || 'Verification failed on the server.');
                setIsAnalyzing(false);
                return;
              }
            }
          } catch {
            // Fall through to error message
          }
          setErrorMsg('Connection to live verification stream was interrupted. Please try again.');
          setIsAnalyzing(false);
        })();
      });
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Verification request failed. Please check your connection and try again.'
      );
      setIsAnalyzing(false);
      setLiveJob(null);
    }
  };

  return (
    <div className="w-full">
      {/* Educational Scenario Prefill Notice */}
      {activeScenarioBanner && !isAnalyzing && (
        <div className="mb-4 flex items-start justify-between gap-3 rounded-xl border border-cyan-200 bg-cyan-50/75 px-4 py-3 text-left text-xs text-slate-700">
          <div className="flex items-start gap-2.5">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-cyan-700" />
            <div>
              <p className="font-semibold text-slate-900">
                Loaded Educational Scenario: {activeScenarioBanner.title}
              </p>
              <p className="mt-0.5 text-slate-600">
                Category: {activeScenarioBanner.category} · Simulated scenario inputs populated
                below. Click <strong>Start Verification</strong> to run live 10-agent analysis.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setActiveScenarioBanner(null);
              onClearPrefill?.();
            }}
            aria-label="Dismiss scenario banner"
            className="rounded-md p-1 text-slate-400 hover:bg-cyan-100 hover:text-slate-700"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Modality Tab Selector (inputs persist across tabs to support all 7 combinations!) */}
      <div className="flex justify-center">
        <div
          role="tablist"
          aria-label="Verification input sources"
          className="grid w-full max-w-md grid-cols-3 rounded-xl border border-slate-200 bg-white p-1 shadow-xs sm:inline-flex sm:w-auto sm:max-w-none"
        >
          {(
            [
              { id: 'media', label: 'Image Upload', shortLabel: 'Image', icon: ImageIcon, activeDot: hasImage },
              { id: 'text', label: 'Caption / Text', shortLabel: 'Claim', icon: FileText, activeDot: hasText },
              { id: 'url', label: 'URL Input', shortLabel: 'URL', icon: Link2, activeDot: hasUrl },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                disabled={isAnalyzing}
                onClick={() => {
                  setActiveTab(tab.id);
                  setErrorMsg(null);
                }}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold transition-all whitespace-nowrap sm:gap-2 sm:px-4 sm:text-sm disabled:opacity-60 ${
                  active
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
                <span className="sm:hidden">{tab.shortLabel}</span>
                <span className="hidden sm:inline">{tab.label}</span>
                {tab.activeDot && (
                  <span
                    className={`inline-flex h-4 w-4 items-center justify-center rounded-full text-[10px] ${
                      active ? 'bg-white/25 text-white' : 'bg-emerald-100 text-emerald-700'
                    }`}
                    aria-label={`${tab.label} attached`}
                  >
                    <Check className="h-2.5 w-2.5" />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Error Alert */}
      {errorMsg && (
        <div
          role="alert"
          className="mt-5 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3.5 text-left text-sm text-red-800"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
          <div className="flex-1">
            <p className="font-semibold">Verification Error</p>
            <p className="mt-0.5 text-xs leading-relaxed text-red-700">{errorMsg}</p>
          </div>
          <button
            type="button"
            onClick={() => setErrorMsg(null)}
            aria-label="Dismiss error"
            className="rounded-md p-1 text-red-500 hover:bg-red-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Live 4-Stage / 10-Agent Progress View OR Main Composer Card */}
      {isAnalyzing && liveJob ? (
        <LiveVerificationProgress job={liveJob} combinationLabel={combinationLabel} />
      ) : (
        <div
          className={`mt-6 rounded-2xl border border-slate-200/90 bg-white text-left shadow-[0_14px_38px_-22px_rgba(15,23,42,0.12)] ${
            compact ? 'p-5 sm:p-6' : 'p-6 sm:p-8'
          }`}
        >
          {/* TAB 1: IMAGE UPLOAD */}
          {activeTab === 'media' && (
            <div className="space-y-4">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif,image/bmp,image/tiff,.jpg,.jpeg,.png,.webp,.gif,.bmp,.tif,.tiff"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void processUploadedFile(f);
                  e.target.value = '';
                }}
              />

              {!selectedImage ? (
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragActive(true);
                  }}
                  onDragLeave={() => setDragActive(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragActive(false);
                    const f = e.dataTransfer.files?.[0];
                    if (f) void processUploadedFile(f);
                  }}
                  className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-5 text-center transition-colors ${
                    compact ? 'py-8' : 'py-11'
                  } ${
                    dragActive
                      ? 'border-indigo-500 bg-indigo-50/60'
                      : 'border-slate-200 bg-slate-50/60 hover:border-indigo-300'
                  }`}
                >
                  <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-indigo-100 bg-white text-indigo-600 shadow-xs">
                    <Upload className="h-5 w-5" />
                  </span>
                  <h2 className="mt-3.5 font-display text-base font-bold text-slate-900 sm:text-lg">
                    Drag, drop, click or paste an image
                  </h2>
                  <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                    Optionally combine with a caption or URL across the tabs above
                  </p>
                  <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="gradient-brand-btn inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white transition-all active:scale-[0.98]"
                    >
                      <Upload className="h-4 w-4" />
                      Choose Image
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleLoadSampleImage()}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <Sparkles className="h-4 w-4 text-indigo-600" />
                      Load Sample Photo
                    </button>
                  </div>
                  <p className="mt-4 text-xs text-slate-400">
                    JPG, JPEG, PNG, WEBP, GIF, BMP, TIFF · Max 10 MB · Ctrl/Cmd+V paste supported
                  </p>
                </div>
              ) : (
                <div className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:flex-row sm:items-center">
                  <div className="flex h-32 w-full shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-slate-900 sm:w-48">
                    {selectedImage.previewUrl ? (
                      <img
                        src={selectedImage.previewUrl}
                        alt={selectedImage.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <span className="px-3 text-center font-mono text-xs text-slate-300">
                        {selectedImage.name} (TIFF)
                      </span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <p className="truncate font-display text-sm font-bold text-slate-900">
                        {selectedImage.name}
                      </p>
                      <button
                        type="button"
                        onClick={() => setSelectedImage(null)}
                        aria-label="Remove uploaded image"
                        className="rounded-lg p-1 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                    <p className="font-mono text-xs text-slate-500">
                      {selectedImage.size}
                      {selectedImage.dimensions ? ` · ${selectedImage.dimensions}` : ''}
                    </p>
                    <div className="flex items-center gap-3 pt-1">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                      >
                        Replace image
                      </button>
                      <span className="text-slate-300">·</span>
                      <button
                        type="button"
                        onClick={() => setSelectedImage(null)}
                        className="text-xs font-medium text-slate-500 hover:text-red-600"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </div>
              )}

              <div>
                <label
                  htmlFor={compact ? 'home-media-caption' : 'analyze-media-caption'}
                  className="block text-xs font-semibold text-slate-700"
                >
                  Accompanying caption or claim (optional)
                </label>
                <textarea
                  id={compact ? 'home-media-caption' : 'analyze-media-caption'}
                  rows={2}
                  value={captionText}
                  onChange={(e) => setCaptionText(e.target.value)}
                  placeholder="Optional: paste the headline, post caption, or claim shared with this image for cross-verification..."
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/40 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100"
                />
              </div>
            </div>
          )}

          {/* TAB 2: CAPTION / TEXT */}
          {activeTab === 'text' && (
            <div className="space-y-4">
              <div>
                <label
                  htmlFor={compact ? 'home-claim-textarea' : 'claim-textarea'}
                  className="block text-sm font-semibold text-slate-900"
                >
                  Enter a caption, news statement, or factual claim
                </label>
                <p className="mt-0.5 text-xs text-slate-500">
                  Extracts individual factual claims, named entities, and misleading framing, then
                  checks against live web evidence.
                </p>
                <textarea
                  id={compact ? 'home-claim-textarea' : 'claim-textarea'}
                  rows={compact ? 4 : 5}
                  value={captionText}
                  onChange={(e) => setCaptionText(e.target.value)}
                  placeholder="Example: NASA just confirmed a massive solar flare will shut down the global internet for 14 days..."
                  className="mt-2.5 w-full rounded-xl border border-slate-200 bg-slate-50/50 px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-slate-500">Try a sample:</span>
                {QUICK_SAMPLE_CLAIMS.map((sample) => (
                  <button
                    key={sample.label}
                    type="button"
                    onClick={() => {
                      setCaptionText(sample.text);
                      setErrorMsg(null);
                    }}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-indigo-300 hover:bg-indigo-50/60 hover:text-indigo-700"
                  >
                    {sample.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* TAB 3: URL INPUT */}
          {activeTab === 'url' && (
            <div className="space-y-4">
              <div>
                <label
                  htmlFor={compact ? 'home-url-input' : 'url-verify-input'}
                  className="block text-sm font-semibold text-slate-900"
                >
                  Enter a public article or webpage URL
                </label>
                <p className="mt-0.5 text-xs text-slate-500">
                  Safely retrieves publicly accessible webpage text and metadata, then cross-checks
                  key claims against independent reporting.
                </p>
                <div className="relative mt-2.5">
                  <Link2 className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id={compact ? 'home-url-input' : 'url-verify-input'}
                    type="url"
                    value={urlInput}
                    onChange={(e) => setUrlInput(e.target.value)}
                    placeholder="https://science.nasa.gov/mission/webb/orbit/"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-3 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor={compact ? 'home-url-caption' : 'url-focus-input'}
                  className="block text-xs font-semibold text-slate-700"
                >
                  Accompanying claim or focus question (optional)
                </label>
                <input
                  id={compact ? 'home-url-caption' : 'url-focus-input'}
                  type="text"
                  value={captionText}
                  onChange={(e) => setCaptionText(e.target.value)}
                  placeholder="Optional: specify a claim or headline to verify against this URL"
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-slate-500">Try a sample URL:</span>
                {QUICK_SAMPLE_URLS.map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => {
                      setUrlInput(item.url);
                      setErrorMsg(null);
                    }}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-indigo-300 hover:bg-indigo-50/60 hover:text-indigo-700"
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Unified Active Combination Summary & Submit Bar */}
          <div className="mt-5 flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-mono font-semibold text-indigo-700">
                Mode: {combinationLabel}
              </span>
              {(hasImage || hasText || hasUrl) && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedImage(null);
                    setCaptionText('');
                    setUrlInput('');
                    setActiveScenarioBanner(null);
                    onClearPrefill?.();
                    setErrorMsg(null);
                  }}
                  className="text-slate-400 underline-offset-2 hover:text-slate-700 hover:underline"
                >
                  Clear all
                </button>
              )}
            </div>

            <button
              type="button"
              disabled={isAnalyzing}
              onClick={() => void handleVerifySubmit()}
              className="gradient-brand-btn inline-flex items-center justify-center gap-2 rounded-xl px-6 py-2.5 text-sm font-semibold text-white transition-all active:scale-[0.98] disabled:opacity-60 whitespace-nowrap"
            >
              {isAnalyzing ? 'Connecting...' : 'Start Verification'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
