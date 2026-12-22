import test from 'node:test';
import assert from 'node:assert/strict';
import {
  detectImageFormatFromMagicBytes,
  validateBase64Image,
} from './imageService.ts';
import {
  extractWebpageSummary,
  isPrivateIpAddress,
  validateExternalUrlSyntax,
} from './urlService.ts';
import {
  applyEvidenceGuardrail,
  buildStructuredReport,
  determineInputCombination,
} from './verdictService.ts';
import {
  createJob,
  getJob,
  setAgentStatus,
  subscribeToJob,
} from './jobStore.ts';

test('determineInputCombination covers all 7 flexible input combinations', () => {
  assert.equal(determineInputCombination({ hasImage: true, hasText: false, hasUrl: false }).combination, 'image_only');
  assert.equal(determineInputCombination({ hasImage: true, hasText: true, hasUrl: false }).combination, 'image_caption');
  assert.equal(determineInputCombination({ hasImage: false, hasText: true, hasUrl: false }).combination, 'caption_only');
  assert.equal(determineInputCombination({ hasImage: false, hasText: false, hasUrl: true }).combination, 'url_only');
  assert.equal(determineInputCombination({ hasImage: false, hasText: true, hasUrl: true }).combination, 'url_caption');
  assert.equal(determineInputCombination({ hasImage: true, hasText: false, hasUrl: true }).combination, 'image_url');
  assert.equal(determineInputCombination({ hasImage: true, hasText: true, hasUrl: true }).combination, 'image_url_caption');
});

test('SSRF protection blocks localhost, private IPs, metadata endpoints, non-http, and unsafe ports', () => {
  assert.equal(validateExternalUrlSyntax('https://www.reuters.com/world/').ok, true);
  assert.equal(validateExternalUrlSyntax('http://localhost:3000/api/health').ok, false);
  assert.equal(validateExternalUrlSyntax('http://127.0.0.1/admin').ok, false);
  assert.equal(validateExternalUrlSyntax('http://169.254.169.254/latest/meta-data/').ok, false);
  assert.equal(validateExternalUrlSyntax('http://metadata.google.internal/computeMetadata/v1/').ok, false);
  assert.equal(validateExternalUrlSyntax('http://10.0.0.5/internal').ok, false);
  assert.equal(validateExternalUrlSyntax('http://[::1]/secret').ok, false);
  assert.equal(validateExternalUrlSyntax('file:///etc/passwd').ok, false);
  assert.equal(validateExternalUrlSyntax('https://example.org:8443/data').ok, false);
  assert.equal(validateExternalUrlSyntax('https://user:pass@example.org/').ok, false);
  assert.equal(validateExternalUrlSyntax('https://printer.local/status').ok, false);
});

test('isPrivateIpAddress classifies IPv4 and IPv6 private/reserved ranges accurately', () => {
  assert.equal(isPrivateIpAddress('127.0.0.1'), true);
  assert.equal(isPrivateIpAddress('10.24.0.1'), true);
  assert.equal(isPrivateIpAddress('172.16.4.2'), true);
  assert.equal(isPrivateIpAddress('192.168.1.50'), true);
  assert.equal(isPrivateIpAddress('169.254.169.254'), true);
  assert.equal(isPrivateIpAddress('::1'), true);
  assert.equal(isPrivateIpAddress('fc00::1'), true);
  assert.equal(isPrivateIpAddress('fe80::1'), true);
  assert.equal(isPrivateIpAddress('::ffff:127.0.0.1'), true);
  assert.equal(isPrivateIpAddress('93.184.216.34'), false);
  assert.equal(isPrivateIpAddress('2606:2800:220:1:248:1893:25c8:1946'), false);
});

test('extractWebpageSummary extracts title, publisher, published date, OG image, and strips scripts', () => {
  const html = `
    <html>
      <head>
        <title>Fallback Title</title>
        <meta property="og:title" content="Official Space Agency Update" />
        <meta property="og:site_name" content="NASA Science" />
        <meta property="article:published_time" content="2026-08-14T10:00:00Z" />
        <meta property="og:image" content="/images/webb.jpg" />
        <script>alert("xss")</script>
      </head>
      <body>
        <article><p>The James Webb Space Telescope orbits L2 at 1.5 million km.</p></article>
      </body>
    </html>
  `;
  const summary = extractWebpageSummary(html, 'https://science.nasa.gov/mission/webb/orbit/');
  assert.equal(summary.title, 'Official Space Agency Update');
  assert.equal(summary.publisher, 'NASA Science');
  assert.equal(summary.publishedDate, '2026-08-14T10:00:00Z');
  assert.equal(summary.ogImageUrl, 'https://science.nasa.gov/images/webb.jpg');
  assert.ok(summary.extractedText.includes('1.5 million km'));
  assert.equal(summary.extractedText.includes('alert("xss")'), false);
});

test('image magic-byte validator accepts JPG, PNG, WEBP, GIF, BMP, TIFF and rejects corrupt payloads', () => {
  const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe1, 0x00, 0x18, ...Buffer.from('Exif\u0000\u0000Canon EOS')]);
  const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d]);
  const gif = Buffer.from('GIF89a\x01\x00\x01\x00\x00\x00', 'latin1');
  const webp = Buffer.from('RIFF\x24\x00\x00\x00WEBP', 'latin1');
  const bmp = Buffer.from([0x42, 0x4d, 0x36, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x36, 0x00]);
  const tiff = Buffer.from([0x49, 0x49, 0x2a, 0x00, 0x08, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00]);
  const corrupt = Buffer.from('NOT_AN_IMAGE_AT_ALL_123456', 'utf8');

  assert.equal(detectImageFormatFromMagicBytes(jpeg).format, 'JPEG');
  assert.equal(detectImageFormatFromMagicBytes(png).format, 'PNG');
  assert.equal(detectImageFormatFromMagicBytes(gif).format, 'GIF');
  assert.equal(detectImageFormatFromMagicBytes(webp).format, 'WEBP');
  assert.equal(detectImageFormatFromMagicBytes(bmp).format, 'BMP');
  assert.equal(detectImageFormatFromMagicBytes(tiff).format, 'TIFF');
  assert.equal(detectImageFormatFromMagicBytes(corrupt).format, undefined);

  const jpegRes = validateBase64Image(`data:image/jpeg;base64,${jpeg.toString('base64')}`);
  assert.equal(jpegRes.valid, true);
  assert.equal(jpegRes.detectedFormat, 'JPEG');
  assert.equal(jpegRes.metadata?.hasExif, true);
  assert.ok(jpegRes.metadata?.softwareHints.includes('Canon'));
  assert.equal(jpegRes.sha256?.length, 64);
  assert.ok(jpegRes.perceptualFingerprint?.startsWith('fp64:'));

  const corruptRes = validateBase64Image(corrupt.toString('base64'));
  assert.equal(corruptRes.valid, false);
});

test('non-auto-fake guardrail prevents classifying image-only submissions as FALSE without contradiction', () => {
  const guarded = applyEvidenceGuardrail({
    verdict: 'FALSE',
    hasTextOrUrlClaims: false,
    contradictingCount: 0,
    falseClaimCount: 0,
    hasCaptionMismatch: false,
    confidenceLevel: 'High',
  });
  assert.equal(guarded.verdict, 'INSUFFICIENT EVIDENCE');
  assert.equal(guarded.confidenceLevel, 'Medium');
  assert.ok(guarded.guardrailNote);

  // When a factual claim IS contradicted, FALSE is preserved
  const realFalse = applyEvidenceGuardrail({
    verdict: 'FALSE',
    hasTextOrUrlClaims: true,
    contradictingCount: 1,
    falseClaimCount: 1,
    hasCaptionMismatch: true,
    confidenceLevel: 'High',
  });
  assert.equal(realFalse.verdict, 'FALSE');
  assert.equal(realFalse.confidenceLevel, 'High');
});

test('buildStructuredReport rejects invented evidence URLs and explains skipped modules cleanly', () => {
  const rawModel = JSON.stringify({
    verdict: 'FALSE',
    verdictHeadline: 'False Power Grid Claim',
    evidenceSupportScore: 14,
    aiScore: 72,
    misinformationScore: 91,
    confidenceLevel: 'High',
    summary: 'No outage occurred according to Reuters.',
    claims: [
      {
        claim: 'Grid failed in Paris tonight',
        verdict: 'False',
        confidence: 95,
        explanation: 'Contradicted by Reuters.',
        supportingSources: ['reuters.com'],
      },
    ],
    contradictingEvidence: [
      {
        title: 'Reuters Real Check',
        publisher: 'Reuters',
        url: 'https://www.reuters.com/fact-check/real',
        relevantInfo: 'Grid operated normally.',
        stance: 'contradicts',
      },
      {
        title: 'Hallucinated URL Should Be Dropped',
        publisher: 'Fake News Site',
        url: 'https://invented-domain-xyz.example/fake',
        relevantInfo: 'Made up URL.',
        stance: 'contradicts',
      },
    ],
  });

  const report = buildStructuredReport({
    id: 'vr-unit-1',
    rawModelText: rawModel,
    combination: 'caption_only',
    modality: 'text',
    contentLabel: 'Grid failed in Paris tonight',
    hasImage: false,
    hasText: true,
    hasUrl: false,
    urlFindings: { skipped: true, skipReason: 'No URL provided.', accessible: false },
    submittedText: 'Grid failed in Paris tonight',
    groundedSources: [
      {
        title: 'Reuters Real Check',
        publisher: 'Reuters',
        url: 'https://www.reuters.com/fact-check/real',
        domain: 'reuters.com',
      },
    ],
    processingMs: 1200,
  });

  assert.equal(report.verdict, 'FALSE');
  assert.equal(report.imageAnalysis.skipped, true);
  assert.equal(report.crossVerification.skipped, true);
  assert.equal(report.urlAnalysis.skipped, true);
  assert.equal(report.captionAnalysis.skipped, false);
  // Invented URL dropped; only the real grounded URL survived!
  assert.equal(report.contradictingEvidence.length, 1);
  assert.equal(report.contradictingEvidence[0].url, 'https://www.reuters.com/fact-check/real');
});

test('jobStore tracks all 4 stages and 10 agents with real SSE pub-sub status transitions', () => {
  const job = createJob('vr-test-sse-01');
  assert.equal(job.stages.length, 4);
  assert.equal(job.agents.length, 10);
  assert.equal(job.stages.every((s) => s.status === 'pending'), true);

  const received: string[] = [];
  const unsubscribe = subscribeToJob('vr-test-sse-01', (evt) => {
    received.push(evt.eventType);
  });

  setAgentStatus('vr-test-sse-01', 'input_extraction', 'processing', 'Inspecting headers');
  assert.equal(getJob('vr-test-sse-01')?.stages[0].status, 'processing');

  setAgentStatus('vr-test-sse-01', 'input_extraction', 'completed', 'EXIF checked');
  setAgentStatus('vr-test-sse-01', 'image_forensics', 'skipped', 'Text only');
  assert.equal(getJob('vr-test-sse-01')?.stages[0].status, 'completed');
  assert.ok(received.length >= 3);
  unsubscribe();
});
