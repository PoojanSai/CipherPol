import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import crypto from 'crypto';
import type { AnalyzeRequestPayload } from './src/types/verification.ts';
import { buildMarkdownExport } from './src/utils/verification.ts';
import { investigateExternalUrl, validateExternalUrlSyntax } from './server/services/urlService.ts';
import {
  PipelineValidationError,
  prevalidatePayload,
  runTenAgentPipeline,
} from './server/services/pipelineService.ts';
import { createJob, getJob, subscribeToJob } from './server/services/jobStore.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const distPath = path.resolve(__dirname, 'dist');
const isProduction =
  process.env.NODE_ENV === 'production' ||
  (process.env.npm_lifecycle_event === 'start' && fs.existsSync(path.join(distPath, 'index.html')));

// Lightweight in-memory rate limiter for verification routes (30 requests / 5 min per IP)
const RATE_WINDOW_MS = 5 * 60 * 1000;
const RATE_MAX_REQUESTS = 30;
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const bucket = rateBuckets.get(ip);
  if (!bucket || now > bucket.resetAt) {
    rateBuckets.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return true;
  }
  if (bucket.count >= RATE_MAX_REQUESTS) {
    return false;
  }
  bucket.count += 1;
  return true;
}

function generateReportId(): string {
  // High-entropy non-guessable analysis ID to prevent unauthorized enumeration
  return `vr-${crypto.randomBytes(10).toString('hex')}`;
}

const CHROME_EXTENSION_ORIGIN_RE = /^chrome-extension:\/\/[a-p]{32}$/;

function applyExtensionCors(req: express.Request, res: express.Response): boolean {
  const origin = req.headers.origin;
  if (typeof origin === 'string' && CHROME_EXTENSION_ORIGIN_RE.test(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    return true;
  }
  return false;
}

async function handleSyncVerifyRequest(req: express.Request, res: express.Response) {
  const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
  if (!checkRateLimit(clientIp)) {
    return res.status(429).json({
      error: 'Too many verification requests in a short window. Please wait a minute and try again.',
    });
  }

  const reportId = generateReportId();
  createJob(reportId, 'Initializing 10-agent verification pipeline');

  try {
    const payload = (req.body ?? {}) as AnalyzeRequestPayload;
    const report = await runTenAgentPipeline(reportId, payload);
    return res.json({ id: reportId, report });
  } catch (error) {
    if (error instanceof PipelineValidationError) {
      return res.status(error.statusCode).json({
        id: reportId,
        error: error.message,
        ...(error.urlFindings ? { urlFindings: error.urlFindings } : {}),
      });
    }
    console.error('[VeriRadar /api/verify error]', error);
    return res.status(500).json({
      id: reportId,
      error: 'Unexpected server error during verification.',
    });
  }
}

async function handleAsyncStartRequest(req: express.Request, res: express.Response) {
  const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
  if (!checkRateLimit(clientIp)) {
    return res.status(429).json({
      error: 'Too many verification requests in a short window. Please wait a minute and try again.',
    });
  }

  const payload = (req.body ?? {}) as AnalyzeRequestPayload;
  try {
    prevalidatePayload(payload);
  } catch (err) {
    if (err instanceof PipelineValidationError) {
      return res.status(err.statusCode).json({ error: err.message });
    }
    return res.status(400).json({ error: 'Invalid verification request payload.' });
  }

  const reportId = generateReportId();
  const job = createJob(reportId, 'Initializing 10-agent verification pipeline');

  // Execute the real 10-agent pipeline asynchronously while streaming updates over SSE
  void runTenAgentPipeline(reportId, payload).catch((err) => {
    console.error(`[VeriRadar async job ${reportId} failed]`, err instanceof Error ? err.message : err);
  });

  return res.status(202).json({
    id: reportId,
    streamUrl: `/api/analyses/${reportId}/stream`,
    statusUrl: `/api/analyses/${reportId}/status`,
    job,
  });
}

async function createServer() {
  const app = express();
  app.set('trust proxy', 1);

  // Security headers + strict Chrome Extension CORS (only valid chrome-extension:// origins, never wildcard)
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'geolocation=(), microphone=(), camera=()');
    if (req.path.startsWith('/api/')) {
      applyExtensionCors(req, res);
      if (req.method === 'OPTIONS') {
        return res.status(204).end();
      }
    }
    next();
  });

  app.use(express.json({ limit: '25mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'VeriRadar — AI-Powered Multimodal Misinformation Detection and Fact Verification System',
      architecture: '4-stage / 10-agent SSE pipeline',
      capabilities: [
        'image_forensics',
        'visual_intelligence',
        'caption_nlp',
        'url_ssrf_safe_fetch',
        'google_search_grounding',
        'historical_image_investigation',
        'geolocation_investigation',
        'sse_live_progress',
      ],
    });
  });

  // URL pre-flight validation & public metadata preview (SSRF-protected)
  app.post('/api/url/inspect', async (req, res) => {
    const rawUrl = typeof req.body?.url === 'string' ? req.body.url.trim() : '';
    const check = validateExternalUrlSyntax(rawUrl);
    if (!check.ok) {
      return res.status(400).json({ accessible: false, error: check.reason });
    }
    const result = await investigateExternalUrl(rawUrl);
    if (!result.findings.accessible) {
      return res.status(422).json({
        accessible: false,
        error: result.findings.accessError || 'Unable to access submitted URL.',
        findings: result.findings,
      });
    }
    return res.json({ accessible: true, findings: result.findings });
  });

  // Real-time async 10-agent verification start + SSE stream
  app.post('/api/analyses/start', handleAsyncStartRequest);

  app.get('/api/analyses/:id/stream', (req, res) => {
    const id = req.params.id;
    const job = getJob(id);
    if (!job) {
      return res.status(404).json({ error: 'Analysis job not found.' });
    }

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    const writeEvent = (eventName: string, data: unknown) => {
      res.write(`event: ${eventName}\ndata: ${JSON.stringify(data)}\n\n`);
    };

    // Send immediate real state snapshot
    writeEvent('snapshot', job);
    if (job.status === 'completed') {
      writeEvent('complete', job);
      res.end();
      return;
    }
    if (job.status === 'failed') {
      writeEvent('error', { id: job.id, error: job.error || 'Verification failed.', job });
      res.end();
      return;
    }

    const heartbeat = setInterval(() => {
      res.write(': keepalive\n\n');
    }, 15000);

    const unsubscribe = subscribeToJob(id, ({ eventType, job: nextJob }) => {
      if (eventType === 'complete') {
        writeEvent('complete', nextJob);
        clearInterval(heartbeat);
        unsubscribe();
        res.end();
      } else if (eventType === 'error') {
        writeEvent('error', {
          id: nextJob.id,
          error: nextJob.error || 'Verification failed.',
          job: nextJob,
        });
        clearInterval(heartbeat);
        unsubscribe();
        res.end();
      } else {
        writeEvent('update', nextJob);
      }
    });

    req.on('close', () => {
      clearInterval(heartbeat);
      unsubscribe();
    });
  });

  // Synchronous verification endpoints (backwards-compatible + direct callers)
  app.post('/api/verify', handleSyncVerifyRequest);
  app.post('/api/analyze', handleSyncVerifyRequest);

  // Job status, retrieval, and report export endpoints
  app.get('/api/analyses/:id/status', (req, res) => {
    const job = getJob(req.params.id);
    if (!job) {
      return res.status(404).json({ error: 'Analysis job not found.' });
    }
    return res.json({
      id: job.id,
      status: job.status,
      stage: job.stage,
      activeStageNumber: job.activeStageNumber,
      stages: job.stages,
      agents: job.agents,
      createdAt: job.createdAt,
      completedAt: job.completedAt,
      error: job.error,
    });
  });

  app.get('/api/analyses/:id', (req, res) => {
    const job = getJob(req.params.id);
    if (!job || !job.report) {
      return res.status(404).json({ error: 'Analysis report not found in active server memory.' });
    }
    return res.json({ report: job.report });
  });

  app.post('/api/analyses/:id/report', (req, res) => {
    const job = getJob(req.params.id);
    const report = job?.report ?? req.body?.report;
    if (!report || typeof report !== 'object') {
      return res.status(404).json({ error: 'Analysis report not found for export.' });
    }
    const markdown = buildMarkdownExport(report);
    res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="veriradar-report-${req.params.id}.md"`);
    return res.send(markdown);
  });

  if (isProduction) {
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`VeriRadar server listening on http://localhost:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start VeriRadar server:', err);
  process.exit(1);
});
